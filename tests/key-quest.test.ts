import assert from "node:assert/strict";
import { test } from "node:test";
import { Window } from "happy-dom";
import { findGame } from "../games.config";
import { KEY_ROWS, keyTarget } from "../src/games/key-quest-keyboard";
import {
  accuracyOf,
  accuracyPercent,
  applyRound,
  badgeLabels,
  emptyKeyState,
  grownupFacts,
  isUnlocked,
  lessonsPassed,
  missId,
  needsKeyboard,
  parseKeyState,
  passedRound,
  progressPayload,
  stageToPlay,
  starsForRound,
  steadyBonus,
  takeKey,
  trickyKeys,
  trickyLines,
  wordsPerMinute,
  type KeyQuestState,
} from "../src/games/key-quest-logic";
import { STAGE_NAMES, lessons, stageLines } from "../src/games/key-quest-words";
import { createHandler, type HandlerOptions } from "../shared/http";
import { MemoryStore } from "../shared/store";

const IDS = lessons.map((lesson) => lesson.id);

test("accuracy passes at 90 percent and the shown percent does not round a miss up", () => {
  assert.equal(accuracyOf(9, 1), 0.9);
  assert.equal(accuracyOf(0, 0), 0);
  assert.equal(passedRound(9, 1), true);
  assert.equal(passedRound(8, 1), false);
  assert.equal(passedRound(0, 0), false);
  assert.equal(accuracyPercent(0.9), 90);
  assert.equal(accuracyPercent(0.899), 89);
  assert.equal(accuracyPercent(1), 100);
});

test("words per minute counts five correct characters as one word", () => {
  assert.equal(wordsPerMinute(25, 60_000), 5);
  assert.equal(wordsPerMinute(50, 30_000), 20);
  assert.equal(wordsPerMinute(10, 12_000), 10);
  assert.equal(wordsPerMinute(0, 60_000), 0);
  assert.equal(wordsPerMinute(25, 0), 0);
  assert.equal(wordsPerMinute(Number.NaN, 1000), 0);
});

test("stars follow accuracy, with one extra star for a steady pace", () => {
  assert.equal(starsForRound(1, 12), 4);
  assert.equal(starsForRound(0.9, 12), 3);
  assert.equal(starsForRound(0.9, 4), 2);
  assert.equal(starsForRound(0.9, 100), 2);
  assert.equal(starsForRound(0.7, 20), 1);
  assert.equal(starsForRound(0.4, 20), 0);
  assert.equal(steadyBonus(0.9, 8), true);
  assert.equal(steadyBonus(0.89, 20), false);
  assert.equal(steadyBonus(1, 81), false);
});

test("lessons unlock in order and a skipped lesson stays locked", () => {
  const ids = ["one", "two", "three"];
  let state = emptyKeyState();
  assert.equal(isUnlocked(state, ids, 0), true);
  assert.equal(isUnlocked(state, ids, 1), false);
  state = passLesson(state, "two");
  assert.equal(isUnlocked(state, ids, 1), false);
  assert.equal(isUnlocked(state, ids, 2), false);
  state = passLesson(emptyKeyState(), "one");
  assert.equal(isUnlocked(state, ids, 1), true);
  assert.equal(isUnlocked(state, ids, 2), false);
  state = passLesson(state, "two");
  assert.equal(isUnlocked(state, ids, 2), true);
  assert.equal(isUnlocked(state, ids, 9), false);
});

test("a passed stage advances only that lesson, and a miss does not unlock the next one", () => {
  let state = emptyKeyState();
  const miss = applyRound(state, round("home-fj", 0, 8, 2));
  assert.equal(miss.passed, false);
  assert.equal(miss.state.lessons["home-fj"], undefined);
  assert.equal(isUnlocked(miss.state, IDS, 1), false);

  const first = applyRound(state, round("home-fj", 0, 9, 1));
  assert.equal(first.passed, true);
  assert.deepEqual(first.state.lessons["home-fj"], { stage: 1, passed: false });
  assert.equal(isUnlocked(first.state, IDS, 1), false);
  state = first.state;
  for (let stage = 1; stage < STAGE_NAMES.length; stage += 1) {
    state = applyRound(state, round("home-fj", stage, 10, 0)).state;
  }
  assert.equal(state.lessons["home-fj"]?.passed, true);
  assert.equal(isUnlocked(state, IDS, 1), true);
  assert.equal(isUnlocked(state, IDS, 2), false);
  assert.equal(lessonsPassed(state, IDS), 1);
});

