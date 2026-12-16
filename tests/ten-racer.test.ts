import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Window } from "happy-dom";
import { findGame } from "../games.config";
import { HORN_IDS, carMarkup, playHorn } from "../src/games/ten-racer-car";
import { drawRaceFrame } from "../src/games/ten-racer-scene";
import {
  FIRST_TRY_COINS,
  GARAGE,
  PERF_COST,
  PERF_MAX,
  RACE_LENGTH,
  RETRY_COINS,
  STORY_NAMES,
  TRACKS,
  TROPHY_CORRECT,
  WORD_TEMPLATES,
  awardCoins,
  badgeLabels,
  buildRace,
  buyPerf,
  buyUpgrade,
  coinDelta,
  emptyRacerState,
  grantCoins,
  grownupFacts,
  isTrackOpen,
  levelLabel,
  makeTenDecomposition,
  mulberry32,
  parseRacerState,
  progressPayload,
  recordRace,
  type LevelId,
  type PerfLevels,
  type PerfStat,
  type Question,
} from "../src/games/ten-racer-logic";
import { createRace, perfProfile, simulateRace, speedAfter, stepRace } from "../src/games/ten-racer-race";
import { createHandler, type HandlerOptions } from "../shared/http";
import { MemoryStore } from "../shared/store";

const LEVELS: LevelId[] = TRACKS.map((track) => track.id);

test("ten racer is an in-Playroom game", () => {
  const game = findGame("ten-racer");
  assert.ok(game);
  assert.equal(game.status, "ready");
  assert.equal(game.placement, "here");
  assert.equal(game.path, "/play/ten-racer");
  assert.equal(game.url, "");
  assert.equal(game.origin, "");
  assert.equal(game.note, "Plays in Playroom");
  assert.equal(game.title, "Ten Racer");
  assert.equal(game.audience, "Around age 6");
  assert.equal(game.emoji, "🏎️");
  assert.equal(game.hue, 16);
});

test("make-a-ten splits the way the lesson shows", () => {
  assert.deepEqual(makeTenDecomposition(8, 5), { move: 2, rest: 3, sum: 13 });
  assert.deepEqual(makeTenDecomposition(7, 4), { move: 3, rest: 1, sum: 11 });
  assert.deepEqual(makeTenDecomposition(9, 6), { move: 1, rest: 5, sum: 15 });
  assert.equal(makeTenDecomposition(8, 1), null);
  assert.equal(makeTenDecomposition(4, 3), null);
  assert.deepEqual(makeTenDecomposition(5, 9), { move: 5, rest: 4, sum: 14 });
  for (let a = 6; a <= 9; a += 1) {
    for (let b = 1; b <= 10; b += 1) {
      const made = makeTenDecomposition(a, b);
      if (!made) continue;
      assert.equal(made.move, 10 - a);
      assert.equal(made.rest, b - made.move);
      assert.equal(made.sum, a + b);
      assert.equal(made.sum, 10 + made.rest);
      assert.ok(made.sum >= 0 && made.sum <= 20);
      assert.ok(made.rest >= 0 && made.rest <= 20);
    }
  }
});

test("word problems use the lesson stories and made-up names", () => {
  const monday = WORD_TEMPLATES.find((item) => item.text("Jo", 5, 12).includes("Monday"));
  assert.ok(monday);
  assert.match(monday.text("Jo", 5, 12), /Jo draws 5 pictures on Monday and 12 on Tuesday/);
  const kid = WORD_TEMPLATES.find((item) => item.text("Jo", 5, 12).startsWith("A kid"));
  assert.ok(kid);
  assert.match(kid.text("Jo", 5, 12), /A kid draws 5 pictures on Monday and 12 on Tuesday/);
  const cookies = WORD_TEMPLATES.find((item) => item.text("Sam", 15, 10).includes("cookies"));
  assert.ok(cookies);
  assert.match(cookies.text("Sam", 15, 10), /Sam bakes 15 cookies and gives away 10/);
  assert.equal(STORY_NAMES.includes("Chad" as (typeof STORY_NAMES)[number]), false);
});

test("every generated question stays inside 0 to 20 and the strategies check out", () => {
  const randoms = [() => 0, ...Array.from({ length: 10 }, (_, index) => mulberry32(index + 1))];
  for (const level of LEVELS) {
    for (const random of randoms) {
      const race = buildRace(level, random);
      assert.equal(race.length, RACE_LENGTH, level);
      const keys = race.map((question) => `${question.kind}|${question.facts.a}|${question.facts.b}|${question.facts.result}|${question.equation ?? ""}|${question.prompt}`);
      assert.equal(new Set(keys).size, RACE_LENGTH, level);
      for (const question of race) checkQuestion(question, level);
    }
  }
});

