/**
 * Live tickets for the mail events socket (the web client cannot send a Bearer header on a WebSocket). They use the same
 * single-use mechanism as the canvas rooms (live-ticket.ts). Every mail ticket lives in one MailTicketRoom Durable Object,
 * and a canvas ticket lives in a canvas room, so a canvas ticket never reaches this store. Each ticket also carries
 * purpose "mail" and the user id, and only the mail events route redeems one.
 */
import { type TicketSql, issueTicket, redeemTicket } from "./live-ticket.ts";

export const MAIL_PURPOSE = "mail";

type MailTicketData = { purpose: typeof MAIL_PURPOSE; user_id: string };

/** The mail tickets over a SQL handle. `now` is injected so expiry can be tested. */
export function mailTickets(sql: TicketSql, now: () => number) {
  return {
    issue(userId: string): string {
      const data: MailTicketData = { purpose: MAIL_PURPOSE, user_id: userId };
      return issueTicket(sql, data, now());
    },
    /** The user the ticket was issued to, or null when it is unknown, used, expired, or not a mail ticket. */
    redeem(ticket: string): string | null {
      const data = redeemTicket<Partial<MailTicketData>>(sql, ticket, now());
      if (data === null || data.purpose !== MAIL_PURPOSE || typeof data.user_id !== "string")
        return null;
      return data.user_id;
    },
  };
}

/** The MailTickets the mail routes use, backed by the MailTicketRoom Durable Object. The Worker calls it over fetch. */
export function mailTicketsRoom(ns: DurableObjectNamespace): {
  issue(userId: string): Promise<string>;
  redeem(ticket: string): Promise<string | null>;
} {
  const stub = () => ns.get(ns.idFromName("mail-tickets"));
  return {
    async issue(userId) {
      const res = await stub().fetch("https://mail-tickets/issue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ user_id: userId }),
      });
      if (!res.ok) throw new Error(`mail ticket issue failed: ${res.status}`);
      const { ticket } = (await res.json()) as { ticket: string };
      return ticket;
    },
    async redeem(ticket) {
      const res = await stub().fetch("https://mail-tickets/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticket }),
      });
      if (!res.ok) return null;
      const { user_id } = (await res.json()) as { user_id: string };
      return user_id;
    },
  };
}
