import { Hono, type Context } from "hono";
import { type } from "arktype";
import { getDb } from "#db";
import { componentMetadata } from "#db/schema";
import { eq, desc } from "drizzle-orm";

const jsonRecord = type("Record<string, unknown>").narrow(
  (v, ctx) => !Array.isArray(v) || ctx.mustBe("an object"),
);

export const extractMetadataSchema = type({
  componentPath: "string > 0",
});

export const updateMetadataSchema = type({
  "version?": "string > 0 | undefined",
  "props?": jsonRecord.or("undefined"),
  "slots?": jsonRecord.or("undefined"),
  "emits?": jsonRecord.or("undefined"),
  "theme?": jsonRecord.or("null | undefined"),
});

export const renderSchema = type({
  componentCode: "string > 0",
  "framework?": "string > 0 | undefined",
  "height?": "string > 0 | undefined",
  "width?": "string > 0 | undefined",
});

export const validatePropsSchema = type({
  componentName: "string > 0",
  "props?": jsonRecord.or("undefined"),
});

export const updateContentSchema = type({
  "componentName?": "string > 0 | undefined",
  "version?": "string > 0 | undefined",
  "framework?": "string > 0 | undefined",
  "filePath?": "string > 0 | undefined",
  "props?": jsonRecord.or("undefined"),
  "slots?": jsonRecord.or("undefined"),
  "emits?": jsonRecord.or("undefined"),
  "theme?": jsonRecord.or("null | undefined"),
});

export const createContentSchema = type({
  componentName: "string > 0",
  version: "string > 0",
  framework: "string > 0",
  filePath: "string > 0",
  props: jsonRecord,
  slots: jsonRecord,
  emits: jsonRecord,
  "theme?": jsonRecord.or("null | undefined"),
});

/** Parses the request body as JSON without throwing. */
async function readJson(
  c: Context,
): Promise<{ ok: true; data: unknown } | { ok: false; error: string }> {
  try {
    return { ok: true, data: await c.req.json() };
  } catch {
    return { ok: false, error: "Request body must be valid JSON" };
  }
}

const docs = new Hono();

