/** Ten Racer: grade 1 addition and subtraction within 20. Pure rules, no DOM. */

export const RACE_LENGTH = 8;
/** A race counts toward a trophy at 7 of 8 first-try answers. Two such races earn it. */
export const TROPHY_CORRECT = 7;
export const FIRST_TRY_COINS = 3;
export const RETRY_COINS = 1;

/** Performance upgrades. Level 0 is the stock car. Each stat tops out at 5. */
export const PERF_STATS = ["speed", "torque", "shocks"] as const;
export type PerfStat = (typeof PERF_STATS)[number];
export const PERF_MAX = 5;
/** Points to climb from the current level to the next one. Index is the current level. */
export const PERF_COST = [8, 14, 22, 34, 50] as const;

export type PerfLevels = Record<PerfStat, number>;

export const TRACKS = [
  { id: "teen-numbers", title: "Teen numbers", badge: "Teen ten", blurb: "Count two ten-frames. 16 is 10 and 6." },
  { id: "number-bonds", title: "Number bonds", badge: "Bond builder", blurb: "Find the missing part." },
  { id: "make-a-ten", title: "Make a ten", badge: "Ten maker", blurb: "Fill a ten, then add what is left." },
  { id: "doubles", title: "Doubles", badge: "Double dash", blurb: "Doubles, and doubles plus one." },
  { id: "subtract-ten", title: "Use the ten", badge: "Ten helper", blurb: "Subtract using the ten." },
  { id: "plus-minus", title: "Plus or minus", badge: "Sign star", blurb: "Pick plus or minus. Listen to a short story." },
] as const;

export type LevelId = (typeof TRACKS)[number]["id"];

export type QuestionKind =
  | "teen-count"
  | "make-ten-more"
  | "bond-missing"
  | "make-ten-rest"
  | "make-ten-sum"
  | "double"
  | "double-plus"
  | "sub-from-ten"
  | "sub-ones"
  | "pick-sign"
  | "word";

export type Choice = { id: string; label: string; say: string };

export type FrameModel = { filled: number; arrive?: number };

export type Bond = {
  whole: number;
  left: number;
  right: number;
  hide: "whole" | "left" | "right" | null;
};

export type QuestionFacts = {
  a: number;
  b: number;
  result: number;
  move?: number;
  rest?: number;
  sum?: number;
  ones?: number;
  sign?: "+" | "-";
};

export type Question = {
  id: string;
  level: LevelId;
  kind: QuestionKind;
  caption: string;
  /** Spoken question. It does not give the answer away. */
  prompt: string;
  /** Big symbols on screen, when the question is an equation. */
  equation?: string;
  say: string;
  choices: Choice[];
  answerId: string;
  /** Numeric result, always an integer from 0 to 20. Sign questions still report the equation's result. */
  answerValue: number;
  frames?: FrameModel[];
  hintFrames?: FrameModel[];
  bond?: Bond;
  hintBond?: Bond;
  hint: string;
  hintSay: string;
  facts: QuestionFacts;
};

export const SLOTS = ["paint", "wheels", "spoiler", "sticker", "flame", "horn"] as const;
export type Slot = (typeof SLOTS)[number];

export type Upgrade = { id: string; name: string; cost: number };

export const GARAGE: Record<Slot, readonly Upgrade[]> = {
  paint: [
    { id: "red", name: "Red", cost: 0 },
    { id: "blue", name: "Blue", cost: 8 },
    { id: "green", name: "Green", cost: 8 },
    { id: "yellow", name: "Yellow", cost: 10 },
    { id: "orange", name: "Orange", cost: 10 },
    { id: "purple", name: "Purple", cost: 14 },
  ],
  wheels: [
    { id: "plain", name: "Plain wheels", cost: 0 },
    { id: "sport", name: "Sport wheels", cost: 10 },
    { id: "chunky", name: "Chunky wheels", cost: 12 },
    { id: "star", name: "Star wheels", cost: 16 },
  ],
  spoiler: [
    { id: "none", name: "No spoiler", cost: 0 },
    { id: "small", name: "Small spoiler", cost: 8 },
    { id: "tall", name: "Tall spoiler", cost: 14 },
  ],
  sticker: [
    { id: "none", name: "No sticker", cost: 0 },
    { id: "star", name: "Star sticker", cost: 6 },
    { id: "bolt", name: "Lightning sticker", cost: 8 },
    { id: "heart", name: "Heart sticker", cost: 6 },
    { id: "flag", name: "Flag sticker", cost: 10 },
  ],
  flame: [
    { id: "off", name: "No flame", cost: 0 },
    { id: "small", name: "Small flame", cost: 12 },
    { id: "big", name: "Big flame", cost: 18 },
  ],
  horn: [
    { id: "beep", name: "Beep horn", cost: 0 },
    { id: "toot", name: "Toot horn", cost: 6 },
    { id: "honk", name: "Honk horn", cost: 8 },
    { id: "chirp", name: "Chirp horn", cost: 10 },
  ],
};

