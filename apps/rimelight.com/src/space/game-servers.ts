/**
 * The running game servers (Space's PROJECT.md, "Grand Tale content platform", 9.6): which release each one plays, and what it
 * is told to do. One GameServerRoom Durable Object per title holds the list, so a server that reports every minute never
 * reaches Postgres. Pure over a SQL handle, so it is tested without a Durable Object.
 */
import type { TicketSql } from "./live-ticket.ts";

/** A server that hasn't reported for this long no longer counts as running. */
export const SILENT_MS = 3 * 60 * 1000;
/** How long a silent server stays on the list. */
const FORGET_MS = 24 * 60 * 60 * 1000;

export type Environment = "live" | "test";

/** What a server says when it starts. */
export type ServerStart = {
  id: string;
  environment: Environment;
  /** `live`, or the test slot its credential names. */
  channel: string;
  credential: string;
  secretHash: string;
  label: string;
  /** The release its build was made with. */
  build: string;
  release: string;
  clientPack: string;
};

/** What a server says while it runs. */
export type ServerReport = {
  release: string;
  clientPack: string;
  players: number;
  /** It plays the pack of its build, because it couldn't reach the API. */
  fallback: boolean;
  /** It lets nobody else in, and stops once it is empty. */
  finishing: boolean;
};

/**
 * What it is told. `moved` means that its channel may hold another release than when it last asked. `stopped` names the releases
 * that no server may start with, so it can keep to that while the API is down.
 */
export type ServerOrders = { moved: boolean; finish_by: number | null; stopped: string[] };

export type RunningServer = {
  id: string;
  environment: Environment;
  channel: string;
  label: string;
  build: string;
  release: string;
  players: number;
  fallback: boolean;
  finishing: boolean;
  finish_by: number | null;
  started_at: number;
  seen_at: number;
  silent: boolean;
};

export function createServerTable(sql: TicketSql): void {
  sql.exec(`CREATE TABLE IF NOT EXISTS servers (id TEXT PRIMARY KEY, environment TEXT NOT NULL, channel TEXT NOT NULL,
    credential TEXT NOT NULL, secret_hash TEXT NOT NULL, label TEXT NOT NULL, build TEXT NOT NULL, release TEXT NOT NULL,
    client_pack TEXT NOT NULL, players INTEGER NOT NULL DEFAULT 0, fallback INTEGER NOT NULL DEFAULT 0,
    finishing INTEGER NOT NULL DEFAULT 0, finish_by INTEGER, moved INTEGER NOT NULL DEFAULT 0,
    started_at INTEGER NOT NULL, seen_at INTEGER NOT NULL)`);
  sql.exec(
    "CREATE TABLE IF NOT EXISTS stopped (release TEXT PRIMARY KEY, finish_by INTEGER NOT NULL)",
  );
}

