/**
 * The Durable Object that holds the mail events tickets (mail-tickets.ts). One instance, named "mail-tickets", since a
 * ticket is redeemed by its random id alone. Only the Worker calls it, on internal paths: /issue and /redeem.
 */
import { DurableObject } from "cloudflare:workers";
import { createTicketTable } from "./live-ticket.ts";
import { mailTickets } from "./mail-tickets.ts";

export class MailTicketRoom extends DurableObject {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    void this.ctx.blockConcurrencyWhile(async () => {
      createTicketTable(this.ctx.storage.sql);
    });
  }

  override async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    const tickets = mailTickets(this.ctx.storage.sql, Date.now);
    if (request.method === "POST" && url.pathname === "/issue") {
      const body = (await request.json().catch(() => null)) as { user_id?: unknown } | null;
      if (body === null || typeof body.user_id !== "string") {
        return new Response("bad ticket request", { status: 400 });
      }
      return Response.json({ ticket: tickets.issue(body.user_id) });
    }
    if (request.method === "POST" && url.pathname === "/redeem") {
      const body = (await request.json().catch(() => null)) as { ticket?: unknown } | null;
      const userId =
        body !== null && typeof body.ticket === "string" ? tickets.redeem(body.ticket) : null;
      if (userId === null) return new Response("invalid ticket", { status: 401 });
      return Response.json({ user_id: userId });
    }
    return new Response("not found", { status: 404 });
  }
}
