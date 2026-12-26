import assert from "node:assert/strict";
import { test } from "node:test";
import { Window } from "happy-dom";
import {
  applyGrab,
  CLAW_SECONDS,
  CLAW_START,
  CLAW_STEP,
  CLAW_Z_MAX,
  CLAW_Z_MIN,
  CLAW_Z_START,
  CLAW_Z_STEP,
  clawTimeUp,
  clawXFromPointer,
  clawFromGlass,
  clawZFromPointer,
  decideGrab,
  projectClaw,
  DEPTH_REACH,
  grabSpeech,
  holdChance,
  moveClaw,
  moveDepth,
  placePrizes,
  secondsRemaining,
  GRAB_REACH,
} from "../src/games/claw-logic";
import { PRIZES, RAREST_EAGLE_IDS, SILVER_EAGLE_IDS, prizeArt, prizeById, prizeGlows } from "../src/games/claw-prizes";
import {
  buildRound,
  emptyStoryState,
  noteAttempt,
  parseStoryState,
  recordRound,
  ROUND_SIZE,
  storyPrizeText,
  type StoryQuestion,
} from "../src/games/story-logic";

type SavedCall = { url: string; method: string; body?: string };

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test("the prize list is original, and a few of them are shiny", () => {
  assert.ok(PRIZES.length >= 20);
  assert.ok(PRIZES.filter((prize) => prize.rarity === "shiny").length >= 3);
  assert.ok(PRIZES.some((prize) => prize.kind === "critter" && prize.id === "zippit"));
  assert.ok(PRIZES.some((prize) => prize.kind === "critter" && prize.id === "emberkit"));
  for (const id of ["stick", "puck", "mask", "jersey", "trophy", "gusty", "star", "coins", "points"]) {
    assert.ok(prizeById(id), id);
  }
  const blob = PRIZES.map((prize) => `${prize.id} ${prize.name} ${prize.blurb}`).join(" ").toLowerCase();
  assert.equal(/pokémon|pokemon|pikachu|charizard|eevee|hurricane|carolina|canes/.test(blob), false);
  assert.equal(new Set(PRIZES.map((prize) => prize.id)).size, PRIZES.length);
});

test("treasure prizes stay rare, glow when special, and old prize ids still save", () => {
  const treasure = ["pirate-chest", "golden-chest", "silver-eagle", "ruby", "emerald", "sapphire", "diamond", "amethyst", "gold-bar", "royal-crown", "crystal-star"];
  for (const id of treasure) {
    const prize = prizeById(id);
    assert.ok(prize, id);
    assert.equal(prize?.kind, "treasure");
    assert.ok((prize?.weight ?? 99) <= 3, id);
  }
  assert.equal(prizeById("pirate-chest")?.rarity, "rare");
  assert.equal(prizeById("golden-chest")?.rarity, "shiny");
  assert.equal(prizeById("silver-eagle")?.rarity, "shiny");
  assert.equal(prizeById("silver-eagle")?.name, "American Silver Eagle coin");
  assert.equal(prizeGlows(prizeById("pirate-chest")!), true);
  assert.equal(prizeGlows(prizeById("golden-chest")!), true);
  assert.equal(prizeGlows(prizeById("silver-eagle")!), true);
  assert.equal(prizeGlows(prizeById("zippit")!), false);

  const commonWeight = PRIZES.filter((prize) => prize.rarity === "common").reduce((sum, prize) => sum + prize.weight, 0);
  const rareTreasureWeight = PRIZES.filter((prize) => prize.id === "pirate-chest" || prize.id === "golden-chest" || prize.id === "silver-eagle")
    .reduce((sum, prize) => sum + prize.weight, 0);
  assert.ok(rareTreasureWeight < commonWeight / 8);

  const random = mulberry32(21);
  let commonHits = 0;
  let rareHits = 0;
  for (let i = 0; i < 400; i += 1) {
    for (const placed of placePrizes(random)) {
      const prize = prizeById(placed.id);
      if (prize?.rarity === "common") commonHits += 1;
      if (placed.id === "pirate-chest" || placed.id === "golden-chest" || placed.id === "silver-eagle") rareHits += 1;
    }
  }
  assert.ok(commonHits > rareHits * 4);
  assert.ok(rareHits > 0);

  const saved = parseStoryState({
    v: 1,
    stars: 3,
    prizes: { zippit: 2, star: 1, "silver-eagle": 1, "golden-chest": 1, "not-a-prize": 4 },
    clawMisses: 0,
  });
  assert.equal(saved.prizes.zippit, 2);
  assert.equal(saved.prizes.star, 1);
  assert.equal(saved.prizes["silver-eagle"], 1);
  assert.equal(saved.prizes["golden-chest"], 1);
  assert.equal(saved.prizes["not-a-prize"], undefined);
  assert.match(storyPrizeText(saved), /Zippit/);
  assert.match(storyPrizeText(saved), /American Silver Eagle coin/);
  assert.match(storyPrizeText(saved), /Golden treasure chest/);

  const win = new Window({ url: "http://localhost/" });
  const previous = {
    document: globalThis.document,
    Node: globalThis.Node,
  };
  globalThis.document = win.document as unknown as Document;
  globalThis.Node = win.Node as unknown as typeof Node;
  try {
    for (const id of treasure) {
      const art = prizeArt(id);
      assert.equal(art.tagName.toLowerCase(), "svg");
      assert.ok(art.childNodes.length > 0, id);
      if (id === "pirate-chest" || id === "golden-chest" || id === "silver-eagle") {
        assert.match(art.getAttribute("class") ?? "", /\bshiny\b/);
      }
    }
  } finally {
    globalThis.document = previous.document;
    globalThis.Node = previous.Node;
    void win.happyDOM.close();
  }
});