export type CarStyle = Record<Slot, string>;

export type RaceMark = { level: LevelId; correct: number; asked: number };

export type RacerState = {
  v: 1;
  coins: number;
  /** Lifetime points. Spending does not lower this. The grown-ups page uses it as the score. */
  earned: number;
  car: CarStyle;
  owned: Record<Slot, string[]>;
  races: RaceMark[];
  trophies: LevelId[];
  /** Speed, torque, and shocks. Missing on older saves, which load as a stock car. */
  perf: PerfLevels;
};

export type BuyReason = "kept" | "equipped" | "bought" | "need-coins" | "unknown";
export type PerfBuyReason = "bought" | "max" | "need-coins" | "unknown";

export type BuyResult = { state: RacerState; ok: boolean; reason: BuyReason };

export const STORY_NAMES = ["Pip", "Max", "Jo", "Kit", "Sam", "Lee", "Ari", "Noa", "Cam", "Remy"] as const;

export type WordTemplate = {
  sign: "+" | "-";
  caption: string;
  text: (name: string, a: number, b: number) => string;
};

export const WORD_TEMPLATES: readonly WordTemplate[] = [
  {
    sign: "+",
    caption: "How many in all?",
    text: (name, a, b) => `${name} draws ${a} pictures on Monday and ${b} on Tuesday. How many pictures in all?`,
  },
  {
    sign: "+",
    caption: "How many in all?",
    text: (name, a, b) => `${name} has ${a} toy cars and gets ${b} more. How many toy cars now?`,
  },
  {
    sign: "+",
    caption: "How many in all?",
    text: (name, a, b) => `A kid draws ${a} pictures on Monday and ${b} on Tuesday. How many pictures in all?`,
  },
  {
    sign: "+",
    caption: "How many in all?",
    text: (name, a, b) => `${name} finds ${a} shells and then ${b} more. How many shells?`,
  },
  {
    sign: "-",
    caption: "How many are left?",
    text: (name, a, b) => `${name} bakes ${a} cookies and gives away ${b}. How many cookies are left?`,
  },
  {
    sign: "-",
    caption: "How many are left?",
    text: (name, a, b) => `${name} has ${a} stickers and shares ${b}. How many stickers are left?`,
  },
  {
    sign: "-",
    caption: "How many are left?",
    text: (name, a, b) => `There are ${a} birds in a tree. ${b} fly away. How many birds are left?`,
  },
  {
    sign: "-",
    caption: "How many are left?",
    text: (name, a, b) => `${name} has ${a} grapes and eats ${b}. How many grapes are left?`,
  },
];

const LEVEL_IDS = new Set<string>(TRACKS.map((track) => track.id));
const PLAN: Record<LevelId, QuestionKind[]> = {
  "teen-numbers": ["teen-count", "make-ten-more", "teen-count", "make-ten-more", "teen-count", "make-ten-more", "teen-count", "make-ten-more"],
  "number-bonds": ["bond-missing", "bond-missing", "bond-missing", "bond-missing", "bond-missing", "bond-missing", "bond-missing", "bond-missing"],
  "make-a-ten": ["make-ten-rest", "make-ten-sum", "make-ten-rest", "make-ten-sum", "make-ten-rest", "make-ten-sum", "make-ten-rest", "make-ten-sum"],
  doubles: ["double", "double-plus", "double", "double-plus", "double", "double-plus", "double", "double-plus"],
  "subtract-ten": ["sub-from-ten", "sub-ones", "sub-from-ten", "sub-ones", "sub-from-ten", "sub-ones", "sub-from-ten", "sub-ones"],
  "plus-minus": ["pick-sign", "word", "pick-sign", "word", "pick-sign", "word", "pick-sign", "word"],
};

const BOND_STYLES = ["ten-right", "ten-left", "part", "whole"] as const;
type BondStyle = (typeof BOND_STYLES)[number];

type MakePair = { a: number; b: number; move: number; rest: number; sum: number };
type SubPair = { minuend: number; sub: number; ones: number };
type SignPair = { a: number; b: number };
type StoryPair = { a: number; b: number };

const TEEN_TOTALS = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
const MORE_FILLED = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const DOUBLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const NEAR_DOUBLES = [1, 2, 3, 4, 5, 6, 7, 8, 9];

function pairList(): MakePair[] {
  const pairs: MakePair[] = [];
  for (let a = 6; a <= 9; a += 1) {
    for (let b = 2; b <= 10; b += 1) {
      const made = makeTenDecomposition(a, b);
      if (!made || made.rest < 1) continue;
      pairs.push({ a, b, move: made.move, rest: made.rest, sum: made.sum });
    }
  }
  return pairs;
}

