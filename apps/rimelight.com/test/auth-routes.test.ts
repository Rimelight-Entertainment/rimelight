import { type } from "arktype";
import { describe, expect, it, vi } from "vite-plus/test";

vi.mock("#db", () => ({ getDb: () => ({}) }));

const {
  headlessLoginSchema,
  refreshTokenSchema,
  default: authRoutes,
} = await import("../src/api/routes/auth");

describe("auth route schemas", () => {
  it("validates headlessLoginSchema and refreshTokenSchema", () => {
    expect(
      headlessLoginSchema({ username: "ada", password: "secret" }) instanceof type.errors,
    ).toBe(false);
    expect(headlessLoginSchema({ username: 123, password: "secret" }) instanceof type.errors).toBe(
      true,
    );
    expect(headlessLoginSchema({ username: "ada", password: "" }) instanceof type.errors).toBe(
      true,
    );
    expect(refreshTokenSchema({ refreshToken: "tok" }) instanceof type.errors).toBe(false);
    expect(refreshTokenSchema({ refresh_token: 42 }) instanceof type.errors).toBe(true);
  });

  it("returns 400 from headless auth routes on non-string credentials or refresh token", async () => {
    const env = { AUTH0_DOMAIN: "rimelight.eu.auth0.com", AUTH0_AUDIENCE: "https://api.test" };

    const loginRes = await authRoutes.request(
      "/login",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: 123, password: "secret" }),
      },
      env as any,
    );
    expect(loginRes.status).toBe(400);

    const refreshRes = await authRoutes.request(
      "/refresh",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: 123 }),
      },
      env as any,
    );
    expect(refreshRes.status).toBe(400);
  });
});
