import assert from "node:assert/strict";
import { test } from "node:test";
import { createHandler, type HandlerOptions } from "../shared/http";
import { devParentFromCookie } from "../shared/tokens";
import { MemoryStore } from "../shared/store";

const SECRET = "test-secret-0123456789";
const CASE = "https://case-cracker.netlify.app";
const LEAF = "https://crunchleaf.netlify.app";

type CallOptions = {
  method?: string;
  body?: unknown;
  user?: string;
  cookie?: string;
  origin?: string;
  bearer?: string;
  appHeader?: boolean;
  contentType?: string | null;
};

function setup(isDev = false) {
  const store = new MemoryStore();
  let now = Date.parse("2026-06-01T15:00:00.000Z");
  const options: HandlerOptions = {
    store,
    secret: SECRET,
    isDev,
    now: () => now,
    getParent: async (req) => {
      if (isDev) {
        const dev = devParentFromCookie(req.headers.get("cookie"), SECRET, now);
        if (dev) return dev;
      }
      const id = req.headers.get("x-test-user");
      if (!id) return null;
      return { id, email: `${id}@example.com` };
    },
  };
  return {
    store,
    handler: createHandler(options),
    setNow(value: number) {
      now = value;
    },
  };
}

async function call(handler: (req: Request) => Promise<Response>, path: string, opts: CallOptions = {}) {
  const headers = new Headers();
  if (opts.appHeader !== false && !path.startsWith("/api/game")) headers.set("x-playroom", "1");
  if (opts.user) headers.set("x-test-user", opts.user);
  if (opts.cookie) headers.set("cookie", opts.cookie);
  if (opts.origin) headers.set("origin", opts.origin);
  if (opts.bearer) headers.set("authorization", `Bearer ${opts.bearer}`);
  if (opts.body !== undefined && opts.contentType !== null) {
    headers.set("content-type", opts.contentType ?? "application/json");
  }
  const res = await handler(
    new Request(`https://hub.example${path}`, {
      method: opts.method ?? "GET",
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    }),
  );
  const text = await res.text();
  let json: Record<string, unknown> | null = null;
  if (text) json = JSON.parse(text) as Record<string, unknown>;
  return { status: res.status, json, setCookie: res.headers.getSetCookie(), cors: res.headers.get("access-control-allow-origin") };
}

function cookieHeader(setCookie: string[]): string {
  return setCookie.map((line) => line.split(";")[0]).join("; ");
}

async function addKid(
  handler: (req: Request) => Promise<Response>,
  user: string,
  nickname: string,
  pin?: string,
) {
  const res = await call(handler, "/api/kids", {
    method: "POST",
    user,
    body: { nickname, avatar: "fox", ageOrGrade: "9", ...(pin ? { pin } : {}) },
  });
  assert.equal(res.status, 201);
  return res.json?.kid as { id: string; nickname: string; hasPin: boolean };
}