test("Silver Eagle coins stay collectible, rare editions stay scarce, and old eagle saves still load", () => {
  const collection = [
    ["proof-eagle", "Proof American Silver Eagle"],
    ["reverse-proof-eagle", "Reverse Proof Silver Eagle"],
    ["gold-gilded-eagle", "Gold-Gilded Silver Eagle"],
    ["ms70-eagle", "Graded MS-70 Silver Eagle"],
    ["mint-tube-eagle", "Silver Eagle Mint Tube"],
    ["rainbow-eagle", "Rainbow Toned Silver Eagle"],
    ["gold-eagle", "American Gold Eagle coin"],
    ["morgan-dollar", "Morgan Silver Dollar"],
  ] as const;
  assert.equal(prizeById("silver-eagle")?.name, "American Silver Eagle coin");
  assert.equal(prizeById("silver-eagle")?.weight, 1);
  assert.equal(prizeById("silver-eagle")?.rarity, "shiny");
  for (const [id, name] of collection) {
    const prize = prizeById(id);
    assert.ok(prize, id);
    assert.equal(prize?.name, name);
    assert.equal(prize?.kind, "treasure");
    assert.ok((prize?.weight ?? 99) <= 3, id);
  }
  for (const id of SILVER_EAGLE_IDS) assert.ok(prizeById(id), id);
  for (const id of RAREST_EAGLE_IDS) {
    assert.equal(prizeById(id)?.rarity, "shiny");
    assert.equal(prizeById(id)?.weight, 1);
    assert.equal(prizeGlows(prizeById(id)!), true);
  }
  assert.equal(prizeGlows(prizeById("rainbow-eagle")!), true);
  assert.ok((prizeById("proof-eagle")?.weight ?? 0) > (prizeById("ms70-eagle")?.weight ?? 9));
  assert.ok((prizeById("mint-tube-eagle")?.weight ?? 0) > (prizeById("gold-gilded-eagle")?.weight ?? 9));

  const random = mulberry32(33);
  let eagleCabinets = 0;
  let commonEagleHits = 0;
  let rarestHits = 0;
  for (let i = 0; i < 500; i += 1) {
    const placed = placePrizes(random);
    if (placed.some((prize) => (SILVER_EAGLE_IDS as readonly string[]).includes(prize.id))) eagleCabinets += 1;
    for (const prize of placed) {
      if (prize.id === "proof-eagle" || prize.id === "mint-tube-eagle" || prize.id === "silver-eagle") commonEagleHits += 1;
      if ((RAREST_EAGLE_IDS as readonly string[]).includes(prize.id)) rarestHits += 1;
    }
  }
  assert.ok(eagleCabinets > 180, `eagle cabinets ${eagleCabinets}`);
  assert.ok(commonEagleHits > rarestHits, `common ${commonEagleHits} rarest ${rarestHits}`);
  assert.ok(rarestHits > 0);

  const saved = parseStoryState({
    v: 1,
    stars: 4,
    prizes: {
      "silver-eagle": 1,
      "proof-eagle": 2,
      "ms70-eagle": 1,
      "gold-eagle": 1,
      "morgan-dollar": 1,
      zippit: 1,
    },
    clawMisses: 0,
  });
  assert.equal(saved.prizes["silver-eagle"], 1);
  assert.equal(saved.prizes["proof-eagle"], 2);
  assert.equal(saved.prizes["ms70-eagle"], 1);
  assert.equal(saved.prizes["gold-eagle"], 1);
  assert.match(storyPrizeText(saved), /American Silver Eagle coin/);
  assert.match(storyPrizeText(saved), /Proof American Silver Eagle ×2/);
  assert.match(storyPrizeText(saved), /Graded MS-70 Silver Eagle/);

  const win = new Window({ url: "http://localhost/" });
  const previous = {
    document: globalThis.document,
    Node: globalThis.Node,
  };
  globalThis.document = win.document as unknown as Document;
  globalThis.Node = win.Node as unknown as typeof Node;
  try {
    for (const id of [...SILVER_EAGLE_IDS, "gold-eagle", "morgan-dollar"]) {
      const art = prizeArt(id);
      assert.equal(art.tagName.toLowerCase(), "svg");
      assert.ok(art.childNodes.length > 0, id);
    }
    assert.match(prizeArt("ms70-eagle").getAttribute("class") ?? "", /\bshiny\b/);
    assert.match(prizeArt("reverse-proof-eagle").getAttribute("class") ?? "", /\bshiny\b/);
    assert.match(prizeArt("gold-gilded-eagle").getAttribute("class") ?? "", /\bshiny\b/);
    assert.match(prizeArt("rainbow-eagle").getAttribute("class") ?? "", /\bshiny\b/);
  } finally {
    globalThis.document = previous.document;
    globalThis.Node = previous.Node;
    void win.happyDOM.close();
  }
});

