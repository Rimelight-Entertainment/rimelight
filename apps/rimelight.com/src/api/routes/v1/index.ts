import { Hono } from "hono";
import { and, eq, sql } from "drizzle-orm";
import { getPlayerDb } from "#db";
import { titleSettings } from "#db/schema/title-settings";
import { titlePresets } from "#db/schema/title-presets";
import { titleCurrencies } from "#db/schema/title-currencies";
import { titleItems } from "#db/schema/title-items";
import { type } from "arktype";
import { canAdjustCurrency } from "#api/title-currencies";
import { titleCaps } from "#api/title-content";
import { proficiencyIdsFor } from "#api/title-proficiencies";
import { titleProficiencies } from "#db/schema/title-proficiencies";
import { heroExperienceFor } from "#api/title-heroes";
import { titleHeroCatalogue } from "#db/schema/title-hero-catalogue";
import { titleHeroes } from "#db/schema/title-heroes";
import { estateRoutes } from "./estate";
import { mailRoutes } from "./mail";
import { isTitleSlug } from "#api/titles";
import { requireClientToken, requireEnvironment, type ClientVariables } from "./middleware";
import { t } from "@rimelight/i18n";
import {
  byteLength,
  mergeTitleSettings,
  MAX_BODY_BYTES,
  MAX_STORED_BYTES,
  titleSettingsPatchSchema,
} from "./title-settings";
import {
  presetBodyFits,
  parsePresetSlot,
  presetBodySchema,
  presetList,
  presetView,
} from "./title-presets";

class PayloadTooLargeError extends Error {}

/**
 * Rimelight client API, version 1. Account-level routes are shared by every title. Settings are
 * per title: `/titles/:title/settings`.
 */
const v1 = new Hono<{ Bindings: Env; Variables: ClientVariables }>();

v1.use("*", requireEnvironment, requireClientToken);

v1.get("/profile", (c) => {
  const user = c.var.user;
  return c.json({
    id: user.id,
    email: user.email,
    name: user.name,
    tag: user.tag,
    created_at: user.createdAt,
  });
});

v1.use("/titles/:title/*", async (c, next) => {
  const title = c.req.param("title");
  if (!isTitleSlug(title)) {
    return c.json({ error: "Not Found", message: t("api.message.unknown-title") }, 404);
  }
  const caps = await titleCaps(c.env, title, c.req.header("X-Content-Release"), c.var.environment);
  if (caps === null) {
    return c.json({ error: "Conflict", message: t("api.message.unknown-release") }, 409);
  }
  c.set("caps", caps);
  return next();
});

v1.get("/titles/:title/settings", async (c) => {
  const db = getPlayerDb(c.var.environment);
  const [row] = await db
    .select()
    .from(titleSettings)
    .where(
      and(eq(titleSettings.userId, c.var.user.id), eq(titleSettings.title, c.req.param("title"))),
    )
    .limit(1);
  return c.json({ success: true, version: row?.version ?? 0, settings: row?.settings ?? {} });
});

v1.put("/titles/:title/settings", async (c) => {
  const title = c.req.param("title");
  const raw = await c.req.text();
  if (new TextEncoder().encode(raw).length > MAX_BODY_BYTES) {
    return c.json({ error: "Payload Too Large", message: t("api.message.body-too-large") }, 413);
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return c.json({ error: "Bad Request", message: t("api.message.body-must-be-json") }, 400);
  }

  const parsed = titleSettingsPatchSchema(body);
  if (parsed instanceof type.errors) {
    return c.json({ error: "Bad Request", message: t("api.message.settings-invalid") }, 400);
  }

  const db = getPlayerDb(c.var.environment);
  const userId = c.var.user.id;
  const key = and(eq(titleSettings.userId, userId), eq(titleSettings.title, title));

  try {
    const updated = await db.transaction(async (tx) => {
      // Create the row first. FOR UPDATE locks nothing when no row exists yet.
      await tx.insert(titleSettings).values({ userId, title }).onConflictDoNothing();
      const [row] = await tx.select().from(titleSettings).where(key).for("update");

      const merged = mergeTitleSettings(row!.settings, parsed);
      if (byteLength(merged) > MAX_STORED_BYTES) throw new PayloadTooLargeError();

      const [result] = await tx
        .update(titleSettings)
        .set({
          settings: merged,
          version: sql`${titleSettings.version} + 1`,
          updatedAt: new Date(),
        })
        .where(key)
        .returning();
      return result!;
    });

    return c.json({ success: true, version: updated.version, settings: updated.settings });
  } catch (err) {
    if (err instanceof PayloadTooLargeError) {
      return c.json(
        { error: "Payload Too Large", message: t("api.message.stored-settings-too-large") },
        413,
      );
    }
    throw err;
  }
});

