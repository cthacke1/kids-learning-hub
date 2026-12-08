export type SkillId = "context-clue" | "text-evidence" | "text-sort" | "compare" | "two-details";

export const SKILL_LABELS: Record<SkillId, string> = {
  "context-clue": "Context clues",
  "text-evidence": "Text evidence",
  "text-sort": "Check the text",
  compare: "Alike or different",
  "two-details": "Details from both",
};

export type ItemMark = {
  tries: number;
  first: boolean;
  review: boolean;
};

export type SkillStats = {
  n: number;
  first: number;
};

export type ReadingState = {
  v: 1;
  items: Record<string, ItemMark>;
  skills: Partial<Record<SkillId, SkillStats>>;
  stars: number;
  sessions: number;
  perfect: number;
};

export type PoolItem = {
  id: string;
  review: boolean;
  seen: boolean;
};

const SKILLS = new Set<SkillId>(["context-clue", "text-evidence", "text-sort", "compare", "two-details"]);
const ITEM_ID = /^[a-z0-9#-]{1,80}$/;

export function emptyState(): ReadingState {
  return { v: 1, items: {}, skills: {}, stars: 0, sessions: 0, perfect: 0 };
}

function clampCount(value: unknown, max: number): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return 0;
  return Math.min(max, Math.floor(value));
}

export function parseState(value: unknown): ReadingState {
  if (!value || typeof value !== "object" || Array.isArray(value)) return emptyState();
  const raw = value as Record<string, unknown>;
  if (raw.v !== 1) return emptyState();
  const state = emptyState();
  state.stars = clampCount(raw.stars, 1_000_000);
  state.sessions = clampCount(raw.sessions, 1_000_000);
  state.perfect = clampCount(raw.perfect, 1_000_000);
  if (raw.items && typeof raw.items === "object" && !Array.isArray(raw.items)) {
    for (const [id, mark] of Object.entries(raw.items as Record<string, unknown>)) {
      if (!ITEM_ID.test(id) || !mark || typeof mark !== "object" || Array.isArray(mark)) continue;
      const row = mark as Record<string, unknown>;
      const tries = clampCount(row.tries, 1_000_000);
      state.items[id] = {
        tries: tries > 0 ? tries : 1,
        first: row.first === true,
        review: row.review === true,
      };
    }
  }
  if (raw.skills && typeof raw.skills === "object" && !Array.isArray(raw.skills)) {
    for (const [name, stats] of Object.entries(raw.skills as Record<string, unknown>)) {
      if (!SKILLS.has(name as SkillId) || !stats || typeof stats !== "object" || Array.isArray(stats)) continue;
      const row = stats as Record<string, unknown>;
      const n = clampCount(row.n, 1_000_000);
      const first = Math.min(n, clampCount(row.first, 1_000_000));
      state.skills[name as SkillId] = { n, first };
    }
  }
  return state;
}

export function markItem(
  state: ReadingState,
  opts: { id: string; skill: SkillId; success: boolean; stars: number; review?: boolean },
): ReadingState {
  const prev = state.items[opts.id];
  const skills: ReadingState["skills"] = { ...state.skills };
  if (!prev) {
    const current = skills[opts.skill] ?? { n: 0, first: 0 };
    skills[opts.skill] = { n: current.n + 1, first: current.first + (opts.success ? 1 : 0) };
  }
  const added = Number.isFinite(opts.stars) && opts.stars > 0 ? Math.floor(opts.stars) : 0;
  return {
    ...state,
    stars: state.stars + added,
    skills,
    items: {
      ...state.items,
      [opts.id]: {
        tries: (prev?.tries ?? 0) + 1,
        first: prev ? prev.first : opts.success,
        review: opts.review ?? !opts.success,
      },
    },
  };
}

export function starsFor(prev: ItemMark | undefined, success: boolean, firstTryStars: number): number {
  if (!prev) return success ? firstTryStars : 0;
  if (prev.review && success) return 1;
  return 0;
}

export function finishSession(state: ReadingState, perfect: boolean): ReadingState {
  return {
    ...state,
    sessions: state.sessions + 1,
    perfect: state.perfect + (perfect ? 1 : 0),
  };
}