test("replaying a passed lesson keeps it passed, and tricky practice does not unlock anything", () => {
  let state = passLesson(emptyKeyState(), "home-fj");
  const replay = applyRound(state, round("home-fj", 0, 1, 5));
  assert.equal(replay.state.lessons["home-fj"]?.passed, true);
  const practice = applyRound(state, { ...round("tricky", 0, 10, 0), practice: true, misses: { k: 2 } });
  assert.equal(practice.state.lessons["home-fj"]?.passed, true);
  assert.equal(practice.state.lessons.tricky, undefined);
  assert.equal(practice.state.tricky.k, 2);
  assert.equal(isUnlocked(practice.state, IDS, 1), true);
});

test("tricky keys count the key that was asked for, and Shift when only the modifier was missed", () => {
  assert.equal(missId("k", "j"), "k");
  assert.equal(missId("F", "f"), "shift");
  assert.equal(missId("!", "1"), "shift");
  assert.equal(missId("!", "x"), "!");
  assert.equal(missId(" ", "x"), "space");
  assert.equal(missId("?", "/"), "shift");
  assert.deepEqual(trickyKeys({ k: 2, ";": 2, a: 5 }, 3), ["a", ";", "k"]);
  const lines = trickyLines(["k", ";"], ["ask", "dad", "salad"]);
  assert.equal(lines.some((line) => line.includes("k")), true);
  assert.equal(lines.includes("ask"), true);
  assert.equal(trickyLines(["shift"], []).some((line) => /[A-Z]/.test(line)), true);
});

test("a wrong key does not count as progress, and modifier keys are ignored", () => {
  assert.equal(takeKey("f", "f"), "correct");
  assert.equal(takeKey("f", "j"), "wrong");
  assert.equal(takeKey(" ", " "), "correct");
  assert.equal(takeKey("A", "A"), "correct");
  assert.equal(takeKey("A", "a"), "wrong");
  assert.equal(takeKey("f", "Shift"), "ignore");
  assert.equal(takeKey("f", "Backspace"), "ignore");
  assert.equal(takeKey("f", "f", { repeat: true }), "ignore");
  assert.equal(takeKey("f", "f", { ctrl: true }), "ignore");
});

test("best speed needs a passed round with enough correct characters", () => {
  const solid = applyRound(emptyKeyState(), round("home-fj", 0, 25, 0, 60_000));
  assert.equal(solid.wpm, 5);
  assert.equal(solid.state.bestWpm, 5);
  const short = applyRound(emptyKeyState(), round("home-fj", 0, 7, 0, 1_000));
  assert.equal(short.passed, true);
  assert.equal(short.state.bestWpm, 0);
  const sloppy = applyRound(emptyKeyState(), round("home-fj", 0, 25, 10, 30_000));
  assert.equal(sloppy.passed, false);
  assert.equal(sloppy.state.bestWpm, 0);
  const again = applyRound(solid.state, round("home-fj", 1, 50, 0, 30_000));
  assert.equal(again.state.bestWpm, 20);
});