docs.get("/metadata/:componentName", async (c) => {
  const db = getDb();
  try {
    const componentName = c.req.param("componentName");
    const result = await db
      .select()
      .from(componentMetadata)
      .where(eq(componentMetadata.componentName, componentName))
      .orderBy(desc(componentMetadata.extractedAt))
      .limit(1);

    if (!result[0]) return c.json({ error: "Component not found" }, 404);

    return c.json({ metadata: result[0] });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

docs.post("/metadata/extract", async (c) => {
  const db = getDb();
  try {
    const raw = await readJson(c);
    if (!raw.ok) return c.json({ error: raw.error }, 400);
    const parsed = extractMetadataSchema(raw.data);
    if (parsed instanceof type.errors) {
      return c.json({ error: parsed.summary }, 400);
    }
    const { componentPath } = parsed;

    const fs = await import("fs");
    let content = "";
    try {
      content = fs.readFileSync(componentPath, "utf-8");
    } catch {
      return c.json({ error: "Failed to read component file" }, 400);
    }

    const componentName =
      componentPath
        .split("/")
        .pop()
        ?.replace(/\.[^/.]+$/, "") || "unknown";
    const props: Record<string, any> = { raw: content, extractedAt: new Date().toISOString() };
    const slots: Record<string, any> = {};
    const emits: Record<string, any> = {};

    const record: typeof componentMetadata.$inferInsert = {
      componentName,
      version: "latest",
      framework: "solid",
      filePath: componentPath,
      props,
      slots,
      emits,
      theme: {},
    };

    const result = await db
      .insert(componentMetadata)
      .values(record)
      .onConflictDoUpdate({
        target: [componentMetadata.componentName, componentMetadata.version],
        set: {
          framework: record.framework,
          filePath: record.filePath,
          props: record.props,
          slots: record.slots,
          emits: record.emits,
          theme: record.theme,
          updatedAt: new Date(),
        },
      })
      .returning();

    return c.json({ metadata: result[0] });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

docs.put("/metadata/:componentName", async (c) => {
  const db = getDb();
  try {
    const componentName = c.req.param("componentName");
    const raw = await readJson(c);
    if (!raw.ok) return c.json({ error: raw.error }, 400);
    const parsed = updateMetadataSchema(raw.data);
    if (parsed instanceof type.errors) {
      return c.json({ error: parsed.summary }, 400);
    }

    const existing = await db
      .select()
      .from(componentMetadata)
      .where(eq(componentMetadata.componentName, componentName))
      .limit(1);
    if (!existing[0]) return c.json({ error: "Component not found" }, 404);

    const { version, props, slots, emits, theme } = parsed;
    const updateData = {
      updatedAt: new Date(),
      ...(version !== undefined ? { version } : {}),
      ...(props !== undefined ? { props } : {}),
      ...(slots !== undefined ? { slots } : {}),
      ...(emits !== undefined ? { emits } : {}),
      ...(theme !== undefined ? { theme } : {}),
    };

    const result = await db
      .update(componentMetadata)
      .set(updateData)
      .where(eq(componentMetadata.componentName, componentName))
      .returning();

    return c.json({ metadata: result[0] });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

docs.delete("/metadata/:componentName", async (c) => {
  const db = getDb();
  try {
    const componentName = c.req.param("componentName");
    await db.delete(componentMetadata).where(eq(componentMetadata.componentName, componentName));
    return c.json({ success: true });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

docs.post("/render", async (c) => {
  try {
    const raw = await readJson(c);
    if (!raw.ok) return c.json({ error: raw.error }, 400);
    const parsed = renderSchema(raw.data);
    if (parsed instanceof type.errors) {
      return c.json({ error: parsed.summary }, 400);
    }
    const componentCode = parsed.componentCode;
    const framework = parsed.framework || "solid";
    const height = parsed.height || "300px";
    const width = parsed.width || "100%";

    return c.json({
      rendered: {
        html: componentCode,
        framework,
        height,
        width,
        error: null,
      },
    });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

docs.post("/validate-props", async (c) => {
  const db = getDb();
  try {
    const raw = await readJson(c);
    if (!raw.ok) return c.json({ error: raw.error }, 400);
    const parsed = validatePropsSchema(raw.data);
    if (parsed instanceof type.errors) {
      return c.json({ error: parsed.summary }, 400);
    }
    const { componentName, props } = parsed;

    const metadata = await db
      .select()
      .from(componentMetadata)
      .where(eq(componentMetadata.componentName, componentName))
      .limit(1);

    if (!metadata[0]) {
      return c.json({ valid: true, warnings: [`No metadata found for ${componentName}`] });
    }

    const errors: string[] = [];
    const warnings: string[] = [];

    const knownProps = metadata[0].props || {};
    if (props && typeof props === "object") {
      for (const key of Object.keys(props)) {
        if (!knownProps[key] && key !== "class" && key !== "id") {
          warnings.push(`Unknown prop: ${key}`);
        }
      }
    }

    return c.json({ valid: errors.length === 0, errors, warnings });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

docs.get("/content/:pageId", async (c) => {
  const db = getDb();
  try {
    const pageId = c.req.param("pageId");
    const [page] = await db
      .select()
      .from(componentMetadata)
      .where(eq(componentMetadata.id, pageId))
      .limit(1);
    if (!page) return c.json({ error: "Content not found" }, 404);
    return c.json({ content: page });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

docs.put("/content/:pageId", async (c) => {
  const db = getDb();
  try {
    const pageId = c.req.param("pageId");
    const raw = await readJson(c);
    if (!raw.ok) return c.json({ error: raw.error }, 400);
    const parsed = updateContentSchema(raw.data);
    if (parsed instanceof type.errors) {
      return c.json({ error: parsed.summary }, 400);
    }
    const { componentName, version, framework, filePath, props, slots, emits, theme } = parsed;
    const result = await db
      .update(componentMetadata)
      .set({
        updatedAt: new Date(),
        ...(componentName !== undefined ? { componentName } : {}),
        ...(version !== undefined ? { version } : {}),
        ...(framework !== undefined ? { framework } : {}),
        ...(filePath !== undefined ? { filePath } : {}),
        ...(props !== undefined ? { props } : {}),
        ...(slots !== undefined ? { slots } : {}),
        ...(emits !== undefined ? { emits } : {}),
        ...(theme !== undefined ? { theme } : {}),
      })
      .where(eq(componentMetadata.id, pageId))
      .returning();
    return c.json({ content: result[0] });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

docs.post("/content", async (c) => {
  const db = getDb();
  try {
    const raw = await readJson(c);
    if (!raw.ok) return c.json({ error: raw.error }, 400);
    const parsed = createContentSchema(raw.data);
    if (parsed instanceof type.errors) {
      return c.json({ error: parsed.summary }, 400);
    }
    const { componentName, version, framework, filePath, props, slots, emits, theme } = parsed;
    const result = await db
      .insert(componentMetadata)
      .values({
        componentName,
        version,
        framework,
        filePath,
        props,
        slots,
        emits,
        ...(theme !== undefined ? { theme } : {}),
      })
      .returning();
    return c.json({ content: result[0] });
  } catch (err: any) {
    return c.json({ error: err.message }, 500);
  }
});

export default docs;