/** The five settings presets of the title, index 0 = slot 1. An empty slot reads as null. */
v1.get("/titles/:title/presets", async (c) => {
  const db = getPlayerDb(c.var.environment);
  const rows = await db
    .select()
    .from(titlePresets)
    .where(
      and(eq(titlePresets.userId, c.var.user.id), eq(titlePresets.title, c.req.param("title"))),
    );
  return c.json({ success: true, presets: presetList(rows) });
});

/** Replaces one preset slot with a full snapshot (no merge). Last write wins; each write bumps the version. */
v1.put("/titles/:title/presets/:slot", async (c) => {
  const title = c.req.param("title");
  const slot = parsePresetSlot(c.req.param("slot"));
  if (slot === null) {
    return c.json({ error: "Bad Request", message: t("api.message.preset-slot-invalid") }, 400);
  }

  const raw = await c.req.text();
  if (!presetBodyFits(raw)) {
    return c.json({ error: "Payload Too Large", message: t("api.message.body-too-large") }, 413);
  }

  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return c.json({ error: "Bad Request", message: t("api.message.body-must-be-json") }, 400);
  }

  const parsed = presetBodySchema(body);
  if (parsed instanceof type.errors) {
    return c.json({ error: "Bad Request", message: t("api.message.preset-invalid") }, 400);
  }
  const { name, settings } = parsed;

  const db = getPlayerDb(c.var.environment);
  const [row] = await db
    .insert(titlePresets)
    .values({
      userId: c.var.user.id,
      title,
      slot,
      name,
      settings,
      version: 1,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [titlePresets.userId, titlePresets.title, titlePresets.slot],
      set: {
        name,
        settings,
        version: sql`${titlePresets.version} + 1`,
        updatedAt: new Date(),
      },
    })
    .returning();
  return c.json({ success: true, preset: presetView(row!) });
});

/** Clears one preset slot. Idempotent: an empty slot stays empty. */
v1.delete("/titles/:title/presets/:slot", async (c) => {
  const slot = parsePresetSlot(c.req.param("slot"));
  if (slot === null) {
    return c.json({ error: "Bad Request", message: t("api.message.preset-slot-invalid") }, 400);
  }

  const db = getPlayerDb(c.var.environment);
  await db
    .delete(titlePresets)
    .where(
      and(
        eq(titlePresets.userId, c.var.user.id),
        eq(titlePresets.title, c.req.param("title")),
        eq(titlePresets.slot, slot),
      ),
    );
  return c.json({ success: true });
});

/** Balances for every currency of the title. A currency the player has never been granted reads as zero. */
v1.get("/titles/:title/currencies", async (c) => {
  const title = c.req.param("title");
  if (!isTitleSlug(title)) {
    return c.json({ error: "Not Found", message: t("api.message.unknown-title") }, 404);
  }

  const db = getPlayerDb(c.var.environment);
  const rows = await db
    .select()
    .from(titleCurrencies)
    .where(and(eq(titleCurrencies.userId, c.var.user.id), eq(titleCurrencies.title, title)));

  const currencies: Record<string, number> = {};
  for (const id of Object.keys(c.var.caps.currencies)) currencies[id] = 0;
  for (const row of rows) currencies[row.currencyId] = row.amount;
  return c.json({ success: true, currencies });
});

/** Amounts of every item of the title. An item the player has never been granted reads as zero. */
v1.get("/titles/:title/items", async (c) => {
  const title = c.req.param("title");
  if (!isTitleSlug(title)) {
    return c.json({ error: "Not Found", message: t("api.message.unknown-title") }, 404);
  }

  const db = getPlayerDb(c.var.environment);
  const rows = await db
    .select()
    .from(titleItems)
    .where(and(eq(titleItems.userId, c.var.user.id), eq(titleItems.title, title)));

  const items: Record<string, number> = {};
  for (const id of Object.keys(c.var.caps.items)) items[id] = 0;
  for (const row of rows) items[row.itemId] = row.amount;
  // The caps come from the server, which is the source of truth. The game clamps to these when signed in.
  return c.json({ success: true, items, caps: c.var.caps.items });
});