function subFromList(): SubPair[] {
  const pairs: SubPair[] = [];
  for (let minuend = 11; minuend <= 19; minuend += 1) {
    const ones = minuend % 10;
    for (let sub = ones + 1; sub <= 10; sub += 1) {
      pairs.push({ minuend, sub, ones });
    }
  }
  return pairs;
}

function subOnesList(): SubPair[] {
  const pairs: SubPair[] = [];
  for (let minuend = 11; minuend <= 19; minuend += 1) {
    const ones = minuend % 10;
    for (let sub = 1; sub <= ones; sub += 1) {
      pairs.push({ minuend, sub, ones });
    }
  }
  return pairs;
}

function plusList(): SignPair[] {
  const pairs: SignPair[] = [];
  for (let a = 0; a <= 19; a += 1) {
    for (let b = 1; b <= 20 - a; b += 1) pairs.push({ a, b });
  }
  return pairs;
}

function minusList(): SignPair[] {
  const pairs: SignPair[] = [];
  for (let a = 1; a <= 20; a += 1) {
    for (let b = 1; b <= a; b += 1) pairs.push({ a, b });
  }
  return pairs;
}

function addStories(): StoryPair[] {
  const pairs: StoryPair[] = [];
  for (let a = 1; a <= 15; a += 1) {
    for (let b = 1; b <= 15; b += 1) {
      if (a + b <= 20) pairs.push({ a, b });
    }
  }
  return pairs;
}

function takeStories(): StoryPair[] {
  const pairs: StoryPair[] = [];
  for (let a = 1; a <= 20; a += 1) {
    for (let b = 1; b <= a; b += 1) pairs.push({ a, b });
  }
  return pairs;
}

const MAKE_PAIRS = pairList();
const SUB_FROM = subFromList();
const SUB_ONES = subOnesList();
const PLUS_PAIRS = plusList();
const MINUS_PAIRS = minusList();
const ADD_STORIES = addStories();
const TAKE_STORIES = takeStories();
const ADD_TEMPLATES = WORD_TEMPLATES.filter((item) => item.sign === "+");
const SUB_TEMPLATES = WORD_TEMPLATES.filter((item) => item.sign === "-");
const BOND_WHOLES = [11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
const BOND_PARTS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export function makeTenDecomposition(a: number, b: number): { move: number; rest: number; sum: number } | null {
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 1 || a > 9 || b < 1 || b > 10) return null;
  const move = 10 - a;
  if (move < 1 || b < move) return null;
  const rest = b - move;
  const sum = a + b;
  if (sum > 20 || rest < 0 || rest > 20) return null;
  return { move, rest, sum };
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function coinDelta(outcome: "first" | "retry" | "miss"): number {
  if (outcome === "first") return FIRST_TRY_COINS;
  if (outcome === "retry") return RETRY_COINS;
  return 0;
}

export function emptyRacerState(): RacerState {
  const car = defaultCar();
  return {
    v: 1,
    coins: 0,
    earned: 0,
    car,
    owned: defaultOwned(),
    races: [],
    trophies: [],
    perf: stockPerf(),
  };
}

function defaultCar(): CarStyle {
  return {
    paint: "red",
    wheels: "plain",
    spoiler: "none",
    sticker: "none",
    flame: "off",
    horn: "beep",
  };
}

function stockPerf(): PerfLevels {
  return { speed: 0, torque: 0, shocks: 0 };
}

function defaultOwned(): Record<Slot, string[]> {
  const owned = {} as Record<Slot, string[]>;
  for (const slot of SLOTS) owned[slot] = [defaultCar()[slot]];
  return owned;
}

function clampCount(value: unknown, max: number): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return 0;
  return Math.min(max, Math.floor(value));
}

function consecutiveTrophies(ids: LevelId[]): LevelId[] {
  const have = new Set(ids);
  const out: LevelId[] = [];
  for (const track of TRACKS) {
    if (!have.has(track.id)) break;
    out.push(track.id);
  }
  return out;
}

export function parseRacerState(value: unknown): RacerState {
  if (!value || typeof value !== "object" || Array.isArray(value)) return emptyRacerState();
  const raw = value as Record<string, unknown>;
  if (raw.v !== 1) return emptyRacerState();
  const state = emptyRacerState();
  let coins = clampCount(raw.coins, 1_000_000);
  let earned = clampCount(raw.earned, 1_000_000);
  if (earned < coins) earned = coins;
  state.coins = coins;
  state.earned = earned;
  const ownedRaw = raw.owned && typeof raw.owned === "object" && !Array.isArray(raw.owned)
    ? raw.owned as Record<string, unknown>
    : {};
  const carRaw = raw.car && typeof raw.car === "object" && !Array.isArray(raw.car)
    ? raw.car as Record<string, unknown>
    : {};
  for (const slot of SLOTS) {
    state.owned[slot] = cleanOwned(slot, ownedRaw[slot]);
    const pick = carRaw[slot];
    state.car[slot] = typeof pick === "string" && state.owned[slot].includes(pick) ? pick : defaultCar()[slot];
  }
  state.races = cleanRaces(raw.races);
  state.trophies = cleanTrophies(raw.trophies);
  state.perf = cleanPerf(raw.perf);
  return state;
}

