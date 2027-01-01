/**
 * Space and Rimelight Companion for AI agents, over the Model Context Protocol:
 *
 *   POST /v1/mcp           Space, for a signed-in employee
 *   POST /v1/player/mcp    the companion. Reading the game's data needs no account
 *
 * A tool of mcp-tools.ts calls the app's own route as the person, so the rights, the checks and the audit log are the route's.
 * The others are in content-mcp.ts, game-content-mcp.ts and companion-mcp.ts.
 *
 * An agent signs in as MCP describes it (OAuth 2.1 with PKCE): it finds the addresses under /.well-known, sends the person's
 * browser to the apps' own sign-in, and gets a session like an app's. Only a program on the person's computer can get one.
 */
import { requestMeta } from "@rimelight/audit";
import { type Context, Hono } from "hono";
import { getSql } from "#db/index.ts";
import { record } from "./audit.ts";
import { type Ask, companionTools } from "./companion-mcp.ts";
import {
  dispatchMcp,
  McpContent,
  type McpServer,
  type McpTool,
  McpToolError,
  requireString,
  schema,
  str,
} from "./content/content-mcp-logic.ts";
import { pageTools } from "./content/content-mcp.ts";
import { sha256Hex } from "./game-content-logic.ts";
import { gameTools } from "./game-content-mcp.ts";
import { COMPANION_TOOLS, metaOf, requestOf, type RouteTool, SPACE_TOOLS } from "./mcp-tools.ts";
import { playerOf } from "./player.ts";
import { caller, isResponse } from "./session.ts";

const SPACE: McpServer = {
  name: "rimelight-space",
  title: "Rimelight Space",
  version: "1.0.0",
  instructions:
    "Rimelight Space is the company's app: projects and issues, people, mail, drive, canvases, notes, pages, and the content of the game Grand Tale. You act as the signed-in person, with their rights. Game content (items, heroes, monsters, cards and so on): list_content_types shows the fields, create_content makes a draft and update_content fills it in. mark_content_ready puts it in the next release. `gtc release` compiles a candidate from everything that is ready; then approve_release, test_release and release_live. Ask the person before you approve or release, send mail, publish something, delete something for good, or change people and their roles.",
};
const COMPANION: McpServer = {
  name: "rimelight-companion",
  title: "Rimelight Companion",
  version: "1.0.0",
  instructions:
    "Rimelight Companion is the players' app for Grand Tale: the game's database, patch notes, Tale C decks and guides. Reading works without an account. What you save is private (visibility me) until the player asks to share it. Look cards up with list_cards and don't guess what the game has.",
};

/** The largest request: a file of 10 MB in base64, and some room. */
const REQUEST_MAX = 15 * 1024 * 1024;
const TEXT_MAX = 200_000;
const FILE_MAX = 3 * 1024 * 1024;
const NO_STORE = { "Cache-Control": "no-store" };

const metadataOf = (path: string) => `/.well-known/oauth-protected-resource${path}`;

/** Tells the agent's app to sign in, and where. */
function signInFirst(c: Context, path: string): Response {
  const origin = new URL(c.req.url).origin;
  return Response.json(
    { error: "unauthorized", message: "Sign in to continue." },
    {
      status: 401,
      headers: {
        ...NO_STORE,
        "WWW-Authenticate": `Bearer resource_metadata="${origin}${metadataOf(path)}"`,
      },
    },
  );
}

/* ---------- Calling the apps' routes ---------- */

function fromBase64(text: string): Uint8Array<ArrayBuffer> {
  try {
    return Uint8Array.from(atob(text.replace(/\s+/g, "")), (letter) => letter.charCodeAt(0));
  } catch {
    throw new McpToolError(400, "file_base64 isn't base64.");
  }
}

function toBase64(bytes: Uint8Array): string {
  let text = "";
  for (let at = 0; at < bytes.length; at += 0x8000) {
    text += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
  }
  return btoa(text);
}

type Send = (
  method: string,
  path: string,
  body?: BodyInit | null,
  headers?: Record<string, string>,
) => Promise<Response>;

