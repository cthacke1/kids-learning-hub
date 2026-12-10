import { HOME_ROW_IDS, STAGE_NAMES, type LessonScript, type StageName } from "./key-quest-words";

/** A lesson passes at this accuracy. There is no timer and no game over. */
export const PASS_ACCURACY = 0.9;

/** A calm pace, in words per minute, that earns one extra star on a passed round. */
export const STEADY_WPM = 8;

/** Above this, the round was too short to call the pace steady. */
export const STEADY_WPM_MAX = 80;

/** Best WPM is recorded only after this many correct characters in a passed round. */
export const WPM_SAMPLE = 8;

export type LessonMark = {
  /** Next stage index. Equal to the stage count once every stage has passed. */
  stage: number;
  passed: boolean;
};

/**
 * Saved per kid. Counts and totals only: no keystroke log.
 * tricky maps a key id to how many times that key was missed.
 */
export type KeyQuestState = {
  v: 1;
  lessons: Record<string, LessonMark>;
  stars: number;
  bestWpm: number;
  correct: number;
  wrong: number;
  tricky: Record<string, number>;
  perfect: number;
};

export type RoundInput = {
  lessonId: string;
  stageIndex: number;
  stageCount: number;
  correct: number;
  wrong: number;
  elapsedMs: number;
  misses: Record<string, number>;
  practice?: boolean;
};

export type RoundResult = {
  state: KeyQuestState;
  accuracy: number;
  wpm: number;
  stars: number;
  passed: boolean;
  perfect: boolean;
};