function cleanPerf(value: unknown): PerfLevels {
  const raw = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  return {
    speed: cleanLevel(raw.speed),
    torque: cleanLevel(raw.torque),
    shocks: cleanLevel(raw.shocks),
  };
}

function cleanLevel(value: unknown): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) return 0;
  return Math.min(PERF_MAX, Math.floor(value));
}

function cleanOwned(slot: Slot, value: unknown): string[] {
  const allowed = new Set(GARAGE[slot].map((item) => item.id));
  const ids: string[] = [];
  if (Array.isArray(value)) {
    for (const id of value) {
      if (typeof id === "string" && allowed.has(id) && !ids.includes(id)) ids.push(id);
    }
  }
  const free = defaultCar()[slot];
  if (!ids.includes(free)) ids.unshift(free);
  return ids;
}

function cleanRaces(value: unknown): RaceMark[] {
  if (!Array.isArray(value)) return [];
  const out: RaceMark[] = [];
  for (const row of value) {
    if (!row || typeof row !== "object" || Array.isArray(row)) continue;
    const rec = row as Record<string, unknown>;
    if (typeof rec.level !== "string" || !LEVEL_IDS.has(rec.level)) continue;
    if (rec.asked !== RACE_LENGTH) continue;
    out.push({
      level: rec.level as LevelId,
      asked: RACE_LENGTH,
      correct: Math.min(RACE_LENGTH, clampCount(rec.correct, RACE_LENGTH)),
    });
  }
  return out.slice(-48);
}

function cleanTrophies(value: unknown): LevelId[] {
  if (!Array.isArray(value)) return [];
  const ids = value.filter((id): id is LevelId => typeof id === "string" && LEVEL_IDS.has(id));
  return consecutiveTrophies(ids);
}

export function awardCoins(state: RacerState, outcome: "first" | "retry" | "miss"): RacerState {
  const amount = coinDelta(outcome);
  if (amount === 0) return state;
  return {
    ...state,
    coins: Math.min(1_000_000, state.coins + amount),
    earned: Math.min(1_000_000, state.earned + amount),
  };
}

export function grantCoins(state: RacerState, amount: number): RacerState {
  const add = clampCount(amount, 100);
  if (add === 0) return state;
  return {
    ...state,
    coins: Math.min(1_000_000, state.coins + add),
    earned: Math.min(1_000_000, state.earned + add),
  };
}

export function perfCost(level: number): number | null {
  if (!Number.isInteger(level) || level < 0 || level >= PERF_MAX) return null;
  return PERF_COST[level] ?? null;
}

export function buyPerf(state: RacerState, stat: PerfStat): { state: RacerState; ok: boolean; reason: PerfBuyReason } {
  if (!PERF_STATS.includes(stat)) return { state, ok: false, reason: "unknown" };
  const level = state.perf[stat];
  const cost = perfCost(level);
  if (cost == null) return { state, ok: false, reason: "max" };
  if (state.coins < cost) return { state, ok: false, reason: "need-coins" };
  return {
    ok: true,
    reason: "bought",
    state: {
      ...state,
      coins: state.coins - cost,
      perf: { ...state.perf, [stat]: level + 1 },
    },
  };
}

export function findUpgrade(slot: Slot, itemId: string): Upgrade | undefined {
  return GARAGE[slot].find((item) => item.id === itemId);
}

export function buyUpgrade(state: RacerState, slot: Slot, itemId: string): BuyResult {
  const item = findUpgrade(slot, itemId);
  if (!item) return { state, ok: false, reason: "unknown" };
  const owned = state.owned[slot];
  if (!owned.includes(itemId)) {
    if (state.coins < item.cost) return { state, ok: false, reason: "need-coins" };
    return {
      ok: true,
      reason: "bought",
      state: {
        ...state,
        coins: state.coins - item.cost,
        car: { ...state.car, [slot]: itemId },
        owned: { ...state.owned, [slot]: [...owned, itemId] },
      },
    };
  }
  if (state.car[slot] === itemId) return { state, ok: true, reason: "kept" };
  return {
    ok: true,
    reason: "equipped",
    state: { ...state, car: { ...state.car, [slot]: itemId } },
  };
}

