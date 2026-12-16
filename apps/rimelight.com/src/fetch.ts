import { Hono } from "hono";
import { security } from "@rimelight/security/middleware";
import { seo } from "@rimelight/seo/middleware";
import { cms } from "@rimelight/cms/middleware";
import { i18n } from "@rimelight/i18n/middleware";
import api from "#api/server";
import placeholder from "./placeholder.ts";
import { ambientEnv, getAuth0Config } from "#auth/auth0";
import { getSession } from "#auth/session";
import space from "./space/api.ts";
import { handleRequest } from "virtual:solid-ssr-handler";
import { handleEmail, runScheduled } from "@rimelight/mail";
import { activeInboxIds, mailEnv, spaceMailHost, sqlStore } from "./space/mail.ts";
import { runTrashPurge } from "./space/tasks.ts";
import { runAuditSchedule } from "./space/audit.ts";
import { getSql } from "./db/index.ts";

const mailStore = () => sqlStore(getSql());

const app = new Hono<{ Bindings: Env }>();

// Rimelight Space API: registered before the site middleware, so its traffic skips the site's rate limits.
app.route("/v1", space);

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
app.use(cms());
app.use(i18n());

app.route("/api", api);
app.route("/placeholder", placeholder);

app.all("*", (c) => handleRequest(c.req.raw));

// Inbound mail for Space (every address on the company domain). Errors are logged, then rethrown so the platform records them.
const email = async (message: ForwardableEmailMessage, env: Env) => {
  try {
    await handleEmail(message, mailEnv(env), spaceMailHost({ env, makeStore: mailStore }));
  } catch (e) {
    console.error("Failed to process incoming email:", (e as Error).message, (e as Error).stack);
    throw e;
  }
};

// Daily at 04:00 UTC (cloudflare.config.ts): remove for good what has been in the trash for 30 days (pages, notes, notebooks).
const CRON_TRASH_PURGE = "0 4 * * *";

// Daily at 03:30 UTC (cloudflare.config.ts): the audit log retention purge and chain checks (@rimelight/audit runAuditJobs).
const CRON_AUDIT_JOBS = "30 3 * * *";

// Every 5 minutes (cloudflare.config.ts): send the scheduled drafts of every active inbox. The daily trash purge is the other schedule.
const scheduled = async (controller: ScheduledController, env: Env, ctx: ExecutionContext) => {
  if (controller.cron === CRON_AUDIT_JOBS) {
    ctx.waitUntil(
      (async () => {
        try {
          await runAuditSchedule();
        } catch (e) {
          console.error("Audit jobs failed:", (e as Error).message, (e as Error).stack);
          throw e;
        }
      })(),
    );
    return;
  }
  if (controller.cron === CRON_TRASH_PURGE) {
    ctx.waitUntil(
      (async () => {
        try {
          const purged = await runTrashPurge(getSql(), new Date());
          console.log("Trash purge:", JSON.stringify(purged));
        } catch (e) {
          console.error("Trash purge failed:", (e as Error).message, (e as Error).stack);
          throw e;
        }
      })(),
    );
    return;
  }
  ctx.waitUntil(
    (async () => {
      await runScheduled(
        mailEnv(env),
        spaceMailHost({ env, makeStore: mailStore }),
        await activeInboxIds(mailStore),
        Date.now(),
      );
    })(),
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
export { InboxDO, MailEventsDO } from "@rimelight/mail";
export { MailTicketRoom } from "./space/mail-ticket-room.ts";
// Drive (@rimelight/drive): one DriveDO per drive (DRIVE_DO in cloudflare.config.ts).
export { DriveDO } from "@rimelight/drive/do";
