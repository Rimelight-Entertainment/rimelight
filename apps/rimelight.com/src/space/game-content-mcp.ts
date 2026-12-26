/**
 * The game content tools of Space's MCP server (mcp.ts). They read content and change drafts through the same functions as
 * Space, with the same rights, and name fields, options and records as people do. The release steps are routes, in mcp-tools.ts.
 */
import {
  McpToolError,
  type McpTool,
  obj,
  optionalObject,
  requireString,
  schema,
  str,
} from "./content/content-mcp-logic.ts";
import {
  asCall,
  type Call,
  createRecord,
  hiddenFrom,
  historyOf,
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
  id: row.id,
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
    description: `Change fields of a record's draft. Fields that aren't given stay, and null empties one. The draft is no longer ready after this: mark_content_ready does that. ${VALUES_HINT}`,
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
  {
    name: "mark_content_ready",
    description:
      "Mark a record's draft as ready for the next release, or as not ready. The values are checked in full when the release is compiled.",
    inputSchema: schema(
      {
        key: str("The record's key"),
        revision: { type: "integer", description: "The revision from get_content" },
        ready: { type: "boolean" },
        needs_build: {
          type: "boolean",
          description:
            "Whether it only works with a new build of the game. Stays as it is when left out",
        },
      },
      ["key", "revision", "ready"],
    ),
    run: async (_ctx, args) => {
      need(call, "edit");
      const row = await byKey(call, requireString(args, "key"));
      if (!row.draft || row.body === null) throw new McpToolError(409, "It has no draft.");
      return saveDraft(call, row.id, {
        revision: args.revision,
        body: row.body,
        hash: await sha256Hex(new TextEncoder().encode(row.body)),
        ready: args.ready === true,
        needs_build: args.needs_build ?? row.needs_build,
      });
    },
  },
];

/** The tools, each with the game it is about. A refusal becomes an answer the caller can read. */
export const gameTools: McpTool[] = tools(null as never).map(({ inputSchema, ...tool }) => ({
  ...tool,
  inputSchema: {
    ...inputSchema,
    properties: { game: str("The game. grand-tale when left out"), ...inputSchema.properties },
  },
  run: async (ctx, args) => {
    try {
      const { game = "grand-tale", ...rest } = args;
      return await asCall(ctx.userId, String(game), "read", async (call) =>
        tools(call)
          .find((t) => t.name === tool.name)!
          .run(ctx, rest),
      );
    } catch (err) {
      if (err instanceof Refusal) throw new McpToolError(err.status, err.message);
      if (err instanceof ValueError) throw new McpToolError(422, err.message);
      throw err;
    }
  },
}));