export function recordRace(state: RacerState, level: LevelId, firstTryCorrect: number): RacerState {
  if (!LEVEL_IDS.has(level)) return state;
  const correct = Math.max(0, Math.min(RACE_LENGTH, Math.floor(Number.isFinite(firstTryCorrect) ? firstTryCorrect : 0)));
  const races = [...state.races, { level, correct, asked: RACE_LENGTH }].slice(-48);
  const recent = races.filter((race) => race.level === level).slice(-2);
  const strong = recent.length >= 2 && recent.every((race) => race.correct >= TROPHY_CORRECT);
  const trophies = !strong || state.trophies.includes(level)
    ? state.trophies
    : consecutiveTrophies([...state.trophies, level]);
  return { ...state, races, trophies };
}

export function isTrackOpen(state: RacerState, level: LevelId): boolean {
  const index = TRACKS.findIndex((track) => track.id === level);
  if (index <= 0) return index === 0;
  return state.trophies.includes(TRACKS[index - 1].id);
}

export function currentTrackIndex(state: RacerState): number {
  const next = TRACKS.findIndex((track) => !state.trophies.includes(track.id));
  return next === -1 ? TRACKS.length - 1 : next;
}

export function levelLabel(state: RacerState): string {
  const index = currentTrackIndex(state);
  return `${index + 1} · ${TRACKS[index].title}`;
}

export function badgeLabels(state: RacerState): string[] {
  const labels: string[] = TRACKS.filter((track) => state.trophies.includes(track.id)).map((track) => track.badge);
  if (labels.length === TRACKS.length) labels.push("Track champion");
  return labels;
}

export function grownupFacts(state: RacerState): string[] {
  const index = currentTrackIndex(state);
  const track = TRACKS[index];
  const done = state.trophies.length === TRACKS.length;
  const names = TRACKS.filter((item) => state.trophies.includes(item.id)).map((item) => item.badge);
  return [
    done ? `Track: ${track.title} (all trophies)` : `Track: ${index + 1} · ${track.title}`,
    `Points to spend: ${state.coins}`,
    `Points earned: ${state.earned}`,
    `Upgrades: speed ${state.perf.speed}, torque ${state.perf.torque}, shocks ${state.perf.shocks}`,
    names.length ? `Trophies: ${names.join(", ")}` : "Trophies: none yet",
  ];
}

export function progressPayload(state: RacerState): {
  level: string;
  score: number;
  badges: string[];
  state: RacerState;
} {
  const clean = parseRacerState(state);
  return {
    level: levelLabel(clean),
    score: clean.earned,
    badges: badgeLabels(clean),
    state: clean,
  };
}

export function spokenOutcome(question: Question, outcome: "first" | "retry"): string {
  const coins = coinDelta(outcome);
  const answer = question.choices.find((choice) => choice.id === question.answerId);
  const name = answer?.say ?? String(question.answerValue);
  const word = coins === 1 ? "point" : "points";
  if (outcome === "first") return `Yes! ${name}. Boost! You earned ${coins} ${word}.`;
  return `Yes! ${name}. You earned ${coins} ${word}.`;
}

export function buildRace(level: LevelId, random: () => number = Math.random): Question[] {
  const plan = shuffle(PLAN[level], random);
  const bags = makeBags(random);
  const used = new Set<string>();
  const questions: Question[] = [];
  for (let i = 0; i < RACE_LENGTH; i += 1) {
    const kind = plan[i] ?? plan[0];
    let question: Question | null = null;
    for (let attempt = 0; attempt < 24; attempt += 1) {
      const made = makeQuestion(level, kind, random, bags);
      const key = `${made.kind}|${made.prompt}|${made.facts.a}|${made.facts.b}|${made.facts.result}`;
      if (used.has(key)) continue;
      used.add(key);
      question = made;
      break;
    }
    if (!question) question = makeQuestion(level, kind, random, bags);
    questions.push({ ...question, id: `${level}-${i + 1}`, level });
  }
  return questions;
}

type Bags = {
  teen: () => number;
  more: () => number;
  bondStyle: () => BondStyle;
  bondWhole: () => number;
  bondPart: () => number;
  make: () => MakePair;
  doubleN: () => number;
  nearN: () => number;
  subFrom: () => SubPair;
  subOnes: () => SubPair;
  plus: () => SignPair;
  minus: () => SignPair;
  addStory: () => StoryPair;
  takeStory: () => StoryPair;
  addTemplate: () => WordTemplate;
  subTemplate: () => WordTemplate;
  name: () => string;
  signPlus: () => boolean;
  storyPlus: () => boolean;
};