test("the claw timer is 20 seconds and then it is time to drop", () => {
  assert.equal(CLAW_SECONDS, 20);
  assert.equal(secondsRemaining(0), 20);
  assert.equal(secondsRemaining(1), 20);
  assert.equal(secondsRemaining(1000), 19);
  assert.equal(secondsRemaining(19_000), 1);
  assert.equal(secondsRemaining(19_999), 1);
  assert.equal(secondsRemaining(20_000), 0);
  assert.equal(clawTimeUp(19_999), false);
  assert.equal(clawTimeUp(20_000), true);
  assert.equal(moveClaw(CLAW_START, 1), CLAW_START + CLAW_STEP);
  assert.equal(clawXFromPointer(0, 0, 100), 8);
  assert.equal(clawXFromPointer(50, 0, 100), 50);
  assert.equal(clawXFromPointer(200, 0, 100), 92);
});

test("lining the claw up changes the grab, and a player never misses three times", () => {
  assert.ok(holdChance(0) > holdChance(GRAB_REACH));
  assert.equal(holdChance(GRAB_REACH + 0.1), 0);

  const centered = decideGrab({
    clawX: 50,
    prizes: [{ id: "star", x: 50 }],
    consecutiveMisses: 0,
    random: () => 0,
  });
  assert.equal(centered.won, true);
  assert.equal(centered.kind, "hold");

  const slip = decideGrab({
    clawX: 50,
    prizes: [{ id: "star", x: 50 }],
    consecutiveMisses: 0,
    random: () => 0.99,
  });
  assert.equal(slip.won, false);
  assert.equal(slip.kind, "slip");
  assert.equal(slip.prizeId, "star");
  assert.match(grabSpeech(slip), /So close/);
  assert.equal(/\b(lose|fail|game over|punish)\b/i.test(grabSpeech(slip)), false);

  const air = decideGrab({
    clawX: 10,
    prizes: [{ id: "star", x: 80 }],
    consecutiveMisses: 0,
    random: () => 0,
  });
  assert.equal(air.won, false);
  assert.equal(air.kind, "air");
  assert.equal(/\b(lose|fail|game over|punish)\b/i.test(grabSpeech(air)), false);

  const pity = decideGrab({
    clawX: 10,
    prizes: [{ id: "zippit", x: 22 }, { id: "star", x: 80 }],
    consecutiveMisses: 2,
    random: () => 0.99,
  });
  assert.equal(pity.won, true);
  assert.equal(pity.kind, "pity");
  assert.equal(pity.prizeId, "zippit");
  assert.equal(pity.clawX, 22);

  const aimed = simulate("center", 6000, 4);
  const wild = simulate("wild", 6000, 4);
  assert.equal(aimed.maxStreak <= 2, true);
  assert.equal(wild.maxStreak <= 2, true);
  assert.ok(Math.abs(wild.rate - 1 / 3) < 0.01);
  assert.ok(aimed.rate > wild.rate);
  assert.ok(aimed.rate > 0.33 && aimed.rate < 0.45);

  const closeTries = sampleWins(0, 3, 4000);
  const farTries = sampleWins(7, 3, 4000);
  assert.ok(closeTries > farTries);

  let state = emptyStoryState();
  state = applyGrab(state, slip);
  assert.equal(state.clawMisses, 1);
  assert.deepEqual(state.prizes, {});
  state = applyGrab(state, air);
  assert.equal(state.clawMisses, 2);
  state = applyGrab(state, pity);
  assert.equal(state.clawMisses, 0);
  assert.equal(state.prizes.zippit, 1);
  state = noteAttempt(state, "letter-sounds", "b", true);
  state = recordRound(state, "letter-sounds", 8, 8);
  assert.equal(state.prizes.zippit, 1);

  const saved = parseStoryState({
    v: 1,
    stars: 1,
    prizes: { zippit: 2, "not-a-prize": 4, star: 0 },
    clawMisses: 9,
  });
  assert.equal(saved.prizes.zippit, 2);
  assert.equal(saved.prizes["not-a-prize"], undefined);
  assert.equal(saved.prizes.star, undefined);
  assert.equal(saved.clawMisses, 2);
  assert.equal(storyPrizeText(saved), "Prizes: Zippit ×2");
  assert.equal(storyPrizeText(null), "");
});

