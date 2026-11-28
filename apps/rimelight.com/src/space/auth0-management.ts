/**
 * Auth0 Management API calls for Rimelight Space people admin: create the sign-in account for a new
 * employee with a temporary password, set that password on an account that already exists, and delete
 * an account (when a person is removed, or when the rest of a create fails).
 *
 * Uses the website's own Auth0 application (client credentials, the Management API client grant). Secrets
 * and tokens are never logged; errors carry only the HTTP status and Auth0's error code.
 */
import { env } from "cloudflare:workers";

const MANAGEMENT_AUDIENCE = "https://rimelight.eu.auth0.com/api/v2/";
const DB_CONNECTION = "Username-Password-Authentication";
const TEMP_PASSWORD_LENGTH = 16;
/** Upper case without I and O, lower case without l, digits without 0 and 1, and the symbols. */
const TEMP_UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const TEMP_LOWER = "abcdefghijkmnopqrstuvwxyz";
const TEMP_DIGIT = "23456789";
const TEMP_SYMBOL = "-_!";
const TEMP_ALL = TEMP_UPPER + TEMP_LOWER + TEMP_DIGIT + TEMP_SYMBOL;

/** An Auth0 call failed. The message is safe to log: it has no secret, token or password. */
export class Auth0Error extends Error {
  readonly status: number | null;
  constructor(message: string, status: number | null) {
    super(message);
    this.name = "Auth0Error";
    this.status = status;
  }
}

type Config = { domain: string; clientId: string; clientSecret: string };

function config(): Config {
  const e = env as unknown as Record<string, string | undefined>;
  const get = (name: string): string => {
    const value = (e[name] ?? "").trim();
    if (!value) throw new Error(`missing setting ${name}`);
    return value;
  };
  return {
    domain: get("AUTH0_DOMAIN"),
    clientId: get("AUTH0_CLIENT_ID"),
    clientSecret: get("AUTH0_CLIENT_SECRET"),
  };
}

/**
 * A 16-character temporary password that is easy to type and meets typical Auth0 policies: it always
 * has an upper-case letter, a lower-case letter, a digit and a symbol, and no ambiguous characters.
 */
export function temporaryPassword(): string {
  for (;;) {
    const bytes = new Uint8Array(TEMP_PASSWORD_LENGTH);
    crypto.getRandomValues(bytes);
    let out = "";
    for (const b of bytes) out += TEMP_ALL[b % TEMP_ALL.length];
    if (/[A-Z]/.test(out) && /[a-z]/.test(out) && /[0-9]/.test(out) && /[-_!]/.test(out)) {
      return out;
    }
  }
}

/** Calls the Management API with a fresh client-credentials token and returns the parsed JSON (or null). */
async function managementCall(
  cfg: Config,
  token: string,
  method: string,
  path: string,
  body?: unknown,
): Promise<{ status: number; json: unknown }> {
  const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
  const init: RequestInit = { method, headers };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(body);
  }
  const res = await fetch(`https://${cfg.domain}/api/v2/${path}`, init);
  const json: unknown = await res.json().catch(() => null);
  return { status: res.status, json };
}

function errorCode(json: unknown): string {
  const code = (json as { errorCode?: unknown } | null)?.errorCode;
  return typeof code === "string" ? code : "unknown";
}

/** Gets a Management API access token with the website's client credentials. */
export async function managementToken(): Promise<string> {
  const cfg = config();
  const res = await fetch(`https://${cfg.domain}/oauth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      audience: MANAGEMENT_AUDIENCE,
      grant_type: "client_credentials",
    }),
  });
  const json = (await res.json().catch(() => null)) as { access_token?: unknown } | null;
  if (!res.ok || typeof json?.access_token !== "string") {
    throw new Auth0Error(`token request failed (${res.status})`, res.status);
  }
  return json.access_token;
}

/**
 * Creates a database-connection account for an employee with `app_metadata.user_type = "employee"`, with
 * the given temporary password. If Auth0 says the email already has an account (409), that account's user
 * id is reused and its password is set to the given one. Returns the Auth0 user id (`sub`, for example
 * "auth0|...") and whether this call created it.
 */
export async function createEmployeeAccount(
  token: string,
  email: string,
  name: string,
  password: string,
): Promise<{ userId: string; created: boolean }> {
  const cfg = config();
  const created = await managementCall(cfg, token, "POST", "users", {
    email,
    connection: DB_CONNECTION,
    email_verified: false,
    password,
    name,
    app_metadata: { user_type: "employee" },
  });
  if (created.status === 201) {
    const id = (created.json as { user_id?: unknown } | null)?.user_id;
    if (typeof id === "string" && id) return { userId: id, created: true };
    throw new Auth0Error("create user response had no user_id", created.status);
  }
  if (created.status === 409) {
    const found = await managementCall(
      cfg,
      token,
      "GET",
      `users-by-email?email=${encodeURIComponent(email)}`,
    );
    const first = Array.isArray(found.json) ? (found.json[0] as { user_id?: unknown }) : undefined;
    const userId = first?.user_id;
    if (found.status === 200 && typeof userId === "string") {
      const reset = await managementCall(
        cfg,
        token,
        "PATCH",
        `users/${encodeURIComponent(userId)}`,
        {
          password,
          connection: DB_CONNECTION,
        },
      );
      if (reset.status !== 200) {
        throw new Auth0Error(
          `password reset failed (${reset.status}, ${errorCode(reset.json)})`,
          reset.status,
        );
      }
      return { userId, created: false };
    }
    throw new Auth0Error(`user lookup failed (${found.status})`, found.status);
  }
  throw new Auth0Error(
    `create user failed (${created.status}, ${errorCode(created.json)})`,
    created.status,
  );
}

/** Deletes an Auth0 account (a removed person, or an account this request created and must roll back). */
export async function deleteAccount(token: string, userId: string): Promise<void> {
  const cfg = config();
  const res = await managementCall(cfg, token, "DELETE", `users/${encodeURIComponent(userId)}`);
  if (res.status !== 204 && res.status !== 404) {
    throw new Auth0Error(`delete user failed (${res.status})`, res.status);
  }
}