test("families cannot see or edit each other's players or progress", async () => {
  const { store, handler } = setup();
  const sam = await addKid(handler, "family-a", "Sam", "2468");
  const ada = await addKid(handler, "family-b", "Ada");

  const listB = await call(handler, "/api/kids", { user: "family-b" });
  assert.equal(listB.status, 200);
  const kidsB = listB.json?.kids as { nickname: string }[];
  assert.deepEqual(kidsB.map((kid) => kid.nickname), ["Ada"]);

  const stolen = await call(handler, `/api/kids/${sam.id}`, {
    method: "PATCH",
    user: "family-b",
    body: { nickname: "Stolen", avatar: "owl", ageOrGrade: "" },
  });
  assert.equal(stolen.status, 404);

  const weird = await call(handler, "/api/kids", {
    method: "POST",
    user: "family-a/../../family-b",
    body: { nickname: "Nope", avatar: "owl" },
  });
  assert.equal(weird.status, 201);
  const familyBKeys = store.keys().filter((key) => key.startsWith("family-b/"));
  assert.ok(familyBKeys.length > 0);
  assert.ok(familyBKeys.every((key) => key.includes(ada.id)));
  assert.ok(store.keys().some((key) => key.startsWith("u_")));

  const played = await call(handler, "/api/play", { method: "POST", user: "family-a", body: { kidId: sam.id, pin: "2468" } });
  assert.equal(played.status, 200);
  assert.equal(JSON.stringify(played.json).includes("2468"), false);
  assert.equal(JSON.stringify(played.json).includes("scrypt"), false);
  const playCookie = cookieHeader(played.setCookie);

  const asOther = await call(handler, "/api/launch", {
    method: "POST",
    user: "family-b",
    cookie: playCookie,
    body: { gameId: "case-cracker", kidId: sam.id },
  });
  assert.equal(asOther.status, 401);

  const launch = await call(handler, "/api/launch", {
    method: "POST",
    user: "family-a",
    cookie: playCookie,
    body: { gameId: "case-cracker", kidId: ada.id },
  });
  assert.equal(launch.status, 200);
  const launchUrl = new URL(String(launch.json?.url));
  assert.equal(launchUrl.origin, CASE);
  const code = launchUrl.searchParams.get("hub_code");
  assert.ok(code);

  const wrongOrigin = await call(handler, "/api/game/exchange", {
    method: "POST",
    origin: LEAF,
    body: { code },
  });
  assert.equal(wrongOrigin.status, 403);
  assert.equal(wrongOrigin.cors, LEAF);

  const evil = await call(handler, "/api/game/exchange", {
    method: "POST",
    origin: "https://evil.example",
    body: { code },
  });
  assert.equal(evil.status, 403);
  assert.equal(evil.cors, null);

  const exchanged = await call(handler, "/api/game/exchange", {
    method: "POST",
    origin: CASE,
    body: { code },
  });
  assert.equal(exchanged.status, 200);
  assert.equal(exchanged.cors, CASE);
  const session = exchanged.json as { token: string; kid: { nickname: string }; game: { id: string } };
  assert.equal(session.kid.nickname, "Sam");
  assert.equal(session.game.id, "case-cracker");
  assert.equal(JSON.stringify(session).includes("family-a"), false);

  const again = await call(handler, "/api/game/exchange", {
    method: "POST",
    origin: CASE,
    body: { code },
  });
  assert.equal(again.status, 401);

  const saved = await call(handler, "/api/game/progress", {
    method: "PUT",
    origin: CASE,
    bearer: session.token,
    body: { score: 40, level: 2, badges: ["detective"], state: { clue: 1 } },
  });
  assert.equal(saved.status, 200);

  const merged = await call(handler, "/api/game/progress", {
    method: "PUT",
    origin: CASE,
    bearer: session.token,
    body: { badges: ["detective", "sharp"] },
  });
  const mergedProgress = (merged.json?.progress ?? {}) as { score: number; badges: string[] };
  assert.equal(mergedProgress.score, 40);
  assert.deepEqual(mergedProgress.badges, ["detective", "sharp"]);

  const otherGame = await call(handler, "/api/game/progress", {
    method: "GET",
    origin: LEAF,
    bearer: session.token,
  });
  assert.equal(otherGame.status, 403);

  const reportA = await call(handler, "/api/parent/progress", { user: "family-a" });
  const reportB = await call(handler, "/api/parent/progress", { user: "family-b" });
  assert.match(JSON.stringify(reportA.json), /Sam/);
  assert.match(JSON.stringify(reportA.json), /"score":40/);
  assert.doesNotMatch(JSON.stringify(reportB.json), /Sam/);
  assert.doesNotMatch(JSON.stringify(reportB.json), /"score":40/);
  assert.match(JSON.stringify(reportB.json), /Ada/);

  const progressKeys = store.keys().filter((key) => key.includes("/progress/"));
  assert.deepEqual(progressKeys, [`family-a/progress/${sam.id}/case-cracker`]);

  await call(handler, "/api/account", { method: "DELETE", user: "family-a", body: { confirm: "nope@example.com" } });
  const erased = await call(handler, "/api/account", {
    method: "DELETE",
    user: "family-a",
    body: { confirm: "FAMILY-A@example.com" },
  });
  assert.equal(erased.status, 200);
  assert.equal(store.keys().some((key) => key.startsWith("family-a/")), false);
  assert.equal(store.keys().some((key) => key.startsWith("family-b/")), true);
});

