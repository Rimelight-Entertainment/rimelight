import { Hono } from "hono";
import { security } from "@rimelight/security/middleware";
import { seo } from "@rimelight/seo/middleware";
import { i18n } from "@rimelight/i18n/middleware";
import api from "#api/server";
import placeholder from "./placeholder.ts";
import { ambientEnv, getAuth0Config } from "#auth/auth0";
import { getSession } from "#auth/session";
import space from "./space/api.ts";
import { mcpSignIn } from "./space/mcp.ts";
import { handleRequest } from "virtual:solid-ssr-handler";
import { handleEmail, InboxDO as MailInboxDO, runScheduled, type InboxId } from "@rimelight/mail";
import { activeInboxIds, mailEnv, spaceMailHost, sqlStore } from "./space/mail.ts";
import { runTrashPurge } from "./space/tasks.ts";
import { runAuditSchedule } from "./space/audit.ts";
import { getSql } from "./db/index.ts";

const mailStore = () => sqlStore(getSql());

const app = new Hono<{ Bindings: Env }>();

// Rimelight Space API: registered before the site middleware, so its traffic skips the site's rate limits.
app.route("/v1", space);
// How an AI agent finds the sign-in of the two MCP servers under /v1.
app.route("/.well-known", mcpSignIn);

app.use(security());

// Sign-in pages are for visitors: signed-in users go home, and bare /auth goes to sign-in.
app.use(async (c, next) => {
  const pathname = new URL(c.req.url).pathname;
  if (pathname === "/auth") return c.redirect("/auth/sign-in");
  if (pathname.includes("/auth/sign-in") || pathname.includes("/auth/sign-up")) {
    const session = await getSession(c.req.raw, getAuth0Config(ambientEnv())).catch(() => null);
    if (session) return c.redirect("/");
  }
  return next();
});

app.use(seo());
app.use(i18n());

app.route("/api", api);
app.route("/placeholder", placeholder);

app.all("*", (c) => handleRequest(c.req.raw));

/** The inbox object, sending its due drafts as Space. Its env is the Worker env. */
export class InboxDO extends MailInboxDO {
  protected override async sendDueDrafts(inboxId: InboxId, now: number): Promise<void> {
    const env = this.env as unknown as Env;
    await runScheduled(mailEnv(env), spaceMailHost({ env, makeStore: mailStore }), [inboxId], now);
  }
}

// Inbound mail for Space (every address on the company domain). Errors are logged, then rethrown so the platform records them.
const email = async (message: ForwardableEmailMessage, env: Env) => {
  try {
    await handleEmail(message, mailEnv(env), spaceMailHost({ env, makeStore: mailStore }));
  } catch (e) {
    console.error("Failed to process incoming email:", (e as Error).message, (e as Error).stack);
    throw e;
  }
};

/** Runs one job. A failure is logged and rethrown so the platform records it, and does not stop the other jobs. */
async function runJob(name: string, job: () => Promise<unknown>): Promise<void> {
  try {
    await job();
  } catch (e) {
    console.error(`${name} failed:`, (e as Error).message, (e as Error).stack);
    throw e;
  }
}

// The one cron, daily at 03:30 UTC when on (turned off for now in cloudflare.config.ts): the free plan allows 5 per account, and every run wakes the
// database. Scheduled mail is sent by each inbox's alarm; the sweep here only catches a draft whose alarm was lost.
const scheduled = async (_controller: ScheduledController, env: Env, ctx: ExecutionContext) => {
  // The audit log retention purge and chain checks (@rimelight/audit runAuditJobs).
  ctx.waitUntil(runJob("Audit jobs", () => runAuditSchedule()));
  // Remove for good what has been in the trash for 30 days (pages, notes, notebooks).
  ctx.waitUntil(
    runJob("Trash purge", async () => {
      console.log("Trash purge:", JSON.stringify(await runTrashPurge(getSql(), new Date())));
    }),
  );
  ctx.waitUntil(
    runJob("Mail sweep", async () => {
      await runScheduled(
        mailEnv(env),
        spaceMailHost({ env, makeStore: mailStore }),
        await activeInboxIds(mailStore),
        Date.now(),
      );
    }),
  );
};

export default {
  fetch: (request: Request, env: Env, ctx: ExecutionContext) => app.fetch(request, env, ctx),
  email,
  scheduled,
};

// The Durable Object classes must be exported from the Worker's entry module (Space CV.3, decision 0045; mail plan).
export { CanvasRoom } from "./space/canvas-room.ts";
export { DocRoom } from "./space/content/doc-room.ts";
export { MailEventsDO } from "@rimelight/mail";
export { MailTicketRoom } from "./space/mail-ticket-room.ts";
export { GameServerRoom } from "./space/game-server-room.ts";
// Drive (@rimelight/drive): one DriveDO per drive (DRIVE_DO in cloudflare.config.ts).
export { DriveDO } from "@rimelight/drive/do";
