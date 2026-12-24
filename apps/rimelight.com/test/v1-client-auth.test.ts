import { Hono } from "hono";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

const verifyAuth0Jwt = vi.hoisted(() => vi.fn());
const provisionUser = vi.hoisted(() => vi.fn());

vi.mock("#auth/jwt", () => ({ verifyAuth0Jwt }));
const opened = vi.hoisted(() => vi.fn());
const joined = vi.hoisted(() => vi.fn());
vi.mock("#db", () => ({
  getDb: () => ({}),
  hasEnvironment: () => true,
  getPlayerDb: (environment: string) => {
    opened(environment);
    return {
      insert: () => ({
        values: (row: unknown) => {
          joined(row);
          return { onConflictDoNothing: async () => undefined };
        },
      }),
    };
  },
}));
vi.mock("../src/api/routes/v1/provision", () => {
  class ProvisionConflictError extends Error {}
  return { ProvisionConflictError, provisionUser };
});

import type { ClientVariables } from "../src/api/routes/v1/middleware";

const { requireClientToken, requireEnvironment } = await import("../src/api/routes/v1/middleware");

const env = {
  AUTH0_DOMAIN: "rimelight.eu.auth0.com",
  AUTH0_AUDIENCE: "https://api.rimelight.com",
};

const player = {
  sub: "auth0|abc",
  "https://rimelight.com/user_type": "user",
  "https://rimelight.com/email": "player@example.com",
};

function appFor() {
  const app = new Hono<{ Bindings: Env; Variables: ClientVariables }>();
  app.use("*", requireEnvironment, requireClientToken);
  app.get("/probe", (c) => c.json({ id: c.var.user.id }));
  return app;
}

const LIVE = { Authorization: "Bearer token", "X-Game-Environment": "live" };
const TEST = { ...LIVE, "X-Game-Environment": "test" };

function call(headers: Record<string, string> = LIVE, e = env) {
  return appFor().request("/probe", { headers }, e as any);
}

describe("requireClientToken", () => {
  beforeEach(() => {
    verifyAuth0Jwt.mockReset();
    provisionUser.mockReset();
    opened.mockReset();
    joined.mockReset();
    provisionUser.mockResolvedValue({ id: "user-1" });
  });

  it("rejects a request without a bearer token", async () => {
    const res = await call({ "X-Game-Environment": "live" });
    expect(res.status).toBe(401);
    expect(verifyAuth0Jwt).not.toHaveBeenCalled();
  });

  it("fails closed when AUTH0_AUDIENCE is not configured", async () => {
    verifyAuth0Jwt.mockResolvedValue(player);
    const res = await call(undefined, { AUTH0_DOMAIN: env.AUTH0_DOMAIN } as any);
    expect(res.status).toBe(500);
    expect(verifyAuth0Jwt).not.toHaveBeenCalled();
  });

  it("verifies the token against the configured audience", async () => {
    verifyAuth0Jwt.mockResolvedValue(player);
    await call();
    expect(verifyAuth0Jwt).toHaveBeenCalledWith("token", {
      domain: env.AUTH0_DOMAIN,
      audience: env.AUTH0_AUDIENCE,
    });
  });

  it("returns 401 when the token does not verify, including a wrong audience", async () => {
    verifyAuth0Jwt.mockResolvedValue(null);
    const res = await call();
    expect(res.status).toBe(401);
  });

  it("returns 403 for an employee token", async () => {
    verifyAuth0Jwt.mockResolvedValue({ ...player, "https://rimelight.com/user_type": "employee" });
    const res = await call();
    expect(res.status).toBe(403);
    expect(provisionUser).not.toHaveBeenCalled();
  });

  it("returns 401 when the email claim is missing", async () => {
    const { "https://rimelight.com/email": _email, ...noEmail } = player;
    verifyAuth0Jwt.mockResolvedValue(noEmail);
    const res = await call();
    expect(res.status).toBe(401);
  });

  it("refuses a call that doesn't name its environment", async () => {
    const res = await call({ Authorization: "Bearer token" });
    expect(res.status).toBe(400);
    expect(verifyAuth0Jwt).not.toHaveBeenCalled();
  });

  it("lets only testers into the test environment, under their own id", async () => {
    verifyAuth0Jwt.mockResolvedValue(player);
    provisionUser.mockResolvedValue({ id: "user-1", role: "user", name: "Ori", tag: "0001" });
    expect((await call(TEST)).status).toBe(403);
    expect(opened).not.toHaveBeenCalled();

    provisionUser.mockResolvedValue({ id: "user-1", role: "tester", name: "Ori", tag: "0001" });
    expect((await call(TEST)).status).toBe(200);
    expect(opened).toHaveBeenCalledWith("test");
    expect(joined.mock.calls[0]![0]).toMatchObject({ id: "user-1", email: "user-1@test.invalid" });

    opened.mockReset();
    expect((await call()).status).toBe(200);
    expect(opened).not.toHaveBeenCalled();
  });

  it("provisions the player and passes the user to the route", async () => {
    verifyAuth0Jwt.mockResolvedValue(player);
    const res = await call();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ id: "user-1" });
    expect(provisionUser).toHaveBeenCalledWith(expect.anything(), {
      sub: player.sub,
      email: player["https://rimelight.com/email"],
    });
  });
});