test("a miss keeps the coins, a first try pays more, and the garage cannot overspend", () => {
  assert.equal(coinDelta("miss"), 0);
  assert.equal(coinDelta("first"), FIRST_TRY_COINS);
  assert.equal(coinDelta("retry"), RETRY_COINS);
  const start = emptyRacerState();
  assert.equal(awardCoins(start, "miss"), start);
  let state = awardCoins(awardCoins(awardCoins(start, "first"), "first"), "first");
  state = awardCoins(state, "retry");
  assert.equal(state.coins, FIRST_TRY_COINS * 3 + RETRY_COINS);
  assert.equal(state.earned, state.coins);

  const unknown = buyUpgrade(state, "horn", "siren");
  assert.equal(unknown.ok, false);
  assert.equal(unknown.reason, "unknown");
  assert.equal(unknown.state.coins, state.coins);

  const poor = buyUpgrade(state, "flame", "big");
  assert.equal(poor.ok, false);
  assert.equal(poor.reason, "need-coins");
  assert.equal(poor.state, state);

  const bought = buyUpgrade(state, "paint", "blue");
  assert.equal(bought.ok, true);
  assert.equal(bought.reason, "bought");
  assert.equal(bought.state.coins, state.coins - 8);
  assert.equal(bought.state.earned, state.earned);
  assert.equal(bought.state.car.paint, "blue");
  assert.ok(bought.state.owned.paint.includes("blue"));

  const again = buyUpgrade(bought.state, "paint", "blue");
  assert.equal(again.reason, "kept");
  assert.equal(again.state.coins, bought.state.coins);

  const back = buyUpgrade(bought.state, "paint", "red");
  assert.equal(back.reason, "equipped");
  assert.equal(back.state.coins, bought.state.coins);
  assert.equal(back.state.car.paint, "red");
  const blueAgain = buyUpgrade(back.state, "paint", "blue");
  assert.equal(blueAgain.reason, "equipped");
  assert.equal(blueAgain.state.coins, bought.state.coins);
  assert.equal(progressPayload(blueAgain.state).score, state.earned);
});

test("two strong races earn the trophy and open the next track", () => {
  let state = emptyRacerState();
  assert.equal(isTrackOpen(state, "teen-numbers"), true);
  assert.equal(isTrackOpen(state, "number-bonds"), false);
  state = recordRace(state, "teen-numbers", 8);
  assert.deepEqual(state.trophies, []);
  state = recordRace(state, "teen-numbers", 6);
  assert.deepEqual(state.trophies, []);
  state = recordRace(state, "teen-numbers", TROPHY_CORRECT);
  assert.deepEqual(state.trophies, []);
  state = recordRace(state, "teen-numbers", 8);
  assert.deepEqual(state.trophies, ["teen-numbers"]);
  assert.equal(isTrackOpen(state, "number-bonds"), true);
  assert.equal(isTrackOpen(state, "make-a-ten"), false);
  state = recordRace(state, "teen-numbers", 0);
  assert.deepEqual(state.trophies, ["teen-numbers"]);
  assert.equal(levelLabel(state), "2 · Number bonds");
  assert.ok(badgeLabels(state).includes("Teen ten"));

  let skipped = emptyRacerState();
  skipped = recordRace(recordRace(skipped, "make-a-ten", 8), "make-a-ten", 8);
  assert.deepEqual(skipped.trophies, []);

  let all = emptyRacerState();
  for (const track of TRACKS) {
    all = recordRace(recordRace(all, track.id, 8), track.id, 7);
  }
  assert.equal(all.trophies.length, TRACKS.length);
  assert.ok(badgeLabels(all).includes("Track champion"));
  assert.equal(levelLabel(all), "6 · Plus or minus");
  assert.match(grownupFacts(all).join(" "), /all trophies/);
});