test("a PIN locks after repeated misses and the hash never comes back", async () => {
  const { handler, setNow } = setup();
  const sam = await addKid(handler, "family-a", "Sam", "2468");
  for (let i = 0; i < 5; i += 1) {
    const miss = await call(handler, "/api/play", { method: "POST", user: "family-a", body: { kidId: sam.id, pin: "0000" } });
    assert.equal(miss.status, i < 4 ? 401 : 429);
  }
  const locked = await call(handler, "/api/play", { method: "POST", user: "family-a", body: { kidId: sam.id, pin: "2468" } });
  assert.equal(locked.status, 429);
  setNow(Date.parse("2026-06-01T15:06:00.000Z"));
  const ok = await call(handler, "/api/play", { method: "POST", user: "family-a", body: { kidId: sam.id, pin: "2468" } });
  assert.equal(ok.status, 200);
  assert.equal(JSON.stringify(ok.json).includes("2468"), false);
});

test("launch links expire, game tokens expire, and coming-soon games do not launch", async () => {
  const { handler, setNow } = setup();
  const sam = await addKid(handler, "family-a", "Sam");
  const played = await call(handler, "/api/play", { method: "POST", user: "family-a", body: { kidId: sam.id } });
  const cookie = cookieHeader(played.setCookie);
  const soon = await call(handler, "/api/launch", {
    method: "POST",
    user: "family-a",
    cookie,
    body: { gameId: "story-sounds" },
  });
  assert.equal(soon.status, 404);

  const launch = await call(handler, "/api/launch", {
    method: "POST",
    user: "family-a",
    cookie,
    body: { gameId: "crunchleaf" },
  });
  const code = new URL(String(launch.json?.url)).searchParams.get("hub_code");
  setNow(Date.parse("2026-06-01T15:03:00.000Z"));
  const expired = await call(handler, "/api/game/exchange", { method: "POST", origin: LEAF, body: { code } });
  assert.equal(expired.status, 401);

  setNow(Date.parse("2026-06-01T15:00:00.000Z"));
  const fresh = await call(handler, "/api/launch", {
    method: "POST",
    user: "family-a",
    cookie,
    body: { gameId: "crunchleaf" },
  });
  const freshCode = new URL(String(fresh.json?.url)).searchParams.get("hub_code");
  const exchanged = await call(handler, "/api/game/exchange", { method: "POST", origin: LEAF, body: { code: freshCode } });
  const token = String(exchanged.json?.token);
  setNow(Date.parse("2026-06-01T23:01:00.000Z"));
  const stale = await call(handler, "/api/game/session", { origin: LEAF, bearer: token });
  assert.equal(stale.status, 401);
});

test("progress rejects extra fields and oversized state", async () => {
  const { handler } = setup();
  const sam = await addKid(handler, "family-a", "Sam");
  const played = await call(handler, "/api/play", { method: "POST", user: "family-a", body: { kidId: sam.id } });
  const cookie = cookieHeader(played.setCookie);
  const launch = await call(handler, "/api/launch", {
    method: "POST",
    user: "family-a",
    cookie,
    body: { gameId: "case-cracker" },
  });
  const code = new URL(String(launch.json?.url)).searchParams.get("hub_code");
  const exchanged = await call(handler, "/api/game/exchange", { method: "POST", origin: CASE, body: { code } });
  const token = String(exchanged.json?.token);
  const extra = await call(handler, "/api/game/progress", {
    method: "PUT",
    origin: CASE,
    bearer: token,
    body: { score: 1, email: "kid@example.com" },
  });
  assert.equal(extra.status, 400);
  const huge = await call(handler, "/api/game/progress", {
    method: "PUT",
    origin: CASE,
    bearer: token,
    body: { state: { blob: "x".repeat(25_000) } },
  });
  assert.equal(huge.status, 413);
});