function makeBags(random: () => number): Bags {
  return {
    teen: cycle(TEEN_TOTALS, random),
    more: cycle(MORE_FILLED, random),
    bondStyle: cycle(BOND_STYLES, random),
    bondWhole: cycle(BOND_WHOLES, random),
    bondPart: cycle(BOND_PARTS, random),
    make: cycle(MAKE_PAIRS, random),
    doubleN: cycle(DOUBLES, random),
    nearN: cycle(NEAR_DOUBLES, random),
    subFrom: cycle(SUB_FROM, random),
    subOnes: cycle(SUB_ONES, random),
    plus: cycle(PLUS_PAIRS, random),
    minus: cycle(MINUS_PAIRS, random),
    addStory: cycle(ADD_STORIES, random),
    takeStory: cycle(TAKE_STORIES, random),
    addTemplate: cycle(ADD_TEMPLATES, random),
    subTemplate: cycle(SUB_TEMPLATES, random),
    name: cycle(STORY_NAMES, random),
    signPlus: cycle([true, false], random),
    storyPlus: cycle([true, false], random),
  };
}

function cycle<T>(list: readonly T[], random: () => number): () => T {
  let cursor = Math.floor(random() * list.length);
  return () => {
    const item = list[cursor % list.length] as T;
    cursor += 1;
    return item;
  };
}

function shuffle<T>(list: readonly T[], random: () => number): T[] {
  const next = list.slice();
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const swap = next[i];
    next[i] = next[j] as T;
    next[j] = swap as T;
  }
  return next;
}

function joinSay(choices: Choice[]): string {
  const words = choices.map((choice) => choice.say);
  if (words.length <= 1) return words[0] ?? "";
  if (words.length === 2) return `${words[0]} or ${words[1]}`;
  return `${words.slice(0, -1).join(", ")}, or ${words[words.length - 1]}`;
}

function numericChoices(answer: number, random: () => number): Choice[] {
  const values = [answer];
  const offsets = shuffle([-1, 1, -2, 2, -3, 3, -4, 4, -5, 5, -6, 6, -10, 10], random);
  for (const offset of offsets) {
    const n = answer + offset;
    if (n < 0 || n > 20 || values.includes(n)) continue;
    values.push(n);
    if (values.length === 4) break;
  }
  for (let n = 0; values.length < 4 && n <= 20; n += 1) {
    if (!values.includes(n)) values.push(n);
  }
  return shuffle(values, random).map((n) => ({ id: `n${n}`, label: String(n), say: String(n) }));
}

type Draft = {
  kind: QuestionKind;
  caption: string;
  prompt: string;
  equation?: string;
  facts: QuestionFacts;
  frames?: FrameModel[];
  hintFrames?: FrameModel[];
  bond?: Bond;
  hintBond?: Bond;
  hint: string;
  choices?: Choice[];
  answerId?: string;
};

function finish(level: LevelId, draft: Draft, random: () => number): Question {
  const choices = draft.choices ?? numericChoices(draft.facts.result, random);
  const answerId = draft.answerId ?? `n${draft.facts.result}`;
  return {
    id: "draft",
    level,
    kind: draft.kind,
    caption: draft.caption,
    prompt: draft.prompt,
    equation: draft.equation,
    frames: draft.frames,
    hintFrames: draft.hintFrames,
    bond: draft.bond,
    hintBond: draft.hintBond,
    hint: draft.hint,
    hintSay: `Not yet. ${draft.hint}`,
    facts: draft.facts,
    choices,
    answerId,
    answerValue: draft.facts.result,
    say: `${draft.prompt} ${joinSay(choices)}.`,
  };
}

function makeQuestion(level: LevelId, kind: QuestionKind, random: () => number, bags: Bags): Question {
  switch (kind) {
    case "teen-count":
      return teenCount(level, bags, random);
    case "make-ten-more":
      return makeTenMore(level, bags, random);
    case "bond-missing":
      return bondMissing(level, bags, random);
    case "make-ten-rest":
      return makeTen(level, "rest", bags, random);
    case "make-ten-sum":
      return makeTen(level, "sum", bags, random);
    case "double":
      return doubleQuestion(level, bags, random);
    case "double-plus":
      return nearDouble(level, bags, random);
    case "sub-from-ten":
      return subtractFromTen(level, bags, random);
    case "sub-ones":
      return subtractOnes(level, bags, random);
    case "pick-sign":
      return signQuestion(level, bags, random);
    case "word":
      return wordQuestion(level, bags, random);
    default:
      return teenCount(level, bags, random);
  }
}

function teenCount(level: LevelId, bags: Bags, random: () => number): Question {
  const total = bags.teen();
  const ones = total - 10;
  return finish(level, {
    kind: "teen-count",
    caption: "How many?",
    prompt: "Count the dots. How many?",
    frames: [{ filled: 10 }, { filled: ones }],
    facts: { a: 10, b: ones, result: total },
    hint: `A full ten-frame is 10. The other frame has ${ones}. 10 and ${ones} is ${total}.`,
  }, random);
}