test("progress parse keeps a safe car, coins, and trophy list", () => {
  let state = emptyRacerState();
  for (let i = 0; i < 4; i += 1) state = awardCoins(state, "first");
  const sport = buyUpgrade(state, "wheels", "sport");
  assert.equal(sport.ok, true);
  state = sport.state;
  state = recordRace(recordRace(state, "teen-numbers", 8), "teen-numbers", 8);
  const payload = progressPayload(state);
  assert.equal(payload.level, "2 · Number bonds");
  assert.equal(payload.score, state.earned);
  assert.equal(payload.level.length <= 40, true);
  const again = parseRacerState(JSON.parse(JSON.stringify(payload.state)));
  assert.deepEqual(again, parseRacerState(state));
  assert.equal(again.car.wheels, "sport");
  assert.equal(again.coins, state.coins);

  assert.equal(parseRacerState(null).coins, 0);
  assert.equal(parseRacerState({ v: 2, coins: 40 }).coins, 0);
  assert.equal(parseRacerState({ v: 1, coins: -3, earned: 4 }).coins, 0);
  assert.equal(parseRacerState({ v: 1, coins: 9, earned: 2 }).earned, 9);
  assert.equal(parseRacerState({ v: 1, car: { paint: "blue" } }).car.paint, "red");
  assert.equal(parseRacerState({
    v: 1,
    owned: { paint: ["red", "blue"] },
    car: { paint: "blue" },
  }).car.paint, "blue");
  assert.deepEqual(parseRacerState({ v: 1, trophies: ["make-a-ten", "teen-numbers"] }).trophies, ["teen-numbers"]);
  assert.deepEqual(parseRacerState({ v: 1, races: [{ level: "teen-numbers", correct: 9, asked: 8 }] }).races, [
    { level: "teen-numbers", correct: 8, asked: 8 },
  ]);
});

test("saved progress loads for the kid who is playing", async () => {
  const { handler } = setup();
  const ada = await playAs(handler, "family-a", "Ada");
  const sam = await playAs(handler, "family-a", "Sam");
  let state = emptyRacerState();
  state = recordRace(recordRace(state, "teen-numbers", 8), "teen-numbers", 7);
  state = awardCoins(awardCoins(awardCoins(state, "first"), "first"), "first");
  const bought = buyUpgrade(state, "sticker", "star");
  assert.equal(bought.ok, true);
  state = bought.state;
  const payload = progressPayload(state);
  const saved = await call(handler, "/api/play/progress/ten-racer", {
    method: "PUT",
    user: "family-a",
    cookie: ada.cookie,
    body: payload,
  });
  assert.equal(saved.status, 200);
  const loaded = await call(handler, "/api/play/progress/ten-racer", { user: "family-a", cookie: ada.cookie });
  const progress = loaded.json?.progress as { score: number; level: string; badges: string[]; state: { coins: number; car: { sticker: string }; trophies: string[] } };
  assert.equal(progress.score, payload.score);
  assert.equal(progress.level, "2 · Number bonds");
  assert.ok(progress.badges.includes("Teen ten"));
  assert.equal(progress.state.car.sticker, "star");
  assert.deepEqual(progress.state.trophies, ["teen-numbers"]);
  assert.equal(progress.state.coins, state.coins);

  const sibling = await call(handler, "/api/play/progress/ten-racer", { user: "family-a", cookie: sam.cookie });
  assert.equal(sibling.json?.progress, null);
  const report = await call(handler, "/api/parent/progress", { user: "family-a" });
  const kids = report.json?.kids as { nickname: string; games: { id: string; progress: { score: number; level: string } | null }[] }[];
  const adaGame = kids.find((kid) => kid.nickname === "Ada")?.games.find((game) => game.id === "ten-racer");
  const samGame = kids.find((kid) => kid.nickname === "Sam")?.games.find((game) => game.id === "ten-racer");
  assert.equal(adaGame?.progress?.score, payload.score);
  assert.equal(adaGame?.progress?.level, "2 · Number bonds");
  assert.equal(samGame?.progress, null);
});

test("the horn helper stays quiet when this device has no audio", () => {
  assert.deepEqual(GARAGE.horn.map((item) => item.id), [...HORN_IDS]);
  assert.doesNotThrow(() => playHorn("beep"));
  assert.doesNotThrow(() => playHorn("chirp"));
  assert.doesNotThrow(() => playHorn("nope"));
});

