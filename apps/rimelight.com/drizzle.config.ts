import { defineConfig } from "drizzle-kit";

/** Tables drizzle-kit must not manage: they are created and altered by hand-written migrations or by the auth library. */
const UNMANAGED_TABLES = [
  "audit_events",
  "audit_settings",
  "drive_role_assignments",
  "drive_roles",
  "drive_tags",
  "account",
  "invitation",
  "member",
  "organization",
  "rate_limit",
  "role",
  "session",
  "team",
  "team_member",
  "user",
  "verification",
];

export default defineConfig({
  out: "./drizzle",
  schema: "./src/db/schema/index.ts",
  dialect: "postgresql",
  tablesFilter: UNMANAGED_TABLES.map((name) => `!${name}`),
  dbCredentials: {
    url: process.env["DATABASE_URL"]!,
  },
});
