import { isPrizeId, prizeById, PRIZES } from "./claw-prizes";
import type { StoryState } from "./story-logic";

/** Seconds the player can steer before the claw drops on its own. */
export const CLAW_SECONDS = 20;

/** Horizontal playfield, as a percent of the glass. */
export const CLAW_MIN = 8;
export const CLAW_MAX = 92;
export const CLAW_START = 50;
/** One arrow tap or nudge button, in playfield percent. */
export const CLAW_STEP = 8;
/**
 * How close the claw must be to a prize, in playfield percent, to touch it.
 * Lining up inside this window is what makes a grab possible.
 */
export const GRAB_REACH = 8;

export type PlacedPrize = { id: string; x: number };

export type GrabKind = "hold" | "pity" | "slip" | "air";

export type GrabResult = {
  won: boolean;
  prizeId: string | null;
  /** Where the claw finishes. A pity win eases onto the prize. */
  clawX: number;
  kind: GrabKind;
};

const PRIZE_SLOTS = [30, 38, 46, 52, 58, 66, 74];

export function clampClaw(x: number): number {
  if (!Number.isFinite(x)) return CLAW_START;
  return Math.max(CLAW_MIN, Math.min(CLAW_MAX, Math.round(x)));
}

export function moveClaw(x: number, direction: -1 | 1): number {
  return clampClaw(x + direction * CLAW_STEP);
}

export function clawXFromPointer(clientX: number, left: number, width: number): number {
  if (!(width > 0) || !Number.isFinite(clientX)) return CLAW_START;
  return clampClaw(((clientX - left) / width) * 100);
}

export function secondsRemaining(elapsedMs: number, limitMs = CLAW_SECONDS * 1000): number {
  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) return CLAW_SECONDS;
  const left = limitMs - elapsedMs;
  if (left <= 0) return 0;
  return Math.ceil(left / 1000);
}

export function clawTimeUp(elapsedMs: number, limitMs = CLAW_SECONDS * 1000): boolean {
  return Number.isFinite(elapsedMs) && elapsedMs >= limitMs;
}

/**
 * Chance a touched prize stays in the claw, before the pity rule.
 * Dead center is a little under 1 in 10. The edge of reach is much lower.
 * A miss outside reach is 0. After two misses the next try is a sure win,
 * so a player who lines up still finishes near one win in three, and a
 * player who never lines up wins on every third try.
 */
export function holdChance(distance: number): number {
  if (!Number.isFinite(distance) || distance < 0 || distance > GRAB_REACH) return 0;
  const closeness = 1 - distance / GRAB_REACH;
  return 0.02 + closeness * closeness * 0.055;
}

function nearestPrize(prizes: readonly { id: string; x: number }[], clawX: number): { id: string; x: number } | null {
  let best: { id: string; x: number } | null = null;
  let bestDistance = Infinity;
  for (const prize of prizes) {
    const distance = Math.abs(prize.x - clawX);
    if (distance < bestDistance) {
      best = prize;
      bestDistance = distance;
    }
  }
  return best;
}

export function decideGrab(input: {
  clawX: number;
  prizes: readonly { id: string; x: number }[];
  consecutiveMisses: number;
  random: () => number;
}): GrabResult {
  const clawX = clampClaw(input.clawX);
  const nearest = nearestPrize(input.prizes, clawX);
  if (input.consecutiveMisses >= 2 && nearest) {
    return { won: true, prizeId: nearest.id, clawX: nearest.x, kind: "pity" };
  }
  if (!nearest || Math.abs(nearest.x - clawX) > GRAB_REACH) {
    return { won: false, prizeId: null, clawX, kind: "air" };
  }
  const distance = Math.abs(nearest.x - clawX);
  const bumped = holdChance(distance) + (input.consecutiveMisses >= 1 ? 0.04 : 0);
  if (input.random() < bumped) {
    return { won: true, prizeId: nearest.id, clawX: nearest.x, kind: "hold" };
  }
  return { won: false, prizeId: nearest.id, clawX, kind: "slip" };
}

export function grabSpeech(result: GrabResult): string {
  if (result.won && result.prizeId) {
    const prize = prizeById(result.prizeId);
    return prize ? `You won ${prize.name}!` : "You won a prize!";
  }
  if (result.kind === "air") return "So close! Line the claw up on a prize.";
  return "So close! It wiggled away.";
}

export function applyGrab(state: StoryState, result: GrabResult): StoryState {
  if (result.won && result.prizeId && isPrizeId(result.prizeId)) {
    const count = Math.min(99, (state.prizes[result.prizeId] ?? 0) + 1);
    return {
      ...state,
      prizes: { ...state.prizes, [result.prizeId]: count },
      clawMisses: 0,
    };
  }
  return { ...state, clawMisses: Math.min(2, state.clawMisses + 1) };
}

export function totalPrizes(state: StoryState): number {
  return Object.values(state.prizes).reduce((sum, count) => sum + count, 0);
}

function takeWeighted<T extends { weight: number }>(items: readonly T[], count: number, random: () => number): T[] {
  const pool = items.slice();
  const picked: T[] = [];
  while (picked.length < count && pool.length > 0) {
    const total = pool.reduce((sum, item) => sum + item.weight, 0);
    let roll = random() * total;
    let index = pool.length - 1;
    for (let i = 0; i < pool.length; i += 1) {
      roll -= pool[i].weight;
      if (roll < 0) {
        index = i;
        break;
      }
    }
    const next = pool.splice(index, 1)[0];
    if (next) picked.push(next);
  }
  return picked;
}

/** Seven prizes spread across the glass. Shinies are loaded less often. */
export function placePrizes(random: () => number): PlacedPrize[] {
  return takeWeighted(PRIZES, PRIZE_SLOTS.length, random).map((prize, index) => {
    const wobble = Math.round((random() - 0.5) * 6);
    const slot = PRIZE_SLOTS[index] ?? CLAW_START;
    return { id: prize.id, x: Math.max(12, Math.min(90, slot + wobble)) };
  });
}