/** Experience in every proficiency of the title. A proficiency the player has never trained reads as zero. */
v1.get("/titles/:title/proficiencies", async (c) => {
  const title = c.req.param("title");
  if (!isTitleSlug(title)) {
    return c.json({ error: "Not Found", message: t("api.message.unknown-title") }, 404);
  }

  const db = getPlayerDb(c.var.environment);
  const rows = await db
    .select()
    .from(titleProficiencies)
    .where(and(eq(titleProficiencies.userId, c.var.user.id), eq(titleProficiencies.title, title)));

  const experience: Record<string, number> = {};
  for (const id of proficiencyIdsFor(title)) experience[id] = 0;
  for (const row of rows) experience[row.proficiencyId] = row.experience;
  return c.json({ success: true, experience });
});

/** Experience with every hero of the title. A hero the player has never used reads as zero. */
v1.get("/titles/:title/heroes", async (c) => {
  const title = c.req.param("title");
  if (!isTitleSlug(title)) {
    return c.json({ error: "Not Found", message: t("api.message.unknown-title") }, 404);
  }

  const db = getPlayerDb(c.var.environment);
  const catalogue = await db
    .select({ heroId: titleHeroCatalogue.heroId })
    .from(titleHeroCatalogue)
    .where(eq(titleHeroCatalogue.title, title));
  const rows = await db
    .select()
    .from(titleHeroes)
    .where(and(eq(titleHeroes.userId, c.var.user.id), eq(titleHeroes.title, title)));

  return c.json({
    success: true,
    experience: heroExperienceFor(
      catalogue.map((row) => row.heroId),
      rows,
    ),
  });
});

const proficiencySetSchema = type({
  proficiency: "string.uuid",
  experience: "0 <= number.integer <= 1000000000",
});

/** Stores an experience total for one proficiency, creating its row on first use. The total is never below zero. */
async function storeProficiencyExperience(
  db: ReturnType<typeof getPlayerDb>,
  userId: string,
  title: string,
  proficiency: string,
  compute: (previous: number) => number,
) {
  const key = and(
    eq(titleProficiencies.userId, userId),
    eq(titleProficiencies.title, title),
    eq(titleProficiencies.proficiencyId, proficiency),
  );
  return db.transaction(async (tx) => {
    await tx
      .insert(titleProficiencies)
      .values({ userId, title, proficiencyId: proficiency })
      .onConflictDoNothing();
    const [row] = await tx.select().from(titleProficiencies).where(key).for("update");
    const next = Math.max(0, compute(row!.experience));
    await tx.update(titleProficiencies).set({ experience: next, updatedAt: new Date() }).where(key);
    return next;
  });
}

/** Sets one proficiency's experience to an exact total. Admins and owners only. Used by the debug tools. */
v1.post("/titles/:title/proficiencies/set", async (c) => {
  const title = c.req.param("title");
  if (!isTitleSlug(title)) {
    return c.json({ error: "Not Found", message: t("api.message.unknown-title") }, 404);
  }
  if (!canAdjustCurrency(c.var.user.role)) {
    return c.json(
      { error: "Forbidden", message: t("api.message.proficiency-adjust-forbidden") },
      403,
    );
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Bad Request", message: t("api.message.body-must-be-json") }, 400);
  }
  const parsed = proficiencySetSchema(body);
  if (parsed instanceof type.errors) {
    return c.json({ error: "Bad Request", message: t("api.message.proficiency-invalid") }, 400);
  }

  const { proficiency, experience } = parsed;
  if (!proficiencyIdsFor(title).includes(proficiency)) {
    return c.json({ error: "Bad Request", message: t("api.message.proficiency-unknown") }, 400);
  }

  const stored = await storeProficiencyExperience(
    getPlayerDb(c.var.environment),
    c.var.user.id,
    title,
    proficiency,
    () => experience,
  );
  return c.json({ success: true, proficiency, experience: stored });
});

v1.route("/", estateRoutes);
v1.route("/", mailRoutes);

export default v1;
