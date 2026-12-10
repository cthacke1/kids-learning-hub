import assert from "node:assert/strict";
import { test } from "node:test";
import { storyTrickyText } from "../src/games/story-logic";
import { createHandler, type HandlerOptions } from "../shared/http";
import { MemoryStore } from "../shared/store";

const SECRET = "test-secret-0123456789";

type CallOptions = {
  method?: string;
  body?: unknown;
  user?: string;
  cookie?: string;
  appHeader?: boolean;
};

function setup() {
  const store = new MemoryStore();
  const options: HandlerOptions = {
    store,
    secret: SECRET,
    isDev: false,
    now: () => Date.parse("2026-06-01T15:00:00.000Z"),
    getParent: async (req) => {
      const id = req.headers.get("x-test-user");
      if (!id) return null;
      return { id, email: `${id}@example.com` };
    },
  };
  return { store, handler: createHandler(options) };
}

async function call(handler: (req: Request) => Promise<Response>, path: string, opts: CallOptions = {}) {
  const headers = new Headers();
  if (opts.appHeader !== false) headers.set("x-playroom", "1");
  if (opts.user) headers.set("x-test-user", opts.user);
  if (opts.cookie) headers.set("cookie", opts.cookie);
  if (opts.body !== undefined) headers.set("content-type", "application/json");
  const res = await handler(
    new Request(`https://hub.example${path}`, {
      method: opts.method ?? "GET",
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    }),
  );
  const text = await res.text();
  const json = text ? (JSON.parse(text) as Record<string, unknown>) : null;
  return { status: res.status, json, setCookie: res.headers.getSetCookie() };
}

function cookieHeader(setCookie: string[]): string {
  return setCookie.map((line) => line.split(";")[0]).join("; ");
}

async function playAs(handler: (req: Request) => Promise<Response>, user: string, nickname: string) {
  const created = await call(handler, "/api/kids", {
    method: "POST",
    user,
    body: { nickname, avatar: "fox", ageOrGrade: "3" },
  });
  assert.equal(created.status, 201);
  const kid = created.json?.kid as { id: string; nickname: string };
  const played = await call(handler, "/api/play", { method: "POST", user, body: { kidId: kid.id } });
  assert.equal(played.status, 200);
  return { kid, cookie: cookieHeader(played.setCookie) };
}

test("in-Playroom games save progress for the kid who is playing", async () => {
  const { store, handler } = setup();
  const ada = await playAs(handler, "family-a", "Ada");
  const sam = await playAs(handler, "family-a", "Sam");
  const other = await playAs(handler, "family-b", "Max");

  const missing = await call(handler, "/api/play/progress/proof-picker", { user: "family-a" });
  assert.equal(missing.status, 401);

  const remote = await call(handler, "/api/play/progress/case-cracker", {
    method: "PUT",
    user: "family-a",
    cookie: ada.cookie,
    body: { score: 4 },
  });
  assert.equal(remote.status, 404);

  // No game is "coming soon" any more, so check an unknown game id instead.
  const unknown = await call(handler, "/api/play/progress/not-a-game", { user: "family-a", cookie: ada.cookie });
  assert.equal(unknown.status, 404);

  const launch = await call(handler, "/api/launch", {
    method: "POST",
    user: "family-a",
    cookie: ada.cookie,
    body: { gameId: "proof-picker" },
  });
  assert.equal(launch.status, 404);

  const empty = await call(handler, "/api/play/progress/proof-picker", { user: "family-a", cookie: ada.cookie });
  assert.equal(empty.status, 200);
  assert.equal(empty.json?.progress, null);

  const state = {
    v: 1,
    items: { "porch-glimmer": { tries: 1, first: false, review: true } },
    skills: { "context-clue": { n: 1, first: 0 } },
    stars: 1,
    sessions: 1,
    perfect: 0,
  };
  const saved = await call(handler, "/api/play/progress/proof-picker", {
    method: "PUT",
    user: "family-a",
    cookie: ada.cookie,
    body: { level: 0, score: 1, badges: ["First clue"], state },
  });
  assert.equal(saved.status, 200);
  const progress = saved.json?.progress as { score: number; badges: string[]; state: { items: Record<string, { review: boolean }> } };
  assert.equal(progress.score, 1);
  assert.deepEqual(progress.badges, ["First clue"]);
  assert.equal(progress.state.items["porch-glimmer"].review, true);

  const sibling = await call(handler, "/api/play/progress/proof-picker", { user: "family-a", cookie: sam.cookie });
  assert.equal(sibling.json?.progress, null);
  const outsider = await call(handler, "/api/play/progress/proof-picker", { user: "family-b", cookie: other.cookie });
  assert.equal(outsider.json?.progress, null);

  const extra = await call(handler, "/api/play/progress/twin-texts", {
    method: "PUT",
    user: "family-a",
    cookie: ada.cookie,
    body: { score: 1, email: "kid@example.com" },
  });
  assert.equal(extra.status, 400);

  const report = await call(handler, "/api/parent/progress", { user: "family-a" });
  const kids = report.json?.kids as { nickname: string; games: { id: string; progress: { score: number } | null }[] }[];
  const adaReport = kids.find((kid) => kid.nickname === "Ada");
  const samReport = kids.find((kid) => kid.nickname === "Sam");
  assert.equal(adaReport?.games.find((game) => game.id === "proof-picker")?.progress?.score, 1);
  assert.equal(samReport?.games.find((game) => game.id === "proof-picker")?.progress, null);
  assert.equal(store.keys().some((key) => key.includes(`${ada.kid.id}/proof-picker`)), true);
  assert.equal(store.keys().some((key) => key.includes("case-cracker") && key.includes(ada.kid.id)), false);
});