test("anonymous and cross-site parent calls are refused, and dev sign-in is dev-only", async () => {
  const live = setup(false);
  const missing = await call(live.handler, "/api/kids");
  assert.equal(missing.status, 401);
  const csrf = await call(live.handler, "/api/kids", { user: "family-a", appHeader: false });
  assert.equal(csrf.status, 403);
  const devOnLive = await call(live.handler, "/api/dev/login", { method: "POST", body: { email: "ada@example.com" } });
  assert.equal(devOnLive.status, 404);
  const signedOut = await call(live.handler, "/api/session");
  assert.deepEqual(signedOut.json, { parent: null, kid: null });

  const local = setup(true);
  const status = await call(local.handler, "/api/dev/status", { appHeader: false });
  assert.deepEqual(status.json, { dev: true });
  const login = await call(local.handler, "/api/dev/login", { method: "POST", body: { email: "Ada@Example.com" } });
  assert.equal(login.status, 200);
  const cookie = cookieHeader(login.setCookie);
  const session = await call(local.handler, "/api/session", { cookie });
  const parent = session.json?.parent as { email: string };
  assert.equal(parent.email, "ada@example.com");
  const kid = await call(local.handler, "/api/kids", {
    method: "POST",
    cookie,
    body: { nickname: "Local", avatar: "star" },
  });
  assert.equal(kid.status, 201);
  const other = await call(local.handler, "/api/kids", { user: "family-b" });
  assert.deepEqual(other.json?.kids, []);
});

test("preflight is limited to registered game origins", async () => {
  const { handler } = setup();
  const ok = await call(handler, "/api/game/progress", { method: "OPTIONS", origin: CASE });
  assert.equal(ok.status, 204);
  assert.equal(ok.cors, CASE);
  const no = await call(handler, "/api/game/progress", { method: "OPTIONS", origin: "https://evil.example" });
  assert.equal(no.status, 403);
  assert.equal(no.cors, null);
});

test("removing a player removes their progress and not a sibling's", async () => {
  const { store, handler } = setup();
  const sam = await addKid(handler, "family-a", "Sam");
  const max = await addKid(handler, "family-a", "Max");
  for (const kid of [sam, max]) {
    const played = await call(handler, "/api/play", { method: "POST", user: "family-a", body: { kidId: kid.id } });
    const cookie = cookieHeader(played.setCookie);
    const launch = await call(handler, "/api/launch", {
      method: "POST",
      user: "family-a",
      cookie,
      body: { gameId: "case-cracker" },
    });
    const code = new URL(String(launch.json?.url)).searchParams.get("hub_code");
    const exchanged = await call(handler, "/api/game/exchange", { method: "POST", origin: CASE, body: { code } });
    await call(handler, "/api/game/progress", {
      method: "PUT",
      origin: CASE,
      bearer: String(exchanged.json?.token),
      body: { score: kid.id === sam.id ? 1 : 2 },
    });
  }
  const removed = await call(handler, `/api/kids/${sam.id}`, { method: "DELETE", user: "family-a" });
  assert.equal(removed.status, 200);
  assert.equal(store.keys().some((key) => key.includes(sam.id)), false);
  assert.equal(store.keys().some((key) => key.includes(max.id)), true);
  const report = await call(handler, "/api/parent/progress", { user: "family-a" });
  assert.doesNotMatch(JSON.stringify(report.json), /Sam/);
  assert.match(JSON.stringify(report.json), /Max/);
});