function shuffle<T>(list: T[], random: () => number): T[] {
  const next = list.slice();
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const swap = next[i];
    next[i] = next[j];
    next[j] = swap;
  }
  return next;
}

export function pickSession(pool: PoolItem[], count: number, random: () => number = Math.random): string[] {
  const byId = new Map<string, PoolItem>();
  for (const item of pool) if (!byId.has(item.id)) byId.set(item.id, item);
  const items = [...byId.values()];
  const review = shuffle(items.filter((item) => item.review), random);
  const fresh = shuffle(items.filter((item) => !item.seen && !item.review), random);
  const rest = shuffle(items.filter((item) => item.seen && !item.review), random);
  return [...review, ...fresh, ...rest].slice(0, Math.max(0, count)).map((item) => item.id);
}

export function countMastered(pool: PoolItem[]): number {
  return pool.filter((item) => item.seen && !item.review).length;
}

export function skillLine(state: ReadingState, skill: SkillId): string {
  const stats = state.skills[skill];
  const label = SKILL_LABELS[skill];
  if (!stats || stats.n === 0) return `${label}: not yet`;
  return `${label}: ${stats.first} of ${stats.n} on the first try`;
}

export function gradeLines(selected: number[], proof: number[]): "empty" | "exact" | "extra" | "missing" {
  if (selected.length === 0) return "empty";
  const want = new Set(proof);
  const extra = selected.some((index) => !want.has(index));
  const missing = proof.some((index) => !selected.includes(index));
  if (!extra && !missing) return "exact";
  if (extra) return "extra";
  return "missing";
}

export function firstExtra(selected: number[], proof: number[]): number | null {
  const want = new Set(proof);
  for (const index of selected) if (!want.has(index)) return index;
  return null;
}

export function sortMiss(correct: "p1" | "p2" | "both" | "neither", picked: "p1" | "p2" | "both" | "neither", reveal: boolean): string {
  if (!reveal) {
    if (correct === "neither") {
      return "Can you point to that idea in Passage 1 or Passage 2? If you cannot find it, it is not in the text.";
    }
    if (picked === "neither") return "Try the passages again. That idea is written in one of them.";
    if (correct === "both") return "You may have found it once. Both means it has to be in each passage.";
    if (picked === "both") return "Both means the idea is in each passage. Check whether the other passage really says it.";
    return "That idea is in the other passage. Read that one again.";
  }
  if (correct === "neither") return "That idea is not in either passage. A sentence can sound possible and still not be in the text.";
  if (correct === "both") return "Both passages say this. One passage is not enough for Both.";
  if (correct === "p1") return "This idea is in Passage 1.";
  return "This idea is in Passage 2.";
}

export function proofBadgeLabels(state: ReadingState): string[] {
  const labels: string[] = [];
  if ((state.skills["context-clue"]?.first ?? 0) >= 1) labels.push("First clue");
  if ((state.skills["text-evidence"]?.first ?? 0) >= 4) labels.push("Proof finder");
  if (state.perfect >= 1) labels.push("Careful reader");
  if (state.stars >= 10) labels.push("Star reader");
  return labels;
}

export function twinBadgeLabels(state: ReadingState, neitherFirst: number): string[] {
  const labels: string[] = [];
  if ((state.skills["text-sort"]?.first ?? 0) >= 3) labels.push("Text checker");
  if (neitherFirst >= 2) labels.push("Not in the text");
  if ((state.skills.compare?.first ?? 0) >= 1) labels.push("Alike or different");
  if ((state.skills["two-details"]?.first ?? 0) >= 1) labels.push("Both sides");
  if (state.stars >= 8) labels.push("Twin star");
  return labels;
}

export function neitherFirstCount(state: ReadingState, ids: string[]): number {
  return ids.filter((id) => state.items[id]?.first).length;
}

export function formatAccuracy(stats: SkillStats | undefined): string {
  if (!stats || stats.n === 0) return "Not yet";
  return `${stats.first} of ${stats.n}`;
}