test("story sounds saves the level and tricky sounds for the kid who is playing", async () => {
  const { handler } = setup();
  const ada = await playAs(handler, "family-a", "Ada");
  const sam = await playAs(handler, "family-a", "Sam");
  const other = await playAs(handler, "family-b", "Max");

  const launch = await call(handler, "/api/launch", {
    method: "POST",
    user: "family-a",
    cookie: ada.cookie,
    body: { gameId: "story-sounds" },
  });
  assert.equal(launch.status, 404);

  const state = {
    v: 1,
    stars: 7,
    skills: { "letter-sounds": { correct: 7, asked: 8 } },
    misses: { b: 1, said: 2 },
    tricky: ["said", "b"],
    rounds: [{ level: "letter-sounds", correct: 7, asked: 8 }],
    mastered: [],
  };
  const saved = await call(handler, "/api/play/progress/story-sounds", {
    method: "PUT",
    user: "family-a",
    cookie: ada.cookie,
    body: { level: "1 · Letter sounds", score: 7, badges: [], state },
  });
  assert.equal(saved.status, 200);
  const progress = saved.json?.progress as { level: string; score: number; state: { misses: { said: number } } };
  assert.equal(progress.level, "1 · Letter sounds");
  assert.equal(progress.score, 7);
  assert.equal(progress.state.misses.said, 2);

  const sibling = await call(handler, "/api/play/progress/story-sounds", { user: "family-a", cookie: sam.cookie });
  assert.equal(sibling.json?.progress, null);
  const outsider = await call(handler, "/api/play/progress/story-sounds", { user: "family-b", cookie: other.cookie });
  assert.equal(outsider.json?.progress, null);

  const report = await call(handler, "/api/parent/progress", { user: "family-a" });
  const kids = report.json?.kids as { nickname: string; games: { id: string; progress: { level?: string; state?: unknown } | null }[] }[];
  const adaStory = kids.find((kid) => kid.nickname === "Ada")?.games.find((game) => game.id === "story-sounds");
  assert.equal(adaStory?.progress?.level, "1 · Letter sounds");
  assert.equal(storyTrickyText(adaStory?.progress?.state), "Tricky: said, b");
  const samStory = kids.find((kid) => kid.nickname === "Sam")?.games.find((game) => game.id === "story-sounds");
  assert.equal(samStory?.progress, null);

  const hidden = await call(handler, "/api/parent/progress", { user: "family-b" });
  assert.equal(JSON.stringify(hidden.json).includes("said"), false);
});