/** The list over a SQL handle. `now` is injected so that time can be tested. */
export function serverList(sql: TicketSql, now: () => number) {
  const stopped = (): string[] =>
    sql
      .exec("SELECT release FROM stopped ORDER BY release")
      .toArray()
      .map((row) => String(row["release"]));
  return {
    /**
     * Adds a server, or notes that a running one asked again. Asking again doesn't cancel an order to finish. Returns the
     * releases that no server may start with.
     */
    start(s: ServerStart): string[] {
      sql.exec("DELETE FROM servers WHERE seen_at < ?", now() - FORGET_MS);
      sql.exec(
        `INSERT INTO servers (id, environment, channel, credential, secret_hash, label, build, release, client_pack,
          started_at, seen_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT (id) DO UPDATE SET release = excluded.release, client_pack = excluded.client_pack, moved = 0,
          seen_at = excluded.seen_at WHERE credential = excluded.credential`,
        s.id,
        s.environment,
        s.channel,
        s.credential,
        s.secretHash,
        s.label,
        s.build,
        s.release,
        s.clientPack,
        now(),
        now(),
      );
      return stopped();
    },
    /** Null when the server isn't on the list, or the credential isn't the one it started with. */
    report(
      id: string,
      credential: string,
      secretHash: string,
      r: ServerReport,
    ): ServerOrders | null {
      const [row] = sql
        .exec(
          `UPDATE servers SET release = ?, client_pack = ?, players = ?, fallback = ?, finishing = ?, seen_at = ?
          WHERE id = ? AND credential = ? AND secret_hash = ? RETURNING moved, finish_by`,
          r.release,
          r.clientPack,
          r.players,
          Number(r.fallback),
          Number(r.finishing),
          now(),
          id,
          credential,
          secretHash,
        )
        .toArray();
      if (row === undefined) return null;
      const [ended] = sql
        .exec("SELECT finish_by FROM stopped WHERE release = ?", r.release)
        .toArray();
      const times = [row["finish_by"], ended?.["finish_by"]].filter((t) => typeof t === "number");
      return {
        moved: row["moved"] === 1,
        finish_by: times.length > 0 ? Math.min(...times) : null,
        stopped: stopped(),
      };
    },
    /** A server that stopped. */
    stop(id: string, credential: string, secretHash: string): void {
      sql.exec(
        "DELETE FROM servers WHERE id = ? AND credential = ? AND secret_hash = ?",
        id,
        credential,
        secretHash,
      );
    },
    /** Tells every server to look for a newer release before its next world. */
    moved(): void {
      sql.exec("UPDATE servers SET moved = 1");
    },
    /** Tells a server to finish by a time. False when it isn't on the list. */
    finish(id: string, by: number): boolean {
      return (
        sql.exec("UPDATE servers SET finish_by = ? WHERE id = ? RETURNING id", by, id).toArray()
          .length > 0
      );
    },
    /** Tells every server of an environment to finish by a time, unless it finishes sooner. */
    finishAll(environment: Environment, by: number): void {
      sql.exec(
        "UPDATE servers SET finish_by = ? WHERE environment = ? AND (finish_by IS NULL OR finish_by > ?)",
        by,
        environment,
        by,
      );
    },
    /** Lets no server play a release after a time, under any of its names. That also holds for one that comes back later. */
    stopRelease(names: string[], by: number): void {
      for (const name of names) {
        sql.exec(
          `INSERT INTO stopped (release, finish_by) VALUES (?, ?)
          ON CONFLICT (release) DO UPDATE SET finish_by = min(finish_by, excluded.finish_by)`,
          name,
          by,
        );
      }
    },
    /** Whether a running server plays with this client pack, so a player may still need it to join again. */
    uses(environment: Environment, clientPack: string): boolean {
      return (
        sql
          .exec(
            "SELECT 1 FROM servers WHERE environment = ? AND client_pack = ? AND seen_at >= ? LIMIT 1",
            environment,
            clientPack,
            now() - SILENT_MS,
          )
          .toArray().length > 0
      );
    },
    list(): RunningServer[] {
      return sql
        .exec("SELECT * FROM servers ORDER BY environment, label, started_at")
        .toArray()
        .map((row) => ({
          id: String(row["id"]),
          environment: row["environment"] as Environment,
          channel: String(row["channel"]),
          label: String(row["label"]),
          build: String(row["build"]),
          release: String(row["release"]),
          players: Number(row["players"]),
          fallback: row["fallback"] === 1,
          finishing: row["finishing"] === 1,
          finish_by: row["finish_by"] as number | null,
          started_at: Number(row["started_at"]),
          seen_at: Number(row["seen_at"]),
          silent: Number(row["seen_at"]) < now() - SILENT_MS,
        }));
    },
  };
}

export type ServerList = ReturnType<typeof serverList>;

/** The list of a title's servers, held by its Durable Object. The Worker calls it over fetch, one function per path. */
export function gameServers(ns: DurableObjectNamespace, title: string) {
  const call =
    <K extends keyof ServerList>(name: K) =>
    async (...args: Parameters<ServerList[K]>): Promise<ReturnType<ServerList[K]>> => {
      const res = await ns.get(ns.idFromName(title)).fetch(`https://game-servers/${name}`, {
        method: "POST",
        body: JSON.stringify(args),
      });
      if (!res.ok) throw new Error(`game servers ${name} failed: ${res.status}`);
      return ((await res.json()) as { answer: ReturnType<ServerList[K]> }).answer;
    };
  return {
    start: call("start"),
    report: call("report"),
    stop: call("stop"),
    moved: call("moved"),
    finish: call("finish"),
    finishAll: call("finishAll"),
    stopRelease: call("stopRelease"),
    uses: call("uses"),
    list: call("list"),
  };
}
