/**
 * Game content for AI tools over MCP: POST /v1/game-content/:title/mcp, with a Space session. The tools read content and
 * change drafts through the same functions as Space, with the same rights. Nothing here marks a draft ready, and there is no
 * tool that approves, tests, releases or restores: those steps are for people (Space's PROJECT.md, 6.8).
 */
import { Hono } from "hono";
import { json } from "./canvas-access.ts";
import {
  dispatchMcp,
  McpToolError,
  type McpTool,
  obj,
  optionalObject,
  requireString,
  schema,
  str,
} from "./content/content-mcp-logic.ts";
import {
  type Call,
  createRecord,
  handle,
  hiddenFrom,
  historyOf,
  jsonBody,
  need,
  recordRows,
  Refusal,
  saveDraft,
  typeRows,
} from "./game-content.ts";
import { sha256Hex } from "./game-content-logic.ts";
import {
  canonicalJson,
  type Contents,
  type ContentType,
  type Names,
  readFields,
  ValueError,
  writeFields,
} from "./game-content-values.ts";

const FOUND_MAX = 50;
const VALUES_HINT =
  "Values are by field name: decimals and percents as decimals, durations in seconds, enum options and cases by name, other records by key. A translated text is { en, pt-BR, es }. A list is [{ id, value }], where a new item has no id. A variant is { case, ...fields }. The text of a page is a list of blocks, { type, props, children }, where a new block has no id.";

type Row = Awaited<ReturnType<typeof recordRows>>["records"][number];

async function namesOf(call: Call): Promise<Names> {
  const rows = await call.sql`SELECT id::text AS id, key FROM gc_records
    WHERE title = ${call.title} AND discarded_at IS NULL`;
  const hidden = await hiddenFrom(call);
  const seen = rows.map((r) => [String(r["id"]), String(r["key"])] as const);
  return {
    types: (await typeRows(call)) as ContentType[],
    keys: new Map(seen.filter(([id]) => !hidden.get(id)?.has(id))),
  };
}

const typeById = (names: Names, id: string): ContentType =>
  names.types.find((t) => t.id === id) ??
  (() => {
    throw new McpToolError(409, "Its type isn't uploaded.");
  })();

const contentsOf = (row: Row): Contents =>
  row.body === null
    ? {
        id: row.id,
        type: row.type,
        key: row.key,
        ...(row.code !== null && { code: row.code }),
        values: {},
      }
    : (JSON.parse(row.body) as Contents);

const summary = (names: Names, row: Row) => ({
  key: row.key,
  type: names.types.find((t) => t.id === row.type)?.name ?? row.type,
  code: row.code,
  live: row.live,
  draft: row.draft,
  ready: row.ready,
});

async function byKey(call: Call, key: string): Promise<Row> {
  const { records } = await recordRows(call, { type: null, key, after: "", limit: 1 });
  if (!records[0]) throw new McpToolError(404, `There is no record ${key}.`);
  return records[0];
}