function makeTenMore(level: LevelId, bags: Bags, random: () => number): Question {
  const filled = bags.more();
  const more = 10 - filled;
  return finish(level, {
    kind: "make-ten-more",
    caption: "Make 10",
    prompt: "How many more to make 10?",
    frames: [{ filled }],
    facts: { a: filled, b: more, result: more },
    hint: filled === 0
      ? `The frame is empty. You need 10 more to make 10.`
      : `There are ${filled} dots. You need ${more} more to make 10.`,
  }, random);
}

function bondMissing(level: LevelId, bags: Bags, random: () => number): Question {
  const style = bags.bondStyle();
  if (style === "part") {
    const part = bags.bondPart();
    const whole = part + 10;
    return finish(level, {
      kind: "bond-missing",
      caption: "Missing part",
      prompt: `${part} plus what equals ${whole}?`,
      equation: `${part} + ? = ${whole}`,
      bond: { whole, left: part, right: 10, hide: "right" },
      hintBond: { whole, left: part, right: 10, hide: null },
      facts: { a: part, b: 10, result: 10 },
      hint: `${whole} is ${part} and 10.`,
    }, random);
  }
  const whole = bags.bondWhole();
  const other = whole - 10;
  if (style === "ten-left") {
    return finish(level, {
      kind: "bond-missing",
      caption: "Missing part",
      prompt: `What plus 10 equals ${whole}?`,
      equation: `? + 10 = ${whole}`,
      bond: { whole, left: other, right: 10, hide: "left" },
      hintBond: { whole, left: other, right: 10, hide: null },
      facts: { a: other, b: 10, result: other },
      hint: `${whole} is ${other} and 10.`,
    }, random);
  }
  if (style === "whole") {
    return finish(level, {
      kind: "bond-missing",
      caption: "Missing part",
      prompt: `The whole is ${whole}. One part is 10. What is the other part?`,
      bond: { whole, left: 10, right: other, hide: "right" },
      hintBond: { whole, left: 10, right: other, hide: null },
      facts: { a: 10, b: other, result: other },
      hint: `${whole} is 10 and ${other}.`,
    }, random);
  }
  return finish(level, {
    kind: "bond-missing",
    caption: "Missing part",
    prompt: `10 plus what equals ${whole}?`,
    equation: `10 + ? = ${whole}`,
    bond: { whole, left: 10, right: other, hide: "right" },
    hintBond: { whole, left: 10, right: other, hide: null },
    facts: { a: 10, b: other, result: other },
    hint: `${whole} is 10 and ${other}.`,
  }, random);
}

function makeTen(level: LevelId, ask: "rest" | "sum", bags: Bags, random: () => number): Question {
  const pair = bags.make();
  const frames: FrameModel[] = [
    { filled: 10, arrive: pair.move },
    { filled: pair.rest },
  ];
  if (ask === "rest") {
    return finish(level, {
      kind: "make-ten-rest",
      caption: "Make a ten",
      prompt: `${pair.a} plus ${pair.b}. Make a ten. 10 plus what?`,
      equation: `${pair.a} + ${pair.b} = 10 + ?`,
      frames,
      facts: { a: pair.a, b: pair.b, result: pair.rest, move: pair.move, rest: pair.rest, sum: pair.sum },
      hint: `Move ${pair.move} to fill the ten. ${pair.rest} ${pair.rest === 1 ? "is" : "are"} left. ${pair.a} plus ${pair.b} equals 10 plus ${pair.rest}.`,
    }, random);
  }
  return finish(level, {
    kind: "make-ten-sum",
    caption: "Make a ten",
    prompt: `${pair.a} plus ${pair.b}. How many in all?`,
    equation: `${pair.a} + ${pair.b} = ?`,
    frames,
    facts: { a: pair.a, b: pair.b, result: pair.sum, move: pair.move, rest: pair.rest, sum: pair.sum },
    hint: `Move ${pair.move} to fill the ten. 10 plus ${pair.rest} is ${pair.sum}.`,
  }, random);
}

function doubleQuestion(level: LevelId, bags: Bags, random: () => number): Question {
  const n = bags.doubleN();
  const sum = n + n;
  return finish(level, {
    kind: "double",
    caption: "Double",
    prompt: `${n} plus ${n}. How many?`,
    equation: `${n} + ${n} = ?`,
    hintFrames: [{ filled: n }, { filled: n }],
    facts: { a: n, b: n, result: sum },
    hint: `${n} plus ${n} is ${sum}.`,
  }, random);
}