test("the claw moves forward and back, and depth changes the grab without a long losing streak", () => {
  assert.equal(moveDepth(CLAW_Z_START, 1), CLAW_Z_START + CLAW_Z_STEP);
  assert.equal(moveDepth(CLAW_Z_START, -1), CLAW_Z_START - CLAW_Z_STEP);
  assert.equal(moveDepth(0, -1), CLAW_Z_MIN);
  assert.equal(moveDepth(200, 1), CLAW_Z_MAX);
  assert.equal(clawZFromPointer(0, 0, 100), CLAW_Z_MIN);
  assert.equal(clawZFromPointer(50, 0, 100), CLAW_Z_START);
  assert.equal(clawZFromPointer(100, 0, 100), CLAW_Z_MAX);
  assert.ok(DEPTH_REACH > GRAB_REACH);

  const back = clawFromGlass(45, 42);
  assert.equal(back.x, 50);
  assert.equal(back.z, CLAW_Z_MIN);
  const front = clawFromGlass(45, 88);
  assert.equal(front.x, 50);
  assert.equal(front.z, CLAW_Z_MAX);
  const view = projectClaw(64, 72);
  const roundTrip = clawFromGlass(view.left, view.floorTop);
  assert.equal(roundTrip.x, 64);
  assert.equal(roundTrip.z, 72);
  const sameSpot = projectClaw(roundTrip.x, roundTrip.z);
  assert.ok(Math.abs(sameSpot.left - view.left) < 0.6);
  assert.ok(Math.abs(sameSpot.floorTop - view.floorTop) < 0.6);

  const centered = decideGrab({
    clawX: 40,
    clawZ: 60,
    prizes: [{ id: "star", x: 40, z: 60 }],
    consecutiveMisses: 0,
    random: () => 0,
  });
  assert.equal(centered.won, true);
  assert.equal(centered.kind, "hold");
  assert.equal(centered.clawZ, 60);

  const offDepth = decideGrab({
    clawX: 40,
    clawZ: CLAW_Z_MIN,
    prizes: [{ id: "star", x: 40, z: CLAW_Z_MAX }],
    consecutiveMisses: 0,
    random: () => 0,
  });
  assert.equal(offDepth.won, false);
  assert.equal(offDepth.kind, "air");

  const legacy = decideGrab({
    clawX: 50,
    prizes: [{ id: "star", x: 50 }],
    consecutiveMisses: 0,
    random: () => 0,
  });
  assert.equal(legacy.kind, "hold");
  assert.equal(legacy.clawZ, CLAW_Z_START);

  const pity = decideGrab({
    clawX: 12,
    clawZ: 12,
    prizes: [{ id: "zippit", x: 40, z: 70 }, { id: "star", x: 84, z: 18 }],
    consecutiveMisses: 2,
    random: () => 0.99,
  });
  assert.equal(pity.won, true);
  assert.equal(pity.kind, "pity");
  assert.equal(pity.prizeId, "zippit");
  assert.equal(pity.clawX, 40);
  assert.equal(pity.clawZ, 70);

  const closeDepth = sampleDepthWins(0, 11, 3000);
  const farDepth = sampleDepthWins(16, 11, 3000);
  assert.ok(closeDepth > farDepth);

  const aimed = simulateDepth("center", 5000, 8);
  const wild = simulateDepth("wild", 5000, 8);
  const shaky = simulateDepth("shaky", 5000, 8);
  assert.equal(aimed.maxStreak <= 2, true);
  assert.equal(wild.maxStreak <= 2, true);
  assert.equal(shaky.maxStreak <= 2, true);
  assert.ok(Math.abs(wild.rate - 1 / 3) < 0.02);
  assert.ok(aimed.rate > wild.rate);
  assert.ok(aimed.rate > 0.33 && aimed.rate < 0.45);
  assert.ok(shaky.rate >= 0.33 && shaky.rate < 0.5);

  const laid = placePrizes(() => 0.25);
  assert.equal(laid.length, 7);
  for (const prize of laid) {
    assert.ok(prize.x >= 16 && prize.x <= 84);
    assert.ok(prize.z >= CLAW_Z_MIN && prize.z <= CLAW_Z_MAX);
  }
});