const tools = (call: Call): McpTool[] => [
  {
    name: "list_content_types",
    description:
      "List the types of game content: their fields, options and cases. Types with preview true are copies that can't be changed here.",
    inputSchema: schema({}),
    run: async () => ({ types: await typeRows(call) }),
  },
  {
    name: "search_content",
    description: `Find records by a part of their key or text, at most ${FOUND_MAX}. Without a query, lists them by key.`,
    inputSchema: schema({
      query: str("Text to look for"),
      type: str("Only this type, by name"),
      after: str("The last key of the previous answer, to continue"),
    }),
    run: async (_ctx, args) => {
      const names = await namesOf(call);
      const wanted = typeof args.type === "string" ? args.type : null;
      const type = names.types.find((t) => t.name === wanted) ?? null;
      if (wanted !== null && type === null) {
        throw new McpToolError(400, `There is no type ${wanted}.`);
      }
      const { records, next } = await recordRows(call, {
        type: type?.id ?? null,
        key: null,
        after: typeof args.after === "string" ? args.after : "",
        limit: FOUND_MAX,
        text: typeof args.query === "string" ? args.query : null,
      });
      return { records: records.map((row) => summary(names, row)), next };
    },
  },
  {
    name: "get_content",
    description: `Get a record: its draft, or its live contents when it has none. ${VALUES_HINT}`,
    inputSchema: schema({ key: str("The record's key, such as item.ore.copper") }, ["key"]),
    run: async (_ctx, args) => {
      const row = await byKey(call, requireString(args, "key"));
      const names = await namesOf(call);
      const contents = contentsOf(row);
      return {
        ...summary(names, row),
        revision: row.revision,
        retired: contents.retired === true,
        values: readFields(names, typeById(names, row.type).field, contents.values),
        // Limited to roles the person doesn't have. A save leaves these as they are.
        ...(row.hidden.length > 0 && {
          hidden_fields: (typeById(names, row.type).field ?? [])
            .filter((field) => row.hidden.includes(field.id))
            .map((field) => field.name),
        }),
      };
    },
  },
  {
    name: "get_content_history",
    description: "List the versions in which a record changed, newest first.",
    inputSchema: schema({ key: str("The record's key") }, ["key"]),
    run: async (_ctx, args) => {
      const row = await byKey(call, requireString(args, "key"));
      const names = await namesOf(call);
      const { field } = typeById(names, row.type);
      const { versions } = await historyOf(call, row.id);
      return {
        versions: versions.map(({ body, ...about }) => ({
          ...about,
          values: readFields(names, field, (JSON.parse(body) as Contents).values),
        })),
      };
    },
  },
  {
    name: "create_content",
    description:
      "Create an empty record as a draft. The server gives it its id and player code. Fill it in with update_content.",
    inputSchema: schema(
      { type: str("The type's name"), key: str("The key, such as item.ore.copper") },
      ["type", "key"],
    ),
    run: async (_ctx, args) => {
      need(call, "edit");
      const name = requireString(args, "type");
      const type = ((await typeRows(call)) as ContentType[]).find((t) => t.name === name);
      if (!type) throw new McpToolError(400, `There is no type ${name}.`);
      const { key, code, revision } = await createRecord(call, {
        type: type.id,
        key: requireString(args, "key"),
        id: null,
        code: null,
      });
      return { key, code, revision };
    },
  },
  {
    name: "update_content",
    description: `Change fields of a record's draft. Fields that aren't given stay, and null empties one. The draft is no longer ready until a person marks it, because Space checks the values then. ${VALUES_HINT}`,
    inputSchema: schema(
      {
        key: str("The record's key"),
        revision: {
          type: "integer",
          description:
            "The revision from get_content. The change is refused if someone saved since.",
        },
        values: obj("The fields to change, by name"),
      },
      ["key", "revision", "values"],
    ),
    run: async (_ctx, args) => {
      need(call, "edit");
      const row = await byKey(call, requireString(args, "key"));
      const names = await namesOf(call);
      const contents = contentsOf(row);
      contents.values = writeFields(
        names,
        typeById(names, row.type).field,
        optionalObject(args, "values") ?? {},
        contents.values,
      );
      const body = canonicalJson(contents);
      return saveDraft(call, row.id, {
        revision: args.revision,
        body,
        hash: await sha256Hex(new TextEncoder().encode(body)),
        ready: false,
        needs_build: row.needs_build,
      });
    },
  },
];

/** Runs a tool, and turns its refusals into answers the caller can read. */
const guarded = (tool: McpTool): McpTool => ({
  ...tool,
  run: async (ctx, args) => {
    try {
      return await tool.run(ctx, args);
    } catch (err) {
      if (err instanceof Refusal) throw new McpToolError(err.status, err.message);
      if (err instanceof ValueError) throw new McpToolError(422, err.message);
      throw err;
    }
  },
});

const gameContentMcp = new Hono();

gameContentMcp.post("/game-content/:title/mcp", (c) =>
  handle(c, "read", async (call) => {
    const table = tools(call).map(guarded);
    return json(
      await dispatchMcp(await jsonBody(c), table, { sql: call.sql, userId: call.userId }),
    );
  }),
);

export default gameContentMcp;