test("the game files do not call localStorage or load outside scripts", () => {
  for (const file of ["ten-racer.ts", "ten-racer-logic.ts", "ten-racer-car.ts", "ten-racer-race.ts", "ten-racer-scene.ts"]) {
    const source = readFileSync(new URL(`../src/games/${file}`, import.meta.url), "utf8");
    assert.equal(source.includes("localStorage"), false, file);
    assert.equal(/https?:\/\//.test(source), false, file);
    assert.equal(source.toLowerCase().includes("cdn"), false, file);
  }
  const page = readFileSync(new URL("../src/games/ten-racer.ts", import.meta.url), "utf8");
  assert.match(page, /saveHereProgress/);
  assert.match(page, /loadGameProgress/);
  assert.match(page, /backToPlayroom/);
  assert.match(page, /speakButton/);
});

test("old saves migrate with coins, cosmetics, and trophies, and upgrades start at stock", () => {
  let state = grantCoins(emptyRacerState(), 40);
  const blue = buyUpgrade(state, "paint", "blue");
  assert.equal(blue.ok, true);
  state = blue.state;
  const wheels = buyUpgrade(state, "wheels", "star");
  assert.equal(wheels.ok, true);
  state = wheels.state;
  state = recordRace(recordRace(state, "teen-numbers", 8), "teen-numbers", 8);
  const saved = progressPayload(state).state;
  const legacy = JSON.parse(JSON.stringify(saved)) as Record<string, unknown>;
  delete legacy.perf;
  const migrated = parseRacerState(legacy);
  assert.equal(migrated.coins, state.coins);
  assert.equal(migrated.earned, state.earned);
  assert.deepEqual(migrated.car, state.car);
  assert.deepEqual(migrated.owned.paint, state.owned.paint);
  assert.deepEqual(migrated.owned.wheels, state.owned.wheels);
  assert.deepEqual(migrated.trophies, ["teen-numbers"]);
  assert.deepEqual(migrated.races, state.races);
  assert.deepEqual(migrated.perf, { speed: 0, torque: 0, shocks: 0 });

  const messy = parseRacerState({
    ...legacy,
    perf: { speed: 9, torque: -2, shocks: 2.8, nitro: 4 },
  });
  assert.equal(messy.coins, state.coins);
  assert.equal(messy.car.paint, "blue");
  assert.deepEqual(messy.trophies, ["teen-numbers"]);
  assert.deepEqual(messy.perf, { speed: PERF_MAX, torque: 0, shocks: 2 });

  const bought = buyPerf(migrated, "speed");
  assert.equal(bought.ok, true);
  const roundTrip = parseRacerState(JSON.parse(JSON.stringify(progressPayload(bought.state).state)));
  assert.equal(roundTrip.perf.speed, 1);
  assert.equal(roundTrip.coins, migrated.coins - PERF_COST[0]);
  assert.equal(roundTrip.car.wheels, "star");
  assert.deepEqual(roundTrip.trophies, ["teen-numbers"]);
});

test("a performance upgrade spends points and changes how the car drives", () => {
  let state = awardCoins(emptyRacerState(), "retry");
  const poor = buyPerf(state, "speed");
  assert.equal(poor.ok, false);
  assert.equal(poor.reason, "need-coins");
  assert.equal(poor.state, state);

  state = grantCoins(state, 40);
  const earned = state.earned;
  const first = buyPerf(state, "speed");
  assert.equal(first.ok, true);
  assert.equal(first.reason, "bought");
  assert.equal(first.state.perf.speed, 1);
  assert.equal(first.state.coins, state.coins - PERF_COST[0]);
  assert.equal(first.state.earned, earned);
  const second = buyPerf(first.state, "speed");
  assert.equal(second.ok, true);
  assert.equal(second.state.perf.speed, 2);
  assert.equal(second.state.coins, first.state.coins - PERF_COST[1]);
  assert.ok(PERF_COST[1] > PERF_COST[0]);

  let maxed = emptyRacerState();
  maxed = { ...maxed, coins: 500, earned: 500, perf: { speed: PERF_MAX, torque: PERF_MAX, shocks: PERF_MAX } };
  const capped = buyPerf(maxed, "torque");
  assert.equal(capped.ok, false);
  assert.equal(capped.reason, "max");
  assert.equal(buyPerf(maxed, "nitro" as PerfStat).reason, "unknown");

  const stock: PerfLevels = { speed: 0, torque: 0, shocks: 0 };
  const tuned: PerfLevels = { speed: 5, torque: 5, shocks: 5 };
  const stockPace = perfProfile(stock);
  const tunedPace = perfProfile(tuned);
  assert.ok(tunedPace.top > stockPace.top);
  assert.ok(tunedPace.accel > stockPace.accel);
  assert.ok(tunedPace.grip > stockPace.grip);
  assert.ok(speedAfter({ speed: 0, torque: 0, shocks: 5 }, 280) > speedAfter(stock, 280) + 2);
  assert.ok(distanceAfter({ speed: 0, torque: 5, shocks: 0 }, 3.2) > distanceAfter(stock, 3.2) + 10);

  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const plain = simulateRace(stock, seed);
    const fast = simulateRace(tuned, seed);
    assert.ok(plain.place === 2 || plain.place === 3, `stock place ${plain.place} seed ${seed}`);
    assert.equal(fast.place, 1, `tuned place ${fast.place} seed ${seed}`);
    assert.ok(plain.seconds >= 45 && plain.seconds <= 90);
    assert.ok(fast.seconds >= 45 && fast.seconds <= 90);
    assert.ok(fast.seconds < plain.seconds);
  }

  let parked = createRace(stock, undefined, 1, 3);
  parked = stepRace(parked, 1, { left: false, right: false, boost: false });
  assert.equal(parked.phase, "countdown");
  assert.equal(parked.drivers.find((driver) => driver.id === "you")?.distance, 0);
});