test("every set of 8 questions opens the claw, the timer auto-drops, and a prize is saved", async () => {
  assert.equal(ROUND_SIZE, 8);
  const win = new Window({ url: "http://localhost/" });
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    Node: globalThis.Node,
    HTMLElement: globalThis.HTMLElement,
    fetch: globalThis.fetch,
  };
  const calls: SavedCall[] = [];
  let savedState: Record<string, unknown> | null = null;
  globalThis.window = win as unknown as Window & typeof globalThis.window;
  globalThis.document = win.document as unknown as Document;
  globalThis.Node = win.Node as unknown as typeof Node;
  globalThis.HTMLElement = win.HTMLElement as unknown as typeof HTMLElement;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    const body = typeof init?.body === "string" ? init.body : undefined;
    calls.push({ url, method, body });
    if (method === "PUT" && body) {
      const parsed = JSON.parse(body) as { state?: Record<string, unknown> };
      savedState = parsed.state ?? null;
    }
    const payload = method === "GET" ? { progress: null } : { progress: { score: 0 } };
    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  }) as typeof fetch;

  const random = () => 0;
  const round = buildRound("letter-sounds", random);
  const clock: { tick: (() => void) | null } = { tick: null };

  try {
    const { storySoundsPage } = await import("../src/games/story-sounds");
    const page = storySoundsPage({
      onExit: () => undefined,
      random,
      instant: true,
      everySecond: (fn) => {
        clock.tick = fn;
        return () => {
          clock.tick = null;
        };
      },
    });
    (win.document.body as unknown as { append: (node: Node) => void }).append(page);
    await waitFor(() => labeled(page, "Play") != null);
    click(page, "Prize shelf");
    assert.match(page.textContent ?? "", /waiting for a prize/);
    click(page, "Back");

    click(page, "Play");
    for (let index = 0; index < round.length - 1; index += 1) answer(page, round[index], false);
    assert.match(step(page), /8 of 8/);
    assert.equal(page.querySelector("[data-drop]"), null);

    answer(page, round[round.length - 1], true);
    assert.equal(page.querySelector("[data-claw-phase]")?.getAttribute("data-claw-phase"), "steer");
    assert.equal(page.querySelector("[data-timer]")?.getAttribute("data-timer"), "20");
    assert.equal(page.querySelector(".claw-timer-num")?.textContent, "20");
    assert.match(page.textContent ?? "", /Move the claw and press the button/);
    assert.match(page.textContent ?? "", /seconds/);
    const back = page.querySelector("a.back-playroom");
    assert.match(back?.textContent ?? "", /Back to Playroom/);

    const startX = Number(page.querySelector("[data-claw-x]")?.getAttribute("data-claw-x"));
    const startZ = Number(page.querySelector("[data-claw-z]")?.getAttribute("data-claw-z"));
    win.dispatchEvent(new win.KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
    assert.equal(Number(page.querySelector("[data-claw-x]")?.getAttribute("data-claw-x")), startX + CLAW_STEP);
    click(page, "←");
    assert.equal(Number(page.querySelector("[data-claw-x]")?.getAttribute("data-claw-x")), startX);
    win.dispatchEvent(new win.KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }));
    assert.equal(Number(page.querySelector("[data-claw-z]")?.getAttribute("data-claw-z")), startZ + CLAW_Z_STEP);
    click(page, "↑");
    assert.equal(Number(page.querySelector("[data-claw-z]")?.getAttribute("data-claw-z")), startZ);
    assert.equal(page.querySelector(".claw-joy")?.getAttribute("data-stick") != null, true);
    assert.ok(page.querySelector(".claw-shadow"));
    assert.ok(page.querySelector(".claw-chute"));

    const fire = clock.tick;
    if (!fire) throw new Error("The claw timer did not start");
    for (let i = 0; i < 19; i += 1) fire();
    assert.equal(page.querySelector("[data-timer]")?.getAttribute("data-timer"), "1");
    assert.equal(page.querySelector("[data-claw-phase]")?.getAttribute("data-claw-phase"), "steer");
    fire();
    assert.match(page.textContent ?? "", /Play again|You won|So close/);
    assert.equal(page.querySelector("[data-claw-phase]"), null);
    assert.equal(/game over|you lose|you failed/i.test(page.textContent ?? ""), false);

    click(page, "Play again");
    const again = buildRound("letter-sounds", random);
    again.forEach((question, index) => answer(page, question, index === again.length - 1));
    assert.ok(page.querySelector("[data-drop]"));
    win.dispatchEvent(new win.KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true }));
    assert.match(page.textContent ?? "", /You won/);

    await waitFor(() => calls.some((call) => savedPrizeCount(call) > 0));
    const prizeCall = [...calls].reverse().find((call) => savedPrizeCount(call) > 0);
    const body = JSON.parse(prizeCall?.body ?? "{}") as { state?: { prizes?: Record<string, number>; clawMisses?: number } };
    const prizeId = Object.keys(body.state?.prizes ?? {})[0];
    assert.ok(prizeId);
    assert.ok((body.state?.prizes?.[prizeId] ?? 0) >= 1);
    assert.equal(body.state?.clawMisses, 0);
    const prizeName = prizeById(prizeId)?.name ?? "";
    assert.match(page.textContent ?? "", new RegExp(prizeName));

    await win.happyDOM.close();
    globalThis.window = previous.window;
    globalThis.document = previous.document;
    globalThis.Node = previous.Node;
    globalThis.HTMLElement = previous.HTMLElement;

    const nextWin = new Window({ url: "http://localhost/" });
    globalThis.window = nextWin as unknown as Window & typeof globalThis.window;
    globalThis.document = nextWin.document as unknown as Document;
    globalThis.Node = nextWin.Node as unknown as typeof Node;
    globalThis.HTMLElement = nextWin.HTMLElement as unknown as typeof HTMLElement;
    globalThis.fetch = (async (_input: RequestInfo | URL, init?: RequestInit) => {
      const method = init?.method ?? "GET";
      const payload = method === "GET"
        ? { progress: { level: "1 · Letter sounds", score: 8, badges: [], state: savedState, updatedAt: null } }
        : { progress: { score: 0 } };
      return new Response(JSON.stringify(payload), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }) as typeof fetch;

    const { storySoundsPage: openAgain } = await import("../src/games/story-sounds");
    const shelfPage = openAgain({
      onExit: () => undefined,
      random,
      instant: true,
      everySecond: () => () => undefined,
    });
    (nextWin.document.body as unknown as { append: (node: Node) => void }).append(shelfPage);
    await waitFor(() => labeled(shelfPage, "Prize shelf") != null);
    click(shelfPage, "Prize shelf");
    const card = shelfPage.querySelector(`[data-prize-id="${prizeId}"]`);
    assert.ok(card);
    assert.match(card?.textContent ?? "", new RegExp(prizeName));
    assert.ok(card?.querySelector("svg"));
    await nextWin.happyDOM.close();
  } finally {
    globalThis.window = previous.window;
    globalThis.document = previous.document;
    globalThis.Node = previous.Node;
    globalThis.HTMLElement = previous.HTMLElement;
    globalThis.fetch = previous.fetch;
  }
});

