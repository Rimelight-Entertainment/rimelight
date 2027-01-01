import { bindings, defineConfig, exports as workerExports } from "cf/config";

export default defineConfig({
  worker: {
    name: "rimelight-dot-com",
    compatibilityDate: "2026-10-01",
    entrypoint: "./src/fetch.ts",
    observability: {
      enabled: true,
      traces: {
        enabled: true,
      },
      issues: {
        enabled: true,
      },
    },
    cache: {
      enabled: true,
    },
    domains: ["rimelight.com", "www.rimelight.com"],
    // Turned off for now: there is one user, and every run wakes the database. To turn the daily jobs back on (src/fetch.ts
    // scheduled), import `triggers` from "cf/config" and put back [triggers.scheduled({ schedule: "30 3 * * *" })].
    triggers: [],
    // Canvases live room, one per canvas (Space CV.3, decision 0045).
    exports: {
      CanvasRoom: workerExports.durableObject({ storage: "sqlite" }),
      // Content documents: the page main room and one room per author draft (Space CMS.3, decision 0049).
      DocRoom: workerExports.durableObject({ storage: "sqlite" }),
      // Mail: one inbox per mailbox and one events room per user (mail plan).
      InboxDO: workerExports.durableObject({ storage: "sqlite" }),
      MailEventsDO: workerExports.durableObject({ storage: "sqlite" }),
      // Single-use tickets for the mail events socket (live-ticket.ts, mail-tickets.ts).
      MailTicketRoom: workerExports.durableObject({ storage: "sqlite" }),
      // The running game servers, one object per title (game-servers.ts).
      GameServerRoom: workerExports.durableObject({ storage: "sqlite" }),
      // Drive: one DriveDO per drive (metadata in SQLite; the bytes are in R2). See @rimelight/drive.
      DriveDO: workerExports.durableObject({ storage: "sqlite" }),
    },
    env: {
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
      BLOB: bindings.r2({
        name: "rimelight-dot-com",
      }),
      RATE_LIMIT: bindings.rateLimit({
        namespace: "1001",
        simple: {
          limit: 100,
          period: 60,
        },
      }),
      RATE_LIMIT_LOGIN: bindings.rateLimit({
        namespace: "1002",
        simple: {
          limit: 10,
          period: 60,
        },
      }),
      RATE_LIMIT_SETTINGS: bindings.rateLimit({
        namespace: "1003",
        simple: {
          limit: 30,
          period: 60,
        },
      }),
      CONSTRUCTION_MODE: bindings.secret(),
      CONSTRUCTION_PASSPHRASE: bindings.secret(),
      AUTH0_AUDIENCE: bindings.secret(),
      AUTH0_CLIENT_ID: bindings.secret(),
      AUTH0_CLIENT_SECRET: bindings.secret(),
      AUTH0_DOMAIN: bindings.secret(),
      AUTH0_SECRET: bindings.secret(),
      DATABASE_URL: bindings.secret(),
      HYPERDRIVE: bindings.hyperdrive({
        id: "5889fcb4d3034e909c0f060f18975597",
      }),
      GITHUB_TOKEN: bindings.secret(),
      CANVAS_ROOM: bindings.durableObject({
        worker: "rimelight-dot-com",
        exportName: "CanvasRoom",
      }),
      DOC_ROOM: bindings.durableObject({
        worker: "rimelight-dot-com",
        exportName: "DocRoom",
      }),
      // Two buckets only. BLOB is public through cdn.rimelight.com: site media and the app installers. Everything else
      // goes in the private one, each kind under its own folder, bound here once per use: canvases, project pictures and
      // avatars (SPACE_BLOB), mail and audit archives (MAIL_BLOB) and Drive (DRIVE_BUCKET, below).
      SPACE_BLOB: bindings.r2({
        name: "rimelight-private",
      }),
      MAIL_BLOB: bindings.r2({
        name: "rimelight-private",
      }),
      INBOX: bindings.durableObject({
        worker: "rimelight-dot-com",
        exportName: "InboxDO",
      }),
      MAIL_EVENTS: bindings.durableObject({
        worker: "rimelight-dot-com",
        exportName: "MailEventsDO",
      }),
      MAIL_TICKETS: bindings.durableObject({
        worker: "rimelight-dot-com",
        exportName: "MailTicketRoom",
      }),
      GAME_SERVERS: bindings.durableObject({
        worker: "rimelight-dot-com",
        exportName: "GameServerRoom",
      }),
      // Drive: the DO per drive, and the private bucket (the drive keeps its objects under drive/ and drive-thumbs/).
      DRIVE_DO: bindings.durableObject({
        worker: "rimelight-dot-com",
        exportName: "DriveDO",
      }),
      DRIVE_BUCKET: bindings.r2({
        name: "rimelight-private",
      }),
      EMAIL: bindings.sendEmail(),
      // Sending stays off until it is switched on deliberately.
      SENDING_ENABLED: bindings.text("false"),
      // The game's test environment: a Neon project of its own, or the local copy's (scripts/local-copy.ts).
      TEST_DATABASE_URL:
        process.env["LOCAL_COPY"] === "true"
          ? bindings.text(process.env["TEST_DATABASE_URL"]!)
          : bindings.secret(),
    },
  },
});
