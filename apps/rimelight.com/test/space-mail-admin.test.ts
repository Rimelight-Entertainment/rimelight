import { describe, expect, it, vi } from "vite-plus/test";

// mail-admin.ts and people-admin.ts import the database module, which reads cloudflare:workers. The address rules
// tested here need no database, so the module is replaced with a stub.
vi.mock("../src/db/index.ts", () => ({ getDb: () => ({}) }));
vi.mock("../src/space/audit.ts", () => ({
  auditFor: () => async (_c: unknown, next: () => Promise<void>) => next(),
  record: async () => {},
}));
vi.mock("../src/space/auth0-management.ts", () => ({
  Auth0Error: class Auth0Error extends Error {},
  createEmployeeAccount: () => Promise.reject(new Error("not called in tests")),
  deleteAccount: () => Promise.reject(new Error("not called in tests")),
  managementToken: () => Promise.reject(new Error("not called in tests")),
  temporaryPassword: () => "unused",
}));

import { COMPANY_MAIL_DOMAIN, companyAddress } from "../src/space/mail-admin.ts";
import { companyAddressField } from "../src/space/people-admin.ts";

describe("company mail domain", () => {
  it("is rimelight.com", () => {
    expect(COMPANY_MAIL_DOMAIN).toBe("rimelight.com");
  });
});

describe("companyAddress", () => {
  it("accepts an address on the company domain", () => {
    expect(companyAddress("anna@rimelight.com")).toBe("anna@rimelight.com");
    expect(companyAddress("anna.k+ops@rimelight.com")).toBe("anna.k+ops@rimelight.com");
  });

  it("lower-cases and trims the address", () => {
    expect(companyAddress("  Anna.Lee@RIMELIGHT.com ")).toBe("anna.lee@rimelight.com");
  });

  it("refuses a domain that only ends in the company domain", () => {
    expect(companyAddress("x@evilrimelight.com")).toBeNull();
    expect(companyAddress("x@notrimelight.com")).toBeNull();
  });

  it("refuses a company domain used as a prefix or subdomain", () => {
    expect(companyAddress("x@rimelight.com.evil.com")).toBeNull();
    expect(companyAddress("x@mail.rimelight.com")).toBeNull();
    expect(companyAddress("x@rimelight.co")).toBeNull();
  });

  it("refuses a missing, doubled or extra @", () => {
    expect(companyAddress("anna.rimelight.com")).toBeNull();
    expect(companyAddress("x@y@rimelight.com")).toBeNull();
    expect(companyAddress("@rimelight.com")).toBeNull();
    expect(companyAddress("x@rimelight.com@evil.com")).toBeNull();
  });

  it("refuses bad local parts", () => {
    expect(companyAddress(".anna@rimelight.com")).toBeNull();
    expect(companyAddress("anna.@rimelight.com")).toBeNull();
    expect(companyAddress("anna..lee@rimelight.com")).toBeNull();
    expect(companyAddress("anna lee@rimelight.com")).toBeNull();
    expect(companyAddress("anna/lee@rimelight.com")).toBeNull();
    expect(companyAddress("a".repeat(65) + "@rimelight.com")).toBeNull();
  });

  it("refuses an empty or over-long address", () => {
    expect(companyAddress("")).toBeNull();
    expect(companyAddress("   ")).toBeNull();
    expect(companyAddress("a".repeat(250) + "@rimelight.com")).toBeNull();
  });
});

describe("companyAddressField", () => {
  it("returns the normalised address", () => {
    expect(companyAddressField("email", "Anna@Rimelight.com")).toBe("anna@rimelight.com");
  });

  it("throws (a 422 Failure) for an address outside the company domain, before any side effect", () => {
    expect(() => companyAddressField("email", "x@evilrimelight.com")).toThrow();
    expect(() => companyAddressField("email", "x@rimelight.com.evil.com")).toThrow();
  });

  it("throws for an empty value", () => {
    expect(() => companyAddressField("email", undefined)).toThrow();
    expect(() => companyAddressField("email", "  ")).toThrow();
  });
});