test("badges mark home row, speed, a perfect round, and the end of the quest", () => {
  let state = emptyKeyState();
  assert.deepEqual(badgeLabels(state, IDS), []);
  for (const id of ["home-fj", "home-dk", "home-sl", "home-a"]) state = passLesson(state, id);
  assert.equal(badgeLabels(state, IDS).includes("Home Row Hero"), true);
  assert.equal(badgeLabels(state, IDS).includes("Quest Complete"), false);
  state = { ...state, bestWpm: 10, perfect: 1 };
  assert.deepEqual(
    badgeLabels(state, IDS).filter((label) => label === "10 WPM" || label === "20 WPM" || label === "Perfect round"),
    ["10 WPM", "Perfect round"],
  );
  state = { ...state, bestWpm: 20 };
  assert.equal(badgeLabels(state, IDS).includes("20 WPM"), true);
  for (const id of IDS) state = passLesson(state, id);
  const labels = badgeLabels(state, IDS);
  assert.equal(labels.includes("Shift Star"), true);
  assert.equal(labels.includes("Mark Maker"), true);
  assert.equal(labels.includes("Quest Complete"), true);
});

test("saved state keeps totals and drops anything that is not an aggregate", () => {
  const raw = {
    v: 1,
    stars: 4,
    bestWpm: 12.8,
    correct: 40,
    wrong: 2,
    perfect: 1,
    lessons: { "home-fj": { stage: 4, passed: true }, "nope!": { stage: 4, passed: true } },
    tricky: { k: 3, "not-a-key": 9, a: 0 },
    strokes: ["f", "j", "secret"],
  };
  const state = parseKeyState(raw);
  assert.equal(state.stars, 4);
  assert.equal(state.bestWpm, 12);
  assert.equal(state.lessons["home-fj"]?.passed, true);
  assert.equal(state.lessons["nope!"], undefined);
  assert.deepEqual(state.tricky, { k: 3 });
  assert.equal("strokes" in state, false);
  assert.deepEqual(parseKeyState({ v: 2, stars: 9 }), emptyKeyState());
  const facts = grownupFacts(state, lessons);
  assert.equal(facts[0], "Current lesson: Home pair");
  assert.equal(facts[1], "Best speed: 12 WPM");
  assert.match(facts[2], /^Accuracy: 95%$/);
  assert.equal(facts[3], "Tricky keys: K");
  const payload = progressPayload(state, IDS);
  assert.equal(payload.level, 1);
  assert.equal(payload.score, 4);
  assert.equal(payload.state.correct, 40);
  assert.equal(JSON.stringify(payload).includes("strokes"), false);
});

test("a passed lesson opens on sentences, and a fresh lesson opens on single keys", () => {
  assert.equal(stageToPlay(undefined, 4), 0);
  assert.equal(stageToPlay({ stage: 2, passed: false }, 4), 2);
  assert.equal(stageToPlay({ stage: 4, passed: true }, 4), 3);
});

test("every prompt stays inside the keys that lesson has unlocked", () => {
  const caps = KEY_ROWS.flat().map((key) => key.id);
  lessons.forEach((lesson, index) => {
    const allowed = allowedSoFar(index);
    for (const stage of STAGE_NAMES) {
      const lines = stageLines(lesson, stage);
      assert.equal(lines.length >= 3, true, `${lesson.id} ${stage}`);
      for (const line of lines) {
        assert.equal(line.length > 0, true, `${lesson.id} ${stage}`);
        for (const ch of line) {
          assert.equal(allowed.has(ch), true, `${lesson.id} ${stage} has ${JSON.stringify(ch)} in ${JSON.stringify(line)}`);
          const target = keyTarget(ch);
          assert.ok(target, ch);
          assert.equal(caps.includes(target.capId), true, target.capId);
        }
      }
    }
    for (const word of [...lesson.words, ...lesson.extra]) {
      assert.equal(word.includes(" "), false, word);
      for (const ch of word) assert.equal(allowed.has(ch), true, `${lesson.id} extra ${word}`);
    }
    for (const sentence of lesson.sentences) assert.equal(sentence.includes(" "), true, sentence);
    for (const key of lesson.fresh) {
      if (key === "shift") {
        const drilled = lesson.keys.join(" ");
        assert.match(drilled, /[A-Z]/);
        continue;
      }
      const drilled = `${lesson.keys.join(" ")} ${lesson.groups.join(" ")}`;
      assert.equal(drilled.includes(key), true, `${lesson.id} drills ${key}`);
    }
  });
});

