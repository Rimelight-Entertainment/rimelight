import { type } from "arktype";
import { describe, expect, it, vi } from "vite-plus/test";

vi.mock("#db", () => ({ getDb: () => ({}) }));

const {
  createContentSchema,
  extractMetadataSchema,
  renderSchema,
  updateContentSchema,
  updateMetadataSchema,
  validatePropsSchema,
  default: docsRoutes,
} = await import("../src/api/routes/docs");

const {
  headlessLoginSchema,
  refreshTokenSchema,
  default: authRoutes,
} = await import("../src/api/routes/auth");

describe("docs route schemas", () => {
  it("validates extractMetadataSchema", () => {
    expect(extractMetadataSchema({ componentPath: "src/Button.tsx" }) instanceof type.errors).toBe(
      false,
    );
    expect(extractMetadataSchema({ componentPath: "" }) instanceof type.errors).toBe(true);
    expect(extractMetadataSchema({ componentPath: 123 }) instanceof type.errors).toBe(true);
  });

  it("rejects arrays for jsonRecord fields in docs schemas", () => {
    expect(updateMetadataSchema({ props: ["a"] }) instanceof type.errors).toBe(true);
    expect(
      validatePropsSchema({ componentName: "RLButton", props: [] }) instanceof type.errors,
    ).toBe(true);
    expect(updateContentSchema({ slots: ["slot"] }) instanceof type.errors).toBe(true);
    expect(
      createContentSchema({
        componentName: "RLButton",
        version: "1.0.0",
        framework: "solid",
        filePath: "src/RLButton.tsx",
        props: {},
        slots: [],
        emits: {},
      }) instanceof type.errors,
    ).toBe(true);
  });

  it("accepts valid update and create payloads", () => {
    expect(
      updateMetadataSchema({ version: "1.0.0", props: { label: "string" }, theme: null }) instanceof
        type.errors,
    ).toBe(false);
    expect(
      createContentSchema({
        componentName: "RLButton",
        version: "1.0.0",
        framework: "solid",
        filePath: "src/RLButton.tsx",
        props: { label: "string" },
        slots: {},
        emits: {},
      }) instanceof type.errors,
    ).toBe(false);
    expect(
      renderSchema({ componentCode: "<RLButton />", framework: "solid" }) instanceof type.errors,
    ).toBe(false);
  });

  it("returns 400 from docs routes on malformed JSON or invalid body", async () => {
    const badJson = await docsRoutes.request("/render", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{",
    });
    expect(badJson.status).toBe(400);

    const badRender = await docsRoutes.request("/render", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ componentCode: 42 }),
    });
    expect(badRender.status).toBe(400);

    const badExtract = await docsRoutes.request("/metadata/extract", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ componentPath: "" }),
    });
    expect(badExtract.status).toBe(400);
  });
});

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