function simulate(aim: "center" | "wild", trials: number, seed: number): { rate: number; maxStreak: number } {
  const random = mulberry32(seed);
  let misses = 0;
  let streak = 0;
  let maxStreak = 0;
  let wins = 0;
  const prizes = aim === "center" ? [{ id: "star", x: 50 }] : [{ id: "star", x: 90 }];
  const clawX = aim === "center" ? 50 : 10;
  for (let i = 0; i < trials; i += 1) {
    const result = decideGrab({ clawX, prizes, consecutiveMisses: misses, random });
    if (result.won) {
      wins += 1;
      misses = 0;
      streak = 0;
    } else {
      misses = Math.min(2, misses + 1);
      streak += 1;
      maxStreak = Math.max(maxStreak, streak);
    }
  }
  return { rate: wins / trials, maxStreak };
}

function simulateDepth(aim: "center" | "wild" | "shaky", trials: number, seed: number): { rate: number; maxStreak: number } {
  const random = mulberry32(seed);
  const prizes = [{ id: "star", x: 50, z: 50 }];
  let misses = 0;
  let streak = 0;
  let maxStreak = 0;
  let wins = 0;
  for (let i = 0; i < trials; i += 1) {
    const errorX = aim === "shaky" ? Math.round((random() - 0.5) * 10) : 0;
    const errorZ = aim === "shaky" ? Math.round((random() - 0.5) * 16) : 0;
    const clawX = aim === "wild" ? 10 : 50 + errorX;
    const clawZ = aim === "wild" ? 12 : 50 + errorZ;
    const result = decideGrab({ clawX, clawZ, prizes, consecutiveMisses: misses, random });
    if (result.won) {
      wins += 1;
      misses = 0;
      streak = 0;
    } else {
      misses = Math.min(2, misses + 1);
      streak += 1;
      maxStreak = Math.max(maxStreak, streak);
    }
  }
  return { rate: wins / trials, maxStreak };
}