test("touch-only devices are asked for a keyboard, and a fine pointer is not", () => {
  assert.equal(needsKeyboard({ coarse: true, fine: false, hover: false }), true);
  assert.equal(needsKeyboard({ coarse: true, fine: true, hover: false }), false);
  assert.equal(needsKeyboard({ coarse: false, fine: true, hover: true }), false);
});

test("key quest is an in-Playroom game", () => {
  const game = findGame("key-quest");
  assert.equal(game?.status, "ready");
  assert.equal(game?.placement, "here");
  assert.equal(game?.path, "/play/key-quest");
  assert.equal(game?.url, "");
  assert.equal(game?.origin, "");
  assert.equal(game?.note, "Needs a keyboard");
  assert.equal(game?.id, "key-quest");
  assert.equal(game?.title, "Key Quest");
  assert.equal(game?.tagline, "Typing practice");
  assert.equal(game?.emoji, "⌨️");
  assert.equal(game?.hue, 28);
  assert.equal(game?.audience, "Keyboard skills");
});

test("a round saves level, stars, badges, and aggregate state for the kid who is playing", async () => {
  const { handler } = setup();
  const player = await playAs(handler, "family-a", "Pip");
  let state = emptyKeyState();
  for (let stage = 0; stage < STAGE_NAMES.length; stage += 1) {
    state = applyRound(state, round("home-fj", stage, 20, 0, 60_000)).state;
  }
  const payload = progressPayload(state, IDS);
  const saved = await call(handler, "/api/play/progress/key-quest", {
    method: "PUT",
    user: "family-a",
    cookie: player.cookie,
    body: payload,
  });
  assert.equal(saved.status, 200);
  const report = await call(handler, "/api/parent/progress", { user: "family-a" });
  const kids = report.json?.kids as { nickname: string; games: { id: string; progress: { level: number; score: number; state: KeyQuestState } | null }[] }[];
  const progress = kids.find((kid) => kid.nickname === "Pip")?.games.find((game) => game.id === "key-quest")?.progress;
  assert.equal(progress?.level, 1);
  assert.equal(progress?.score, payload.score);
  assert.equal(progress?.state.bestWpm, state.bestWpm);
  assert.equal(progress?.state.lessons["home-fj"]?.passed, true);
  assert.equal(JSON.stringify(progress).includes("strokes"), false);
});

test("typing advances only on the right key, and a touch screen sees the keyboard message", async () => {
  const win = new Window({ url: "http://localhost/play/key-quest" });
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    Node: globalThis.Node,
    HTMLElement: globalThis.HTMLElement,
    fetch: globalThis.fetch,
    KeyboardEvent: globalThis.KeyboardEvent,
  };
  Object.defineProperty(win, "matchMedia", {
    configurable: true,
    value: (query: string) => ({
      matches: query.includes("coarse"),
      media: query,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent() {
        return false;
      },
      onchange: null,
    }),
  });
  globalThis.window = win as unknown as Window & typeof globalThis.window;
  globalThis.document = win.document as unknown as Document;
  globalThis.Node = win.Node as unknown as typeof Node;
  globalThis.HTMLElement = win.HTMLElement as unknown as typeof HTMLElement;
  globalThis.KeyboardEvent = win.KeyboardEvent as unknown as typeof KeyboardEvent;
  globalThis.fetch = (async () => new Response(JSON.stringify({ progress: null }), {
    status: 200,
    headers: { "content-type": "application/json" },
  })) as typeof fetch;

  try {
    const { keyQuestPage } = await import("../src/games/key-quest");
    const page = keyQuestPage({ nickname: "Pip", onExit: () => undefined });
    (win.document.body as unknown as { append: (node: Node) => void }).append(page);
    await waitFor(() => page.textContent?.includes("This game needs a keyboard.") === true);
    assert.match(page.textContent ?? "", /This game needs a keyboard/);
    click(page, "I have a keyboard");
    await waitFor(() => page.textContent?.includes("Home bumps") === true);
    assert.match(page.textContent ?? "", /Hi, Pip/);
    click(page, "Continue Home bumps");
    await waitFor(() => page.querySelector(".prompt-line") != null);
    assert.ok(page.querySelector('[data-cap="f"].next'));
    assert.match(page.textContent ?? "", /left index finger/);
    assert.match(page.textContent ?? "", /Rest your fingers on the home row/);
    press(win, "f");
    assert.equal(page.querySelector(".prompt-ch.done")?.textContent, "f");
    assert.ok(page.querySelector(".prompt-ch.now.space"));
    press(win, "x");
    assert.equal(page.querySelectorAll(".prompt-ch.done").length, 1);
    assert.ok(page.querySelector('[data-cap="space"].next'));
    assert.ok(page.querySelector('[data-cap="space"].oops'));
    press(win, " ");
    assert.equal(page.querySelectorAll(".prompt-ch.done").length, 2);
  } finally {
    await win.happyDOM.close();
    globalThis.window = previous.window;
    globalThis.document = previous.document;
    globalThis.Node = previous.Node;
    globalThis.HTMLElement = previous.HTMLElement;
    globalThis.fetch = previous.fetch;
    globalThis.KeyboardEvent = previous.KeyboardEvent;
  }
});