test("a race pays a first try, ignores a miss, then pays a retry, and the garage spends coins", async () => {
  const win = new Window({ url: "http://localhost/play/ten-racer" });
  const previous = installWindow(win);
  const calls: { url: string; method: string; body?: string }[] = [];
  let saved = emptyRacerState();
  saved = recordRace(recordRace(saved, "teen-numbers", 8), "teen-numbers", 8);
  saved = { ...saved, coins: 12, earned: 12 };
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    const body = typeof init?.body === "string" ? init.body : undefined;
    calls.push({ url, method, body });
    const payload = method === "GET"
      ? { progress: { state: saved, score: saved.earned, level: "2 · Number bonds", badges: ["Teen ten"] } }
      : { progress: { score: 0 } };
    return new Response(JSON.stringify(payload), { status: 200, headers: { "content-type": "application/json" } });
  }) as typeof fetch;

  const random = mulberry32(4);
  const round = buildRace("teen-numbers", () => random());
  const pageRandom = mulberry32(4);

  try {
    const { tenRacerPage } = await import("../src/games/ten-racer");
    const page = tenRacerPage({ onExit: () => undefined, random: pageRandom });
    (win.document.body as unknown as { append: (node: Node) => void }).append(page);
    await waitFor(() => page.querySelector('[data-track="teen-numbers"]') != null);
    assert.equal((page.querySelector('[data-track="number-bonds"]') as HTMLButtonElement).disabled, false);
    assert.equal((page.querySelector('[data-track="make-a-ten"]') as HTMLButtonElement).disabled, true);
    assert.match(page.querySelector(".game-stars")?.textContent ?? "", /12/);
    assert.match(page.textContent ?? "", /no timer/i);
    assert.equal(/crash|hurry|countdown/i.test(page.textContent ?? ""), false);

    (page.querySelector('[data-track="teen-numbers"]') as HTMLButtonElement).click();
    assert.match(page.textContent ?? "", /1 of 8/);
    assert.equal(promptText(page), round[0].prompt);
    choose(page, round[0].answerId);
    assert.match(page.querySelector(".game-stars")?.textContent ?? "", /15/);
    assert.equal(page.querySelector(".race-car")?.getAttribute("data-place"), "1");
    assert.match(page.querySelector(".race-car")?.className ?? "", /boost/);
    click(page, "Next");

    assert.equal(promptText(page), round[1].prompt);
    const wrong = round[1].choices.find((choice) => choice.id !== round[1].answerId);
    assert.ok(wrong);
    choose(page, wrong.id);
    assert.match(page.textContent ?? "", /Not yet/);
    assert.match(page.textContent ?? "", new RegExp(round[1].hint.slice(0, 18).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
    assert.match(page.querySelector(".game-stars")?.textContent ?? "", /15/);
    assert.equal(page.querySelector(".race-car")?.getAttribute("data-place"), "1");
    assert.equal(/boost/.test(page.querySelector(".race-car")?.className ?? ""), false);
    choose(page, round[1].answerId);
    assert.match(page.querySelector(".game-stars")?.textContent ?? "", /16/);
    assert.equal(page.querySelector(".race-car")?.getAttribute("data-place"), "2");

    click(page, "Tracks");
    await waitFor(() => page.querySelector('[data-item="paint:blue"]') == null);
    click(page, "Garage");
    const blue = page.querySelector('[data-item="paint:blue"]') as HTMLButtonElement;
    assert.match(blue.textContent ?? "", /8 points/);
    blue.click();
    assert.match(page.querySelector(".game-stars")?.textContent ?? "", /8/);
    assert.match(page.querySelector('[data-item="paint:blue"]')?.textContent ?? "", /On your car/);
    assert.equal(page.querySelector("[data-paint='blue']")?.getAttribute("data-paint"), "blue");
    assert.ok(page.querySelector(".car-stage")?.getAttribute("data-shocks"));
    await waitFor(() => calls.some((call) => call.method === "PUT" && call.body?.includes("\"blue\"")));
    const put = [...calls].reverse().find((call) => call.method === "PUT" && call.body?.includes("\"blue\""));
    const body = JSON.parse(put?.body ?? "{}") as { score?: number; state?: { coins?: number; earned?: number; car?: { paint?: string } } };
    assert.equal(body.state?.car?.paint, "blue");
    assert.equal(body.state?.coins, 8);
    assert.equal(body.state?.earned, 16);
    assert.equal(body.score, 16);
    assert.equal(page.querySelector("a.back-playroom")?.getAttribute("href"), "/play");
  } finally {
    await win.happyDOM.close();
    restoreWindow(previous);
  }
});

