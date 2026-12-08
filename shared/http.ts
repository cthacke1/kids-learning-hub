import { gameForOrigin } from "../games.config";
import { HubError } from "./errors";
import { accountId, devAccountId } from "./ids";
import { DEV_COOKIE, MAX_BODY_CHARS, PLAY_COOKIE, PLAY_TTL_MS } from "./limits";
import { Playroom } from "./service";
import type { Store } from "./store";
import { assertSecret, devParentFromCookie, readCookieValue, signClaims } from "./tokens";
import { isRecord, normalizeEmail } from "./validate";

export type Parent = { id: string; email: string };

export type HandlerOptions = {
  store: Store;
  secret: string;
  isDev: boolean;
  getParent: (req: Request) => Promise<Parent | null>;
  now?: () => number;
};

const KID_PATH = /^\/api\/kids\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

export function createHandler(options: HandlerOptions): (req: Request) => Promise<Response> {
  const now = options.now ?? (() => Date.now());
  const hub = new Playroom(options.store, options.secret, { isDev: options.isDev, now });

  return async function handler(req: Request): Promise<Response> {
    const url = new URL(req.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const gameRoute = path.startsWith("/api/game");
    try {
      if (req.method === "OPTIONS" && gameRoute) return preflight(req, options.isDev);
      if (gameRoute) return await handleGame(req, path, hub, options.isDev);
      return await handleFamily(req, path, hub, options, now);
    } catch (error) {
      const headers = new Headers();
      if (gameRoute) applyGameCors(headers, req, options.isDev);
      if (error instanceof HubError) return json(error.status, { error: error.message, code: error.code }, headers);
      if (options.isDev && error instanceof Error) console.error(error.name);
      else console.error("playroom_api_error");
      return json(500, { error: "Something went wrong. Please try again.", code: "server" }, headers);
    }
  };
}

async function handleFamily(
  req: Request,
  path: string,
  hub: Playroom,
  options: HandlerOptions,
  now: () => number,
): Promise<Response> {
  if (path === "/api/dev/status" && req.method === "GET") {
    return json(200, { dev: options.isDev });
  }

  if (path === "/api/dev/login" && req.method === "POST") {
    if (!options.isDev) throw new HubError(404, "Not found.", "not_found");
    assertApp(req);
    assertSecret(options.secret);
    requireJson(req);
    const body = await readJson(req);
    if (!isRecord(body)) throw new HubError(400, "Enter an email address.", "bad_email");
    const email = normalizeEmail(body.email);
    const id = devAccountId(email);
    const token = signClaims({ purpose: "dev", sub: id, email }, options.secret, PLAY_TTL_MS, now());
    const headers = new Headers();
    writeCookie(headers, req, DEV_COOKIE, token, PLAY_TTL_MS / 1000);
    return json(200, { parent: { id, email }, dev: true }, headers);
  }

  if (path === "/api/dev/logout" && req.method === "POST") {
    if (!options.isDev) throw new HubError(404, "Not found.", "not_found");
    assertApp(req);
    const headers = new Headers();
    clearCookie(headers, req, DEV_COOKIE);
    clearCookie(headers, req, PLAY_COOKIE);
    return json(200, { ok: true }, headers);
  }

  assertApp(req);

  if (path === "/api/session" && req.method === "GET") {
    const found = await options.getParent(req);
    if (!found?.id) return json(200, { parent: null, kid: null });
    const parent = { id: accountId(found.id), email: found.email || "" };
    const token = cookie(req, PLAY_COOKIE);
    const kid = await hub.readPlay(parent.id, token);
    const headers = new Headers();
    if (token && !kid) clearCookie(headers, req, PLAY_COOKIE);
    return json(200, { parent, kid }, headers);
  }

  const parent = await requireParent(req, options);

  if (path === "/api/kids" && req.method === "GET") {
    return json(200, { kids: await hub.listKids(parent.id) });
  }

  if (path === "/api/kids" && req.method === "POST") {
    requireJson(req);
    return json(201, { kid: await hub.createKid(parent.id, await readJson(req)) });
  }

  const kidMatch = path.match(KID_PATH);
  const kidId = kidMatch?.[1]?.toLowerCase();
  if (kidId && req.method === "PATCH") {
    requireJson(req);
    return json(200, { kid: await hub.updateKid(parent.id, kidId, await readJson(req)) });
  }
  if (kidId && req.method === "DELETE") {
    await hub.deleteKid(parent.id, kidId);
    const headers = new Headers();
    const playing = await hub.readPlay(parent.id, cookie(req, PLAY_COOKIE));
    if (playing?.id === kidId) clearCookie(headers, req, PLAY_COOKIE);
    return json(200, { ok: true }, headers);
  }

  if (path === "/api/play" && req.method === "POST") {
    requireJson(req);
    const body = await readJson(req);
    if (!isRecord(body) || typeof body.kidId !== "string") {
      throw new HubError(400, "Choose who's playing.", "no_kid");
    }
    const result = await hub.startPlay(parent.id, body.kidId, body.pin);
    const headers = new Headers();
    writeCookie(headers, req, PLAY_COOKIE, result.token, PLAY_TTL_MS / 1000);
    return json(200, { kid: result.kid }, headers);
  }

  if (path === "/api/play/stop" && req.method === "POST") {
    const headers = new Headers();
    clearCookie(headers, req, PLAY_COOKIE);
    return json(200, { ok: true }, headers);
  }

  const playProgress = /^\/api\/play\/progress\/([a-z0-9-]{1,40})$/.exec(path);
  if (playProgress && (req.method === "GET" || req.method === "PUT")) {
    const kid = await hub.readPlay(parent.id, cookie(req, PLAY_COOKIE));
    if (!kid) throw new HubError(401, "Choose who's playing first.", "no_player");
    const gameId = playProgress[1].toLowerCase();
    if (req.method === "GET") return json(200, await hub.playLoad(parent.id, kid.id, gameId));
    requireJson(req);
    return json(200, await hub.playSave(parent.id, kid.id, gameId, await readJson(req)));
  }

  if (path === "/api/parent/progress" && req.method === "GET") {
    return json(200, await hub.parentReport(parent.id));
  }

  if (path === "/api/launch" && req.method === "POST") {
    requireJson(req);
    const kid = await hub.readPlay(parent.id, cookie(req, PLAY_COOKIE));
    if (!kid) throw new HubError(401, "Choose who's playing first.", "no_player");
    const body = await readJson(req);
    const gameId = isRecord(body) ? body.gameId : undefined;
    return json(200, await hub.launch(parent.id, kid.id, gameId));
  }

  if (path === "/api/account" && req.method === "DELETE") {
    requireJson(req);
    const body = await readJson(req);
    const confirm = isRecord(body) && typeof body.confirm === "string" ? body.confirm.trim() : "";
    const expected = parent.email || "ERASE";
    if (confirm.toLowerCase() !== expected.toLowerCase()) {
      throw new HubError(400, parent.email ? "Type your email to confirm." : "Type ERASE to confirm.", "confirm");
    }
    await hub.deleteAccount(parent.id);
    const headers = new Headers();
    clearCookie(headers, req, PLAY_COOKIE);
    return json(200, { ok: true }, headers);
  }

  throw new HubError(404, "Not found.", "not_found");
}

async function handleGame(req: Request, path: string, hub: Playroom, isDev: boolean): Promise<Response> {
  const headers = new Headers();
  applyGameCors(headers, req, isDev);
  const origin = req.headers.get("origin");

  if (path === "/api/game/exchange" && req.method === "POST") {
    requireJson(req);
    const body = await readJson(req);
    const code = isRecord(body) ? body.code : undefined;
    return json(200, await hub.exchange(code, origin), headers);
  }

  const token = bearer(req);
  if (!token) throw new HubError(401, "Open this game from Playroom again.", "bad_token");

  if (path === "/api/game/session" && req.method === "GET") {
    return json(200, await hub.gameSession(token, origin), headers);
  }
  if (path === "/api/game/progress" && req.method === "GET") {
    return json(200, await hub.gameLoad(token, origin), headers);
  }
  if (path === "/api/game/progress" && req.method === "PUT") {
    requireJson(req);
    return json(200, await hub.gameSave(token, origin, await readJson(req)), headers);
  }

  throw new HubError(404, "Not found.", "not_found");
}

function preflight(req: Request, isDev: boolean): Response {
  const headers = new Headers();
  applyGameCors(headers, req, isDev);
  if (!headers.has("access-control-allow-origin")) {
    return json(403, { error: "This site can't use Playroom.", code: "origin" });
  }
  return new Response(null, { status: 204, headers });
}

function applyGameCors(headers: Headers, req: Request, isDev: boolean): void {
  const origin = req.headers.get("origin");
  if (!origin || !gameForOrigin(origin, isDev)) return;
  headers.set("access-control-allow-origin", origin);
  headers.set("vary", "origin");
  headers.set("access-control-allow-methods", "GET, PUT, POST, OPTIONS");
  headers.set("access-control-allow-headers", "authorization, content-type");
  headers.set("access-control-max-age", "600");
}

async function requireParent(req: Request, options: HandlerOptions): Promise<Parent> {
  const parent = await options.getParent(req);
  if (!parent?.id) throw new HubError(401, "A grown-up needs to sign in.", "auth");
  return { id: accountId(parent.id), email: typeof parent.email === "string" ? parent.email : "" };
}

function assertApp(req: Request): void {
  if (req.headers.get("x-playroom") !== "1") {
    throw new HubError(403, "Open Playroom in the browser to do that.", "csrf");
  }
}

function requireJson(req: Request): void {
  const type = (req.headers.get("content-type") || "").toLowerCase();
  if (!type.includes("application/json")) throw new HubError(415, "Send that as JSON.", "bad_type");
}

async function readJson(req: Request): Promise<unknown> {
  const text = await req.text();
  if (text.length > MAX_BODY_CHARS) throw new HubError(413, "That is too large to save.", "too_large");
  if (!text) return {};
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new HubError(400, "Send that as JSON.", "bad_json");
  }
}

function bearer(req: Request): string | null {
  const header = req.headers.get("authorization") || "";
  const match = /^Bearer\s+(\S+)$/i.exec(header);
  return match ? match[1] : null;
}

function cookie(req: Request, name: string): string | null {
  const header = req.headers.get("cookie");
  if (!header) return null;
  return readCookieValue(header, name);
}

function writeCookie(headers: Headers, req: Request, name: string, value: string, maxAge: number): void {
  headers.append("set-cookie", `${name}=${encodeURIComponent(value)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secureFlag(req)}`);
}

function clearCookie(headers: Headers, req: Request, name: string): void {
  headers.append("set-cookie", `${name}=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0${secureFlag(req)}`);
}

function secureFlag(req: Request): string {
  return new URL(req.url).protocol === "https:" ? "; Secure" : "";
}

function json(status: number, body: unknown, extra?: Headers): Response {
  const headers = extra ?? new Headers();
  headers.set("content-type", "application/json; charset=utf-8");
  headers.set("cache-control", "no-store");
  headers.set("x-content-type-options", "nosniff");
  return new Response(JSON.stringify(body), { status, headers });
}

export { devParentFromCookie };
