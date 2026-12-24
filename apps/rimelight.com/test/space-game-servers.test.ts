import { DatabaseSync } from "node:sqlite";
import { beforeEach, describe, expect, it } from "vite-plus/test";
import { isOutdated } from "../src/space/game-content-logic.ts";
import type { TicketSql } from "../src/space/live-ticket.ts";
import { createServerTable, serverList, SILENT_MS } from "../src/space/game-servers.ts";

/** A Durable Object's SQL storage, over SQLite in memory. */
function storage(): TicketSql {
  const db = new DatabaseSync(":memory:");
  return {
    exec(query, ...bindings) {
      const rows = db.prepare(query).all(...(bindings as (string | number | null)[]));
      return { toArray: () => rows as Record<string, unknown>[] };
    },
  };
}

const started = {
  id: "server-1",
  environment: "live" as const,
  channel: "live",
  credential: "credential",
  secretHash: "hash",
  label: "Hub",
  build: "0.1.0",
  release: "0.1.0",
  clientPack: "pack-a",
};
const report = {
  release: "0.1.0",
  clientPack: "pack-a",
  players: 3,
  fallback: false,
  finishing: false,
};

describe("the running game servers", () => {
  let now = 0;
  let list = serverList(storage(), () => now);
  beforeEach(() => {
    now = 1_000_000;
    const sql = storage();
    createServerTable(sql);
    list = serverList(sql, () => now);
    list.start(started);
  });

  it("take a report only from the credential that started the server", () => {
    expect(list.report("server-1", "credential", "other", report)).toBeNull();
    expect(list.report("server-1", "other", "hash", report)).toBeNull();
    expect(list.report("server-2", "credential", "hash", report)).toBeNull();
    expect(list.report("server-1", "credential", "hash", report)).toEqual({
      moved: false,
      finish_by: null,
    });
    expect(list.list()[0]).toMatchObject({ label: "Hub", players: 3, silent: false });
  });

  it("are told about a new release until they ask for it", () => {
    list.moved();
    expect(list.report("server-1", "credential", "hash", report)?.moved).toBe(true);
    expect(list.report("server-1", "credential", "hash", report)?.moved).toBe(true);
    list.start({ ...started, release: "0.1.1" });
    expect(list.report("server-1", "credential", "hash", report)?.moved).toBe(false);
  });

  it("keep an order to finish when they ask for a release again", () => {
    expect(list.finish("server-1", 5)).toBe(true);
    expect(list.finish("server-2", 5)).toBe(false);
    list.start(started);
    expect(list.report("server-1", "credential", "hash", report)?.finish_by).toBe(5);
  });

  it("keep an older pack available only while one of them uses it", () => {
    expect(list.uses("live", "pack-a")).toBe(true);
    expect(list.uses("test", "pack-a")).toBe(false);
    expect(list.uses("live", "pack-b")).toBe(false);
    now += SILENT_MS + 1;
    expect(list.uses("live", "pack-a")).toBe(false);
    expect(list.list()[0]?.silent).toBe(true);
    list.stop("server-1", "credential", "hash");
    expect(list.list()).toEqual([]);
  });
});

describe("a build", () => {
  it("is outdated once a later version needed a new build", () => {
    expect(isOutdated("0.4.2", "0.5.0")).toBe(true);
    expect(isOutdated("0.9.0", "0.10.0")).toBe(true);
    expect(isOutdated("1.0.0", "0.10.0")).toBe(false);
    expect(isOutdated("0.5.3", "0.5.0")).toBe(false);
    expect(isOutdated("0.5.0-rc.1", "0.5.0")).toBe(false);
    expect(isOutdated("dev-4", "0.5.0")).toBe(false);
    expect(isOutdated("0.1.0", null)).toBe(false);
  });
});