function round(lessonId: string, stageIndex: number, correct: number, wrong: number, elapsedMs = 60_000) {
  return { lessonId, stageIndex, stageCount: STAGE_NAMES.length, correct, wrong, elapsedMs, misses: {} };
}

function passLesson(state: KeyQuestState, lessonId: string): KeyQuestState {
  return {
    ...state,
    lessons: { ...state.lessons, [lessonId]: { stage: STAGE_NAMES.length, passed: true } },
  };
}

function allowedSoFar(index: number): Set<string> {
  const chars = new Set<string>([" "]);
  const shiftAt = lessons.findIndex((lesson) => lesson.fresh.includes("shift"));
  for (let i = 0; i <= index; i += 1) {
    for (const key of lessons[i].fresh) {
      if (key !== "shift") chars.add(key);
    }
  }
  if (shiftAt >= 0 && index >= shiftAt) {
    for (const ch of [...chars]) {
      if (/^[a-z]$/.test(ch)) chars.add(ch.toUpperCase());
    }
  }
  return chars;
}

const SECRET = "test-secret-0123456789";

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
  return { handler: createHandler(options) };
}

async function call(handler: (req: Request) => Promise<Response>, path: string, opts: {
  method?: string;
  body?: unknown;
  user?: string;
  cookie?: string;
} = {}) {
  const headers = new Headers();
  headers.set("x-playroom", "1");
  if (opts.user) headers.set("x-test-user", opts.user);
  if (opts.cookie) headers.set("cookie", opts.cookie);
  if (opts.body !== undefined) headers.set("content-type", "application/json");
  const res = await handler(new Request(`https://hub.example${path}`, {
    method: opts.method ?? "GET",
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  }));
  const text = await res.text();
  return { status: res.status, json: text ? JSON.parse(text) as Record<string, unknown> : null, setCookie: res.headers.getSetCookie() };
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
  const kid = created.json?.kid as { id: string };
  const played = await call(handler, "/api/play", { method: "POST", user, body: { kidId: kid.id } });
  assert.equal(played.status, 200);
  return { cookie: cookieHeader(played.setCookie) };
}

function click(root: ParentNode, label: string): void {
  const button = [...root.querySelectorAll("button")].find((node) => node.textContent === label);
  if (!button) throw new Error(`No button labeled ${label}`);
  (button as HTMLButtonElement).click();
}

function press(win: Window, key: string): void {
  const event = new win.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
  win.dispatchEvent(event);
}

async function waitFor(ready: () => boolean): Promise<void> {
  for (let i = 0; i < 40; i += 1) {
    if (ready()) return;
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  throw new Error("Timed out waiting for Key Quest");
}