test("eight correct answers open a race with steer and boost", async () => {
  const win = new Window({ url: "http://localhost/play/ten-racer" });
  const previous = installWindow(win);
  globalThis.fetch = (async () => new Response(JSON.stringify({ progress: null }), {
    status: 200,
    headers: { "content-type": "application/json" },
  })) as typeof fetch;
  const expected = buildRace("teen-numbers", mulberry32(9));
  try {
    const { tenRacerPage } = await import("../src/games/ten-racer");
    const page = tenRacerPage({ onExit: () => undefined, random: mulberry32(9) });
    (win.document.body as unknown as { append: (node: Node) => void }).append(page);
    await waitFor(() => page.querySelector('[data-track="teen-numbers"]') != null);
    (page.querySelector('[data-track="teen-numbers"]') as HTMLButtonElement).click();
    for (let i = 0; i < RACE_LENGTH; i += 1) {
      assert.match(page.textContent ?? "", new RegExp(`${i + 1} of ${RACE_LENGTH}`));
      const question = expected[i];
      assert.ok(question);
      choose(page, question.answerId);
      if (i < RACE_LENGTH - 1) click(page, "Next");
    }
    assert.equal(page.querySelector("[data-race-phase]")?.getAttribute("data-race-phase"), "ask");
    click(page, "Race!");
    assert.equal(page.querySelector("[data-race-phase]")?.getAttribute("data-race-phase"), "race");
    assert.equal(page.querySelector("[data-race-countdown]")?.textContent, "3");
    assert.ok(page.querySelector("[data-race-control='left']"));
    assert.ok(page.querySelector("[data-race-control='right']"));
    assert.ok(page.querySelector("[data-race-control='boost']"));
    assert.ok(page.querySelector("canvas.race-canvas"));
    assert.match(page.textContent ?? "", /Your car drives/);
    assert.equal(/crash|game over/i.test(page.textContent ?? ""), false);
    assert.equal(page.querySelector("a.back-playroom")?.getAttribute("href"), "/play");
    (page.querySelector("a.back-playroom") as HTMLAnchorElement).click();
  } finally {
    await win.happyDOM.close();
    restoreWindow(previous);
  }
});