const LESSON_ID = /^[a-z0-9-]{1,40}$/;
const TRICKY_ID = /^(?:[a-z0-9;,.'?!/]|shift|space)$/;

const IGNORED_KEYS = new Set([
  "Shift",
  "Control",
  "Alt",
  "Meta",
  "CapsLock",
  "Tab",
  "Escape",
  "Enter",
  "Backspace",
  "ArrowUp",
  "ArrowDown",
  "ArrowLeft",
  "ArrowRight",
  "Dead",
  "Unidentified",
  "ContextMenu",
  "Insert",
  "Delete",
  "Home",
  "End",
  "PageUp",
  "PageDown",
]);

export function emptyKeyState(): KeyQuestState {
  return { v: 1, lessons: {}, stars: 0, bestWpm: 0, correct: 0, wrong: 0, tricky: {}, perfect: 0 };
}

function clampCount(value: unknown, max = 1_000_000): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return 0;
  return Math.min(max, Math.floor(value));
}

export function parseKeyState(value: unknown): KeyQuestState {
  if (!value || typeof value !== "object" || Array.isArray(value)) return emptyKeyState();
  const raw = value as Record<string, unknown>;
  if (raw.v !== 1) return emptyKeyState();
  const state = emptyKeyState();
  state.stars = clampCount(raw.stars);
  state.bestWpm = clampCount(raw.bestWpm, 400);
  state.correct = clampCount(raw.correct);
  state.wrong = clampCount(raw.wrong);
  state.perfect = clampCount(raw.perfect);
  if (raw.lessons && typeof raw.lessons === "object" && !Array.isArray(raw.lessons)) {
    for (const [id, mark] of Object.entries(raw.lessons as Record<string, unknown>)) {
      if (!LESSON_ID.test(id) || !mark || typeof mark !== "object" || Array.isArray(mark)) continue;
      const row = mark as Record<string, unknown>;
      const stage = clampCount(row.stage, STAGE_NAMES.length);
      state.lessons[id] = { stage, passed: row.passed === true && stage >= STAGE_NAMES.length };
    }
  }
  if (raw.tricky && typeof raw.tricky === "object" && !Array.isArray(raw.tricky)) {
    for (const [id, count] of Object.entries(raw.tricky as Record<string, unknown>)) {
      if (!TRICKY_ID.test(id)) continue;
      const n = clampCount(count, 10_000);
      if (n > 0) state.tricky[id] = n;
    }
  }
  return state;
}

export function accuracyOf(correct: number, wrong: number): number {
  if (!Number.isFinite(correct) || !Number.isFinite(wrong)) return 0;
  const good = Math.max(0, correct);
  const bad = Math.max(0, wrong);
  const total = good + bad;
  if (total <= 0) return 0;
  return good / total;
}

/** Whole-number percent that reaches 90 only when accuracy actually passes. */
export function accuracyPercent(accuracy: number): number {
  if (!Number.isFinite(accuracy) || accuracy <= 0) return 0;
  if (accuracy >= 1) return 100;
  return Math.floor(accuracy * 100);
}

/**
 * Standard words per minute: five characters count as one word.
 * Uses correct characters only. A zero or missing clock returns 0.
 */
export function wordsPerMinute(correctChars: number, elapsedMs: number): number {
  if (!Number.isFinite(correctChars) || !Number.isFinite(elapsedMs)) return 0;
  if (correctChars <= 0 || elapsedMs <= 0) return 0;
  const wpm = (correctChars / 5) / (elapsedMs / 60_000);
  if (!Number.isFinite(wpm) || wpm <= 0) return 0;
  return Math.min(400, Math.round(wpm));
}

export function passedRound(correct: number, wrong: number): boolean {
  if (correct + wrong <= 0) return false;
  return accuracyOf(correct, wrong) >= PASS_ACCURACY;
}

export function steadyBonus(accuracy: number, wpm: number): boolean {
  return accuracy >= PASS_ACCURACY && wpm >= STEADY_WPM && wpm <= STEADY_WPM_MAX;
}

export function starsForRound(accuracy: number, wpm: number): number {
  if (!Number.isFinite(accuracy) || accuracy < 0) return 0;
  let stars = 0;
  if (accuracy >= 0.98) stars = 3;
  else if (accuracy >= PASS_ACCURACY) stars = 2;
  else if (accuracy >= 0.5) stars = 1;
  if (steadyBonus(accuracy, wpm)) stars += 1;
  return stars;
}

export function isUnlocked(state: KeyQuestState, lessonIds: string[], index: number): boolean {
  if (index < 0 || index >= lessonIds.length) return false;
  for (let i = 0; i < index; i += 1) {
    if (!state.lessons[lessonIds[i]]?.passed) return false;
  }
  return true;
}

export function currentLessonIndex(state: KeyQuestState, lessonIds: string[]): number {
  const next = lessonIds.findIndex((id, index) => isUnlocked(state, lessonIds, index) && !state.lessons[id]?.passed);
  if (next >= 0) return next;
  return Math.max(0, lessonIds.length - 1);
}

export function lessonsPassed(state: KeyQuestState, lessonIds: string[]): number {
  return lessonIds.filter((id) => state.lessons[id]?.passed).length;
}

export function stageToPlay(mark: LessonMark | undefined, stageCount: number): number {
  if (stageCount <= 0) return 0;
  if (!mark) return 0;
  if (mark.passed) return stageCount - 1;
  return Math.max(0, Math.min(stageCount - 1, mark.stage));
}

export type KeyAction = "correct" | "wrong" | "ignore";

export function takeKey(
  expected: string,
  key: string,
  mods: { ctrl?: boolean; meta?: boolean; alt?: boolean; repeat?: boolean } = {},
): KeyAction {
  if (mods.repeat || mods.ctrl || mods.meta || mods.alt) return "ignore";
  if (IGNORED_KEYS.has(key)) return "ignore";
  if (key === expected) return "correct";
  if (key.length !== 1) return "ignore";
  return "wrong";
}

function shiftMiss(expected: string, pressed: string): boolean {
  if (expected === pressed) return false;
  if (/^[a-z]$/i.test(expected) && expected.toLowerCase() === pressed.toLowerCase()) return true;
  if (expected === "!" && pressed === "1") return true;
  if (expected === "?" && pressed === "/") return true;
  return false;
}

/** The key to practice after a miss: the one that was asked for, or Shift when only the modifier was missed. */
export function missId(expected: string, pressed: string): string | null {
  if (shiftMiss(expected, pressed)) return "shift";
  if (expected === " ") return "space";
  if (/^[a-z]$/i.test(expected)) return expected.toLowerCase();
  if (/^[;,.'?!/]$/.test(expected)) return expected;
  return null;
}

export function trickyKeys(counts: Record<string, number>, limit = 4): string[] {
  return Object.entries(counts)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, Math.max(0, limit))
    .map(([key]) => key);
}

export function trickyLines(keys: string[], bank: string[]): string[] {
  const focus = keys.filter((key) => key !== "shift" && key !== "space").slice(0, 4);
  const lines: string[] = [];
  if (keys.includes("shift")) {
    lines.push("F f J j");
    lines.push("Dad had a flag");
  }
  if (focus.length) {
    lines.push([...focus, ...focus].join(" "));
    lines.push(focus.map((key) => `${key}${key}`).join(" "));
    for (const line of bank) {
      if (lines.length >= 4) break;
      const lower = line.toLowerCase();
      if (!focus.some((key) => lower.includes(key.toLowerCase()))) continue;
      if (!lines.includes(line)) lines.push(line);
    }
  }
  if (lines.length === 0) lines.push("a a a a");
  return lines.slice(0, 4);
}

function addMisses(base: Record<string, number>, extra: Record<string, number>): Record<string, number> {
  const tricky = { ...base };
  for (const [key, count] of Object.entries(extra)) {
    if (!TRICKY_ID.test(key)) continue;
    const n = clampCount(count, 10_000);
    if (n <= 0) continue;
    tricky[key] = Math.min(10_000, (tricky[key] ?? 0) + n);
  }
  return tricky;
}

export function applyRound(state: KeyQuestState, input: RoundInput): RoundResult {
  const accuracy = accuracyOf(input.correct, input.wrong);
  const wpm = wordsPerMinute(input.correct, input.elapsedMs);
  const stars = starsForRound(accuracy, wpm);
  const passed = passedRound(input.correct, input.wrong);
  const perfect = passed && input.wrong === 0 && input.correct > 0;
  const lessons = { ...state.lessons };
  if (passed && !input.practice && LESSON_ID.test(input.lessonId)) {
    const mark = lessons[input.lessonId] ?? { stage: 0, passed: false };
    if (!mark.passed && input.stageIndex === mark.stage) {
      const stage = Math.min(input.stageCount, input.stageIndex + 1);
      lessons[input.lessonId] = { stage, passed: stage >= input.stageCount };
    }
  }
  const sampleOk = passed && input.correct >= WPM_SAMPLE;
  const bestWpm = sampleOk ? Math.max(state.bestWpm, wpm) : state.bestWpm;
  return {
    state: {
      v: 1,
      lessons,
      stars: state.stars + stars,
      bestWpm,
      correct: state.correct + Math.max(0, Math.floor(input.correct)),
      wrong: state.wrong + Math.max(0, Math.floor(input.wrong)),
      tricky: addMisses(state.tricky, input.misses),
      perfect: state.perfect + (perfect ? 1 : 0),
    },
    accuracy,
    wpm,
    stars,
    passed,
    perfect,
  };
}

export function badgeLabels(state: KeyQuestState, lessonIds: string[] = []): string[] {
  const labels: string[] = [];
  const passed = new Set(lessonIds.filter((id) => state.lessons[id]?.passed));
  if (HOME_ROW_IDS.every((id) => passed.has(id))) labels.push("Home Row Hero");
  if (state.bestWpm >= 10) labels.push("10 WPM");
  if (state.bestWpm >= 20) labels.push("20 WPM");
  if (state.perfect >= 1) labels.push("Perfect round");
  if (passed.has("capitals")) labels.push("Shift Star");
  if (passed.has("marks")) labels.push("Mark Maker");
  if (lessonIds.length > 0 && lessonIds.every((id) => passed.has(id))) labels.push("Quest Complete");
  return labels;
}

export function keyLabel(id: string): string {
  if (id === "shift") return "shift";
  if (id === "space") return "space";
  if (id === ";") return "semicolon";
  if (id === "'") return "apostrophe";
  if (id === ".") return "period";
  if (id === ",") return "comma";
  if (id === "?") return "question mark";
  if (id === "!") return "exclamation";
  if (id === "/") return "slash";
  return id.toUpperCase();
}

export function grownupFacts(state: KeyQuestState, catalog: { id: string; title: string }[]): string[] {
  const ids = catalog.map((lesson) => lesson.id);
  const index = currentLessonIndex(state, ids);
  const title = catalog[index]?.title ?? "Home bumps";
  const done = ids.length > 0 && ids.every((id) => state.lessons[id]?.passed);
  const attempts = state.correct + state.wrong;
  const tricky = trickyKeys(state.tricky, 3).map(keyLabel);
  return [
    done ? `Current lesson: ${title} (all passed)` : `Current lesson: ${title}`,
    state.bestWpm > 0 ? `Best speed: ${state.bestWpm} WPM` : "Best speed: not yet",
    attempts === 0 ? "Accuracy: not yet" : `Accuracy: ${accuracyPercent(accuracyOf(state.correct, state.wrong))}%`,
    tricky.length ? `Tricky keys: ${tricky.join(", ")}` : "Tricky keys: none yet",
  ];
}

export function progressPayload(state: KeyQuestState, lessonIds: string[]): {
  level: number;
  score: number;
  badges: string[];
  state: KeyQuestState;
} {
  return {
    level: lessonsPassed(state, lessonIds),
    score: state.stars,
    badges: badgeLabels(state, lessonIds),
    state,
  };
}

export type PointerFlags = { coarse: boolean; fine: boolean; hover: boolean };

export function needsKeyboard(flags: PointerFlags): boolean {
  return flags.coarse && !flags.fine && !flags.hover;
}

export function allowedChars(catalog: LessonScript[], index: number): Set<string> {
  const chars = new Set<string>([" "]);
  const shiftAt = catalog.findIndex((lesson) => lesson.fresh.includes("shift"));
  for (let i = 0; i <= index && i < catalog.length; i += 1) {
    for (const key of catalog[i].fresh) {
      if (key === "shift") continue;
      chars.add(key);
    }
  }
  if (shiftAt >= 0 && index >= shiftAt) {
    for (const ch of [...chars]) {
      if (/^[a-z]$/.test(ch)) chars.add(ch.toUpperCase());
    }
  }
  return chars;
}

export function lessonAllows(catalog: LessonScript[], index: number, text: string): boolean {
  const allowed = allowedChars(catalog, index);
  for (const ch of text) if (!allowed.has(ch)) return false;
  return text.length > 0;
}

export function wordBank(catalog: LessonScript[], throughIndex: number): string[] {
  const bank: string[] = [];
  for (let i = 0; i <= throughIndex && i < catalog.length; i += 1) {
    const lesson = catalog[i];
    bank.push(...lesson.words, ...lesson.sentences, ...lesson.extra);
  }
  return bank;
}

export function stageName(index: number): StageName {
  return STAGE_NAMES[Math.max(0, Math.min(STAGE_NAMES.length - 1, index))] ?? "keys";
}
