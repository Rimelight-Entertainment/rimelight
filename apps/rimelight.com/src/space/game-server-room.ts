/** The Durable Object that holds a title's running game servers (game-servers.ts). Only the Worker calls it. */
import { DurableObject } from "cloudflare:workers";
import { createServerTable, serverList } from "./game-servers.ts";

export class GameServerRoom extends DurableObject {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    void this.ctx.blockConcurrencyWhile(async () => {
      createServerTable(this.ctx.storage.sql);
    });
  }

  override async fetch(request: Request): Promise<Response> {
    const name = new URL(request.url).pathname.slice(1);
    const list = serverList(this.ctx.storage.sql, Date.now) as Record<
      string,
      (...args: unknown[]) => unknown
    >;
    if (!Object.hasOwn(list, name)) return new Response("not found", { status: 404 });
    return Response.json({ answer: list[name]!(...((await request.json()) as unknown[])) ?? null });
  }
}