/** Sends a request to the app inside this Worker, as the person who asks. */
function sender(c: Context, app: Hono): Send {
  // Under /v1, as from outside, so the audit log names the same routes.
  const site = new Hono().route("/v1", app);
  let execution: Context["executionCtx"] | undefined;
  try {
    execution = c.executionCtx;
  } catch {
    // There is none in a test.
  }
  const kept = ["authorization", "cf-connecting-ip", "cf-ray"].flatMap((name) => {
    const value = c.req.header(name);
    return value === undefined ? [] : [[name, value] as [string, string]];
  });
  const agent = `${c.req.header("user-agent") ?? "unknown"} (MCP)`;
  return async (method, path, body = null, headers = {}) =>
    site.request(
      new URL(`/v1${path}`, c.req.url),
      { method, body, headers: { ...Object.fromEntries(kept), "user-agent": agent, ...headers } },
      c.env,
      execution,
    );
}

/** What a route answered, for an agent: data, text, a picture or a small file. Throws what it refused. */
export async function read(response: Response): Promise<unknown> {
  const type = (response.headers.get("Content-Type") ?? "").split(";")[0]!.trim().toLowerCase();
  if (!response.ok) {
    const text = (await response.text()).slice(0, 2000);
    throw new McpToolError(response.status, text === "" ? "The request was refused." : text);
  }
  if (response.status === 204) return { success: true };
  if (type === "application/json") return response.json();
  const isText = /^text\/|^application\/(x-ndjson|jsonl|xml|yaml|toml)$|\+(xml|json)$/.test(type);
  const size = Number(response.headers.get("Content-Length") ?? 0);
  const tooLarge = () => {
    throw new McpToolError(
      413,
      `This file (${type}) is too large to read here. Open it in the app.`,
    );
  };
  if (size > (isText ? TEXT_MAX * 4 : FILE_MAX)) {
    await response.body?.cancel();
    return tooLarge();
  }
  if (isText) {
    const text = await response.text();
    const shown = text.length > TEXT_MAX ? `${text.slice(0, TEXT_MAX)}\n(It goes on.)` : text;
    return new McpContent([{ type: "text", text: shown }]);
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (bytes.length > FILE_MAX) return tooLarge();
  const data = toBase64(bytes);
  if (/^image\/(png|jpeg|webp|gif)$/.test(type)) {
    return new McpContent([{ type: "image", data, mimeType: type }]);
  }
  const uri = `file:///${await sha256Hex(bytes)}`;
  return new McpContent([{ type: "resource", resource: { uri, mimeType: type, blob: data } }]);
}

/** Runs a tool of mcp-tools.ts. */
async function callRoute(
  send: Send,
  tool: RouteTool,
  args: Record<string, unknown>,
): Promise<unknown> {
  const isFile = tool.sends === "file" || tool.sends === "form";
  const bytes = isFile ? fromBase64(requireString(args, "file_base64")) : null;
  const hash = bytes && tool.path.endsWith("/:hash") ? await sha256Hex(bytes) : null;
  const asked = requestOf(tool, hash === null ? args : { ...args, hash });
  if (typeof asked === "string") throw new McpToolError(400, asked);
  if (bytes === null) {
    const json = asked.json === null ? null : JSON.stringify(asked.json);
    const headers: Record<string, string> =
      json === null ? {} : { "Content-Type": "application/json" };
    return read(await send(asked.method, asked.path, json, headers));
  }
  const type = requireString(args, "content_type");
  const name = typeof args["file_name"] === "string" ? args["file_name"] : "file";
  if (tool.sends === "form") {
    const form = new FormData();
    form.set("file", new File([bytes], name, { type }));
    return read(await send(asked.method, asked.path, form));
  }
  const answer = await read(
    await send(asked.method, asked.path, bytes, {
      "Content-Type": type,
      "Content-Length": String(bytes.length),
      "X-File-Name": encodeURIComponent(name),
    }),
  );
  return hash === null ? answer : { ...(answer as object), hash };
}

const asker =
  (send: Send): Ask =>
  async (route, json) => {
    const [method = "", path = ""] = route.split(" ");
    const body = json === undefined ? null : JSON.stringify(json);
    return read(
      await send(method, path, body, body === null ? {} : { "Content-Type": "application/json" }),
    );
  };

/** Uploading to a drive takes several requests, so it has a tool of its own. */
const uploadToDrive = (send: Send): McpTool => ({
  name: "upload_drive_file",
  description: "Put a file in a drive, at most 10 MB.",
  inputSchema: schema(
    {
      drive: str("The drive's id, from list_drives"),
      folder: str("Folder id. The top when left out"),
      file_name: str("Its name, with the extension"),
      content_type: str("Its media type, such as text/markdown"),
      file_base64: str("The file's bytes in base64"),
    },
    ["drive", "file_name", "content_type", "file_base64"],
  ),
  annotations: { readOnlyHint: false, destructiveHint: false },
  run: async (_ctx, args) => {
    const ask = asker(send);
    const bytes = fromBase64(requireString(args, "file_base64"));
    const uploads = `/drive/drives/${encodeURIComponent(requireString(args, "drive"))}/uploads`;
    const begun = (await ask(`POST ${uploads}`, {
      name: requireString(args, "file_name"),
      mime: requireString(args, "content_type"),
      size: bytes.length,
      folder: args.folder ?? null,
    })) as { file: { id: string }; partBytes: number; totalParts: number };
    const upload = `${uploads}/${begun.file.id}`;
    const part = async (n: number, some: Uint8Array<ArrayBuffer>) =>
      read(
        await send("PUT", `${upload}/parts/${n}`, some, { "Content-Length": String(some.length) }),
      );
    // A small file goes in one part and is complete with it.
    if (begun.totalParts === 0) return part(1, bytes);
    for (let n = 1; n <= begun.totalParts; n++) {
      await part(n, bytes.slice((n - 1) * begun.partBytes, n * begun.partBytes));
    }
    return ask(`POST ${upload}/complete`, {});
  },
});

/* ---------- The two servers ---------- */

const routeTools = (send: Send, all: RouteTool[]): McpTool[] =>
  all.map((tool) => ({ ...metaOf(tool), run: async (_ctx, args) => callRoute(send, tool, args) }));

const READS = /^(get|list|search)_/;

/** The tools that don't go through a route. What they change is written to the audit log here. */
const audited = (c: Context, tools: McpTool[]): McpTool[] =>
  tools.map((tool) => {
    const reads = READS.test(tool.name);
    return {
      ...tool,
      annotations: { readOnlyHint: reads, destructiveHint: tool.name === "publish_draft" },
      run: async (ctx, args) => {
        const answer = await tool.run(ctx, args);
        if (!reads) {
          await record({
            actorId: ctx.userId,
            area: "mcp",
            action: tool.name,
            targetKind: "content",
            targetId: String(args.key ?? args.draftId ?? args.pageId ?? args.slug ?? tool.name),
            detail: {},
            ...requestMeta(c),
          });
        }
        return answer;
      },
    };
  });

/** Reads one message. Null when it is too large or isn't JSON. */
async function messageOf(c: Context): Promise<unknown> {
  if (Number(c.req.header("Content-Length") ?? 0) > REQUEST_MAX) return null;
  return c.req.json().catch(() => null);
}

async function answer(
  message: unknown,
  tools: McpTool[],
  userId: string,
  server: McpServer,
): Promise<Response> {
  // A notification wants no answer.
  if (typeof message === "object" && message !== null && !("id" in message)) {
    return new Response(null, { status: 202, headers: NO_STORE });
  }
  const sql = getSql();
  try {
    const reply = await dispatchMcp(message, tools, { sql, userId }, server);
    return Response.json(reply, { headers: NO_STORE });
  } catch (err) {
    console.error(`${server.name} MCP failed`, err);
    const id = (message as { id?: string | number | null } | null)?.id ?? null;
    return Response.json(
      { jsonrpc: "2.0", id, error: { code: -32603, message: "Internal error." } },
      { headers: NO_STORE },
    );
  } finally {
    await sql.end({ timeout: 5 }).catch(() => undefined);
  }
}

/** Exchanges the code of the sign-in for a session, in the words of OAuth. */
async function token(c: Context, send: Send, exchange: string, name: string): Promise<Response> {
  const form = await c.req.parseBody();
  const fail = (error: string) => Response.json({ error }, { status: 400, headers: NO_STORE });
  if (form["grant_type"] !== "authorization_code") return fail("unsupported_grant_type");
  const body = JSON.stringify({ code: form["code"], code_verifier: form["code_verifier"] });
  const answer = await send("POST", exchange, body, { "Content-Type": "application/json" });
  if (answer.status >= 500) return answer;
  if (!answer.ok) return fail("invalid_grant");
  const session = (await answer.json()) as Record<string, unknown>;
  return Response.json(
    { access_token: session[name], token_type: "Bearer" },
    { headers: NO_STORE },
  );
}

/** Every agent is the same public client, so there is nothing to keep. The sign-in itself checks where the code goes. */
async function register(c: Context): Promise<Response> {
  const body = (await c.req.json().catch(() => null)) as { redirect_uris?: unknown } | null;
  if (!Array.isArray(body?.redirect_uris)) {
    return Response.json({ error: "invalid_redirect_uri" }, { status: 400, headers: NO_STORE });
  }
  return Response.json(
    {
      client_id: "agent",
      redirect_uris: body.redirect_uris,
      token_endpoint_auth_method: "none",
      grant_types: ["authorization_code"],
      response_types: ["code"],
    },
    { status: 201, headers: NO_STORE },
  );
}

/** The routes under /v1. `app` is the whole API, which the tools call. */
export function mcpRoutes(app: Hono): Hono {
  const routes = new Hono();

  routes.post("/mcp", async (c) => {
    const who = await caller(c);
    if (isResponse(who)) return who.status === 401 ? signInFirst(c, "/v1/mcp") : who;
    const send = sender(c, app);
    const tools = [
      ...audited(c, [...pageTools, ...gameTools]),
      ...routeTools(send, SPACE_TOOLS),
      uploadToDrive(send),
    ];
    return answer(await messageOf(c), tools, who.id, SPACE);
  });

  routes.post("/player/mcp", async (c) => {
    const message = (await messageOf(c)) as { method?: string; params?: { name?: string } } | null;
    const send = sender(c, app);
    const { origin } = new URL(c.req.url);
    const own = companionTools(asker(send), (address) => `${origin}/b/${address}`);
    // Without a session everything but the player's own things works. A session that ended has to be renewed.
    const given = c.req.header("Authorization") !== undefined;
    const wanted = message?.method === "tools/call" ? message.params?.name : undefined;
    const private_ = [...COMPANION_TOOLS, ...own].some((t) => t.name === wanted && t.account);
    let userId = "";
    if (given || private_) {
      const sql = getSql();
      const player = given
        ? await playerOf(c, sql).finally(() => sql.end({ timeout: 5 }).catch(() => undefined))
        : null;
      if (!player) return signInFirst(c, "/v1/player/mcp");
      userId = player.id;
    }
    const tools = [
      ...routeTools(send, COMPANION_TOOLS),
      // `tools/list` sends every field but `run`, so the one only this route reads is taken off.
      ...own.map((tool) => {
        const listed: McpTool & { account?: boolean } = { ...tool };
        delete listed.account;
        return listed;
      }),
    ];
    return answer(message, tools, userId, COMPANION);
  });

  // Neither server sends anything by itself, so there is no stream to open.
  for (const path of ["/mcp", "/player/mcp"]) {
    routes.on(
      ["GET", "DELETE"],
      path,
      () => new Response(null, { status: 405, headers: { Allow: "POST" } }),
    );
  }
  routes.post("/auth/token", (c) => token(c, sender(c, app), "/auth/exchange", "session_token"));
  routes.post("/player/token", (c) => token(c, sender(c, app), "/player/exchange", "token"));
  routes.post("/auth/register", register);
  routes.post("/player/register", register);
  return routes;
}

/** The addresses an agent looks up before it signs in, under /.well-known. */
export const mcpSignIn = new Hono();
for (const [resource, issuer, name] of [
  ["/v1/mcp", "/v1/auth", SPACE.title],
  ["/v1/player/mcp", "/v1/player", COMPANION.title],
] as const) {
  mcpSignIn.get(`/oauth-protected-resource${resource}`, (c) => {
    const { origin } = new URL(c.req.url);
    return c.json({
      resource: origin + resource,
      resource_name: name,
      authorization_servers: [origin + issuer],
      bearer_methods_supported: ["header"],
    });
  });
  mcpSignIn.get(`/oauth-authorization-server${issuer}`, (c) => {
    const at = new URL(c.req.url).origin + issuer;
    return c.json({
      issuer: at,
      authorization_endpoint: `${at}/login`,
      token_endpoint: `${at}/token`,
      registration_endpoint: `${at}/register`,
      response_types_supported: ["code"],
      grant_types_supported: ["authorization_code"],
      code_challenge_methods_supported: ["S256"],
      token_endpoint_auth_methods_supported: ["none"],
    });
  });
}