test("car art shows wheels, a spoiler, and suspension without changing the save", () => {
  const stock = carMarkup({
    paint: "red",
    wheels: "plain",
    spoiler: "none",
    sticker: "none",
    flame: "off",
    horn: "beep",
  }, false, { speed: 0, torque: 0, shocks: 0 });
  const tuned = carMarkup({
    paint: "blue",
    wheels: "chunky",
    spoiler: "tall",
    sticker: "star",
    flame: "big",
    horn: "toot",
  }, true, { speed: 4, torque: 3, shocks: 5 });
  assert.match(stock, /data-wheel-r="24"/);
  assert.match(tuned, /data-wheel-r="32"/);
  assert.match(tuned, /data-part="spoiler"/);
  assert.match(tuned, /data-part="springs"/);
  assert.match(tuned, /data-part="stripe"/);
  assert.match(tuned, /data-part="scoop"/);
  assert.match(tuned, /data-part="flame"/);
  assert.equal(stock.includes('data-part="spoiler"'), false);
  assert.equal(stock.includes('data-part="springs"'), false);
  assert.equal(stock.includes('data-part="stripe"'), false);
  assert.equal(/https?:\/\//.test(tuned), false);
});

test("the race view draws a countdown, a drive, and a finish", () => {
  const car = {
    paint: "blue",
    wheels: "chunky",
    spoiler: "tall",
    sticker: "star",
    flame: "big",
    horn: "toot",
  };
  const perf = { speed: 3, torque: 2, shocks: 4 };
  const board = fakeCanvas();
  const countdown = createRace(perf, car, 3, 3.2);
  drawRaceFrame(board.ctx, countdown, 640, 360, 0.4, { perf });
  assert.ok(board.fills > 40);

  let racing = createRace(perf, car, 3, 0);
  racing = stepRace(racing, 0.4, { left: true, right: false, boost: true });
  const drive = fakeCanvas();
  drawRaceFrame(drive.ctx, racing, 800, 450, 2.2, { perf });
  assert.ok(drive.fills > 40);

  const still = fakeCanvas();
  drawRaceFrame(still.ctx, racing, 800, 450, 2.2, { perf, reducedMotion: true });
  assert.ok(still.fills > 40);

  const done = fakeCanvas();
  drawRaceFrame(done.ctx, { ...racing, phase: "done", place: 1 }, 640, 360, 4, { perf, reducedMotion: true });
  assert.ok(done.fills > 20);
  assert.doesNotThrow(() => drawRaceFrame(done.ctx, racing, 4, 4, 0, { perf }));
});

function fakeCanvas(): { ctx: CanvasRenderingContext2D; fills: number } {
  let fills = 0;
  const grad = { addColorStop() { /* gradient stops are visual only */ } };
  const ctx = new Proxy({} as CanvasRenderingContext2D, {
    get(_target, prop) {
      if (prop === "fill" || prop === "fillRect") return () => { fills += 1; };
      if (prop === "createLinearGradient" || prop === "createRadialGradient") return () => grad;
      if (typeof prop === "string") return () => undefined;
      return undefined;
    },
    set() {
      return true;
    },
  });
  return {
    ctx,
    get fills() {
      return fills;
    },
  };
}

function distanceAfter(perf: PerfLevels, seconds: number): number {
  let world = createRace(perf, undefined, 1, 0);
  let time = 0;
  while (time < seconds && world.phase !== "done") {
    world = stepRace(world, 0.05, { left: false, right: false, boost: false });
    time += 0.05;
  }
  return world.drivers.find((driver) => driver.id === "you")?.distance ?? 0;
}

function checkQuestion(question: Question, level: LevelId): void {
  assert.equal(question.level, level);
  assert.equal(Number.isInteger(question.answerValue), true);
  assert.ok(question.answerValue >= 0 && question.answerValue <= 20, `${question.kind} ${question.answerValue}`);
  assert.equal(question.facts.result, question.answerValue);
  const ids = question.choices.map((choice) => choice.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.includes(question.answerId));
  assert.ok(question.say.startsWith(question.prompt));
  for (const choice of question.choices) assert.ok(question.say.includes(choice.say), choice.say);
  assert.equal(/timer|hurry|crash/i.test(`${question.prompt} ${question.hint}`), false);

  if (question.kind === "pick-sign") {
    const plus = question.facts.a + question.facts.b;
    const minus = question.facts.a - question.facts.b;
    const plusOk = plus === question.facts.result;
    const minusOk = minus === question.facts.result;
    assert.equal(plusOk === minusOk, false, question.prompt);
    assert.equal(question.facts.sign === "+" ? plusOk : minusOk, true);
    assert.equal(question.answerId, question.facts.sign === "+" ? "plus" : "minus");
    assert.deepEqual([...ids].sort(), ["minus", "plus"]);
    assert.ok(question.facts.b > 0);
    assert.match(question.hint, question.facts.sign === "+" ? /plus/ : /minus/);
    assert.ok(hasNumber(question.hint, question.answerValue));
    return;
  }

  for (const choice of question.choices) {
    const n = Number(choice.label);
    assert.equal(Number.isInteger(n), true, choice.label);
    assert.ok(n >= 0 && n <= 20);
  }
  assert.equal(question.answerId, `n${question.answerValue}`);
  assert.ok(hasNumber(question.hint, question.answerValue), question.hint);

  if (question.kind === "make-ten-rest" || question.kind === "make-ten-sum") {
    const made = makeTenDecomposition(question.facts.a, question.facts.b);
    assert.ok(made, `${question.facts.a}+${question.facts.b}`);
    assert.equal(question.facts.move, made.move);
    assert.equal(question.facts.rest, made.rest);
    assert.equal(question.facts.sum, made.sum);
    assert.equal(question.facts.a + question.facts.b, 10 + made.rest);
    assert.equal(question.answerValue, question.kind === "make-ten-rest" ? made.rest : made.sum);
    assert.equal(question.frames?.[0]?.filled, 10);
    assert.equal(question.frames?.[0]?.arrive, made.move);
    assert.equal(question.frames?.[1]?.filled, made.rest);
  }
  if (question.kind === "word") {
    const result = question.facts.sign === "+" ? question.facts.a + question.facts.b : question.facts.a - question.facts.b;
    assert.equal(result, question.answerValue);
    assert.ok(hasNumber(question.prompt, question.facts.a));
    assert.ok(hasNumber(question.prompt, question.facts.b));
    const named = STORY_NAMES.some((name) => question.prompt.includes(name));
    assert.equal(named || question.prompt.startsWith("A kid") || question.prompt.startsWith("There are"), true);
  }
  if (question.kind === "sub-from-ten") {
    const ones = question.facts.ones ?? -1;
    assert.ok(question.facts.b > ones);
    assert.equal(10 - question.facts.b + ones, question.answerValue);
    assert.equal(question.facts.a - question.facts.b, question.answerValue);
    assert.ok(question.hintBond);
  }
  if (question.kind === "sub-ones") {
    const ones = question.facts.ones ?? -1;
    assert.ok(question.facts.b <= ones && question.facts.b >= 1);
    assert.equal(ones - question.facts.b + 10, question.answerValue);
    assert.ok(question.hintBond);
  }
  if (question.kind === "teen-count") {
    assert.equal(10 + question.facts.b, question.answerValue);
    assert.equal(question.frames?.[0]?.filled, 10);
    assert.equal(question.frames?.[1]?.filled, question.facts.b);
  }
  if (question.kind === "make-ten-more") {
    assert.equal(question.facts.a + question.answerValue, 10);
    assert.equal(question.frames?.[0]?.filled, question.facts.a);
  }
  if (question.kind === "double") {
    assert.equal(question.facts.a, question.facts.b);
    assert.equal(question.facts.a + question.facts.b, question.answerValue);
    assert.ok(question.facts.a >= 1 && question.facts.a <= 10);
  }
  if (question.kind === "double-plus") {
    assert.equal(Math.abs(question.facts.a - question.facts.b), 1);
    assert.equal(question.facts.a + question.facts.b, question.answerValue);
    assert.ok(question.answerValue <= 20);
  }
  if (question.kind === "bond-missing") {
    assert.ok(question.facts.a === 10 || question.facts.b === 10 || question.answerValue === 10);
    assert.equal(question.facts.a + question.facts.b <= 20, true);
    assert.ok(question.facts.result === question.facts.a || question.facts.result === question.facts.b);
    assert.ok(question.bond);
    assert.ok(question.hintBond);
  }
}

function hasNumber(text: string, n: number): boolean {
  return new RegExp(`(?<![0-9])${n}(?![0-9])`).test(text);
}

function promptText(root: ParentNode): string {
  return root.querySelector(".race-story")?.textContent ?? root.querySelector(".lede")?.textContent ?? "";
}

function choose(root: ParentNode, id: string): void {
  const button = root.querySelector(`[data-choice="${id}"]`);
  if (!button) throw new Error(`No choice ${id}`);
  (button as HTMLButtonElement).click();
}

function click(root: ParentNode, label: string): void {
  const button = [...root.querySelectorAll("button")].find((node) => node.textContent === label);
  if (!button) throw new Error(`No button labeled ${label}`);
  (button as HTMLButtonElement).click();
}

async function waitFor(ready: () => boolean): Promise<void> {
  for (let i = 0; i < 40; i += 1) {
    if (ready()) return;
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  throw new Error("Timed out waiting for Ten Racer");
}

type Globals = {
  window: typeof globalThis.window;
  document: typeof globalThis.document;
  Node: typeof globalThis.Node;
  HTMLElement: typeof globalThis.HTMLElement;
  fetch: typeof globalThis.fetch;
};

function installWindow(win: Window): Globals {
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    Node: globalThis.Node,
    HTMLElement: globalThis.HTMLElement,
    fetch: globalThis.fetch,
  };
  globalThis.window = win as unknown as Window & typeof globalThis.window;
  globalThis.document = win.document as unknown as Document;
  globalThis.Node = win.Node as unknown as typeof Node;
  globalThis.HTMLElement = win.HTMLElement as unknown as typeof HTMLElement;
  return previous;
}

function restoreWindow(previous: Globals): void {
  globalThis.window = previous.window;
  globalThis.document = previous.document;
  globalThis.Node = previous.Node;
  globalThis.HTMLElement = previous.HTMLElement;
  globalThis.fetch = previous.fetch;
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
    body: { nickname, avatar: "fox", ageOrGrade: "1" },
  });
  assert.equal(created.status, 201);
  const kid = created.json?.kid as { id: string };
  const played = await call(handler, "/api/play", { method: "POST", user, body: { kidId: kid.id } });
  assert.equal(played.status, 200);
  return { cookie: cookieHeader(played.setCookie) };
}