function sampleDepthWins(dz: number, seed: number, trials: number): number {
  const random = mulberry32(seed);
  let wins = 0;
  for (let i = 0; i < trials; i += 1) {
    const result = decideGrab({
      clawX: 50,
      clawZ: 50 - dz,
      prizes: [{ id: "star", x: 50, z: 50 }],
      consecutiveMisses: 0,
      random,
    });
    if (result.won) wins += 1;
  }
  return wins;
}

function sampleWins(distance: number, seed: number, trials: number): number {
  const random = mulberry32(seed);
  let wins = 0;
  for (let i = 0; i < trials; i += 1) {
    const result = decideGrab({
      clawX: 50 - distance,
      prizes: [{ id: "star", x: 50 }],
      consecutiveMisses: 0,
      random,
    });
    if (result.won) wins += 1;
  }
  return wins;
}

function savedPrizeCount(call: SavedCall): number {
  if (call.method !== "PUT" || !call.body) return 0;
  const body = JSON.parse(call.body) as { state?: { prizes?: Record<string, number> } };
  return Object.values(body.state?.prizes ?? {}).reduce((sum, count) => sum + count, 0);
}

function step(root: ParentNode): string {
  return root.querySelector(".game-step")?.textContent ?? "";
}

function labeled(root: ParentNode, label: string): HTMLButtonElement | null {
  const found = [...root.querySelectorAll("button")].find((node) => node.textContent === label);
  if (!found || typeof (found as HTMLButtonElement).click !== "function") return null;
  return found as HTMLButtonElement;
}

function click(root: ParentNode, label: string): void {
  const button = labeled(root, label);
  if (!button) throw new Error(`No button labeled ${label}`);
  button.click();
}

function answer(root: ParentNode, question: StoryQuestion, last: boolean): void {
  const target = question.choices.find((choice) => choice.id === question.answerId);
  if (!target) throw new Error(`No answer for ${question.id}`);
  const button = root.querySelector(`[data-choice="${target.id}"]`);
  if (!button || typeof (button as HTMLButtonElement).click !== "function") throw new Error(`No choice ${target.id}`);
  (button as HTMLButtonElement).click();
  click(root, last ? "Finish" : "Next");
}

async function waitFor(ready: () => boolean): Promise<void> {
  for (let i = 0; i < 40; i += 1) {
    if (ready()) return;
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  throw new Error("Timed out waiting for the claw machine");
}