function nearDouble(level: LevelId, bags: Bags, random: () => number): Question {
  const low = bags.nearN();
  const high = low + 1;
  const flipped = bags.signPlus();
  const a = flipped ? high : low;
  const b = flipped ? low : high;
  const sum = low + high;
  return finish(level, {
    kind: "double-plus",
    caption: "Double plus one",
    prompt: `${a} plus ${b}. How many?`,
    equation: `${a} + ${b} = ?`,
    hintFrames: [{ filled: low }, { filled: high, arrive: 1 }],
    facts: { a, b, result: sum },
    hint: `${low} plus ${low} is ${low * 2}. One more is ${sum}.`,
  }, random);
}

function subtractFromTen(level: LevelId, bags: Bags, random: () => number): Question {
  const pair = bags.subFrom();
  const bridge = 10 - pair.sub;
  const result = pair.minuend - pair.sub;
  return finish(level, {
    kind: "sub-from-ten",
    caption: "Use the ten",
    prompt: `${pair.minuend} minus ${pair.sub}. How many?`,
    equation: `${pair.minuend} − ${pair.sub} = ?`,
    hintBond: { whole: pair.minuend, left: 10, right: pair.ones, hide: null },
    facts: { a: pair.minuend, b: pair.sub, result, ones: pair.ones },
    hint: `${pair.minuend} is 10 and ${pair.ones}. 10 minus ${pair.sub} is ${bridge}. ${bridge} plus ${pair.ones} is ${result}.`,
  }, random);
}

function subtractOnes(level: LevelId, bags: Bags, random: () => number): Question {
  const pair = bags.subOnes();
  const left = pair.ones - pair.sub;
  const result = pair.minuend - pair.sub;
  return finish(level, {
    kind: "sub-ones",
    caption: "Use the ten",
    prompt: `${pair.minuend} minus ${pair.sub}. How many?`,
    equation: `${pair.minuend} − ${pair.sub} = ?`,
    hintBond: { whole: pair.minuend, left: 10, right: pair.ones, hide: null },
    facts: { a: pair.minuend, b: pair.sub, result, ones: pair.ones },
    hint: `${pair.minuend} is 10 and ${pair.ones}. ${pair.ones} minus ${pair.sub} is ${left}. ${left} plus 10 is ${result}.`,
  }, random);
}

function signChoices(sign: "+" | "-", random: () => number): { choices: Choice[]; answerId: string } {
  const choices = shuffle([
    { id: "plus", label: "Plus", say: "plus" },
    { id: "minus", label: "Minus", say: "minus" },
  ], random);
  return { choices, answerId: sign === "+" ? "plus" : "minus" };
}

function signQuestion(level: LevelId, bags: Bags, random: () => number): Question {
  const plus = bags.signPlus();
  if (plus) {
    const pair = bags.plus();
    const result = pair.a + pair.b;
    const picked = signChoices("+", random);
    return finish(level, {
      kind: "pick-sign",
      caption: "Plus or minus",
      prompt: `What sign makes ${pair.a} and ${pair.b} equal ${result}?`,
      equation: `${pair.a} ? ${pair.b} = ${result}`,
      facts: { a: pair.a, b: pair.b, result, sign: "+" },
      hint: `${pair.a} plus ${pair.b} is ${result}. The sign is plus.`,
      choices: picked.choices,
      answerId: picked.answerId,
    }, random);
  }
  const pair = bags.minus();
  const result = pair.a - pair.b;
  const picked = signChoices("-", random);
  return finish(level, {
    kind: "pick-sign",
    caption: "Plus or minus",
    prompt: `What sign makes ${pair.a} and ${pair.b} equal ${result}?`,
    equation: `${pair.a} ? ${pair.b} = ${result}`,
    facts: { a: pair.a, b: pair.b, result, sign: "-" },
    hint: `${pair.a} minus ${pair.b} is ${result}. The sign is minus.`,
    choices: picked.choices,
    answerId: picked.answerId,
  }, random);
}

function wordQuestion(level: LevelId, bags: Bags, random: () => number): Question {
  const plus = bags.storyPlus();
  if (plus) {
    const pair = bags.addStory();
    const template = bags.addTemplate();
    const name = bags.name();
    const result = pair.a + pair.b;
    return finish(level, {
      kind: "word",
      caption: template.caption,
      prompt: template.text(name, pair.a, pair.b),
      hintBond: { whole: result, left: pair.a, right: pair.b, hide: null },
      facts: { a: pair.a, b: pair.b, result, sign: "+" },
      hint: `${pair.a} plus ${pair.b} is ${result}.`,
    }, random);
  }
  const pair = bags.takeStory();
  const template = bags.subTemplate();
  const name = bags.name();
  const result = pair.a - pair.b;
  return finish(level, {
    kind: "word",
    caption: template.caption,
    prompt: template.text(name, pair.a, pair.b),
    hintBond: { whole: pair.a, left: result, right: pair.b, hide: null },
    facts: { a: pair.a, b: pair.b, result, sign: "-" },
    hint: `${pair.a} minus ${pair.b} is ${result}.`,
  }, random);
}
