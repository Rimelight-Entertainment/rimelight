import { describe, expect, it } from "vite-plus/test";
import { DEFAULT_AUDIT_LIMIT, nextCursor, parseAuditQuery } from "../src/space/audit-logic";

const ID = "7f9c2b1e-3a4d-4e5f-8a9b-0c1d2e3f4a5b";

describe("parseAuditQuery", () => {
  it("defaults the limit to 50 and sets no filters when given nothing", () => {
    const r = parseAuditQuery({});
    expect(r).toEqual({ ok: true, query: { limit: DEFAULT_AUDIT_LIMIT } });
  });

  it("trims filters and drops blank ones", () => {
    const r = parseAuditQuery({ area: " drive ", action: "  ", scope: "project:1" });
    expect(r).toEqual({ ok: true, query: { limit: 50, area: "drive", scope: "project:1" } });
  });

  it("accepts a UUID actor and lower-cases it", () => {
    const r = parseAuditQuery({ actor: ID.toUpperCase() });
    expect(r).toEqual({ ok: true, query: { limit: 50, actor: ID } });
  });

  it("rejects an actor that is not a UUID", () => {
    expect(parseAuditQuery({ actor: "not-a-uuid" })).toMatchObject({ ok: false });
  });

  it("normalises before to UTC ISO text", () => {
    const r = parseAuditQuery({ before: "2026-12-04T12:00:00+02:00" });
    expect(r).toEqual({ ok: true, query: { limit: 50, before: "2026-12-04T10:00:00.000Z" } });
  });

  it("rejects a before that is not an ISO date-time", () => {
    expect(parseAuditQuery({ before: "yesterday" })).toMatchObject({ ok: false });
    expect(parseAuditQuery({ before: "2026-12-04" })).toMatchObject({ ok: false });
  });

  it("accepts limits from 1 to 200 and rejects the rest", () => {
    expect(parseAuditQuery({ limit: "1" })).toMatchObject({ ok: true, query: { limit: 1 } });
    expect(parseAuditQuery({ limit: "200" })).toMatchObject({ ok: true, query: { limit: 200 } });
    expect(parseAuditQuery({ limit: "0" })).toMatchObject({ ok: false });
    expect(parseAuditQuery({ limit: "201" })).toMatchObject({ ok: false });
    expect(parseAuditQuery({ limit: "-5" })).toMatchObject({ ok: false });
    expect(parseAuditQuery({ limit: "10.5" })).toMatchObject({ ok: false });
    expect(parseAuditQuery({ limit: "abc" })).toMatchObject({ ok: false });
  });
});

describe("nextCursor", () => {
  it("returns the last event's time when the page is full", () => {
    const events = [{ at: "2026-12-04T10:00:00.000Z" }, { at: "2026-12-04T09:00:00.000Z" }];
    expect(nextCursor(events, 2)).toBe("2026-12-04T09:00:00.000Z");
  });

  it("returns null when the page is short", () => {
    expect(nextCursor([{ at: "2026-12-04T10:00:00.000Z" }], 2)).toBeNull();
    expect(nextCursor([], 50)).toBeNull();
  });
});
