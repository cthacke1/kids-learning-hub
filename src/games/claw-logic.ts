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
 * Depth playfield. 0 is the back wall of the cabinet. 100 is the glass
 * closest to the player. Up on the screen moves toward the back.
 */
export const CLAW_Z_MIN = 12;
export const CLAW_Z_MAX = 88;
export const CLAW_Z_START = 50;
export const CLAW_Z_STEP = 8;

/**
 * How the cabinet is drawn, in percent of the glass.
 * The pointer uses the same numbers so the shadow sits under a finger.
 */
export const CABINET = {
  center: 45,
  spanFar: 36,
  spanNear: 84,
  floorFar: 42,
  floorNear: 88,
  gantryFar: 5,
  gantryNear: 29,
} as const;

export function projectClaw(x: number, z: number): {
  left: number;
  floorTop: number;
  gantryTop: number;
  depth: number;
  span: number;
} {
  const spanZ = CLAW_Z_MAX - CLAW_Z_MIN;
  const depth = spanZ > 0 ? Math.max(0, Math.min(1, (z - CLAW_Z_MIN) / spanZ)) : 0;
  const span = CABINET.spanFar + depth * (CABINET.spanNear - CABINET.spanFar);
  return {
    left: CABINET.center + ((x - 50) / 50) * (span / 2),
    floorTop: CABINET.floorFar + depth * (CABINET.floorNear - CABINET.floorFar),
    gantryTop: CABINET.gantryFar + depth * (CABINET.gantryNear - CABINET.gantryFar),
    depth,
    span,
  };
}

/** Glass percents (0–100) to a playfield point. The shadow lands on that glass point. */
export function clawFromGlass(percentX: number, percentY: number): { x: number; z: number } {
  if (!Number.isFinite(percentX) || !Number.isFinite(percentY)) {
    return { x: CLAW_START, z: CLAW_Z_START };
  }
  const spanY = CABINET.floorNear - CABINET.floorFar;
  const depth = spanY > 0 ? Math.max(0, Math.min(1, (percentY - CABINET.floorFar) / spanY)) : 0;
  const span = CABINET.spanFar + depth * (CABINET.spanNear - CABINET.spanFar);
  const half = span / 2;
  const x = half > 0 ? 50 + ((percentX - CABINET.center) / half) * 50 : CLAW_START;
  const z = CLAW_Z_MIN + depth * (CLAW_Z_MAX - CLAW_Z_MIN);
  return { x: clampClaw(x), z: clampDepth(z) };
}

/**
 * How close the claw must be to a prize, in playfield percent, to touch it.
 * Lining up inside this window is what makes a grab possible.
 */
export const GRAB_REACH = 8;

/**
 * Depth is a wider window than left/right. A child can be a few steps
 * off forward or back and still touch the prize. The hold chance stays
 * low either way, so aiming helps a little and two misses still force a win.
 */
export const DEPTH_REACH = 24;

export type PlacedPrize = { id: string; x: number; z: number };

export type GrabKind = "hold" | "pity" | "slip" | "air";

export type GrabResult = {
  won: boolean;
  prizeId: string | null;
  /** Where the claw finishes. A pity win eases onto the prize. */
  clawX: number;
  clawZ: number;
  kind: GrabKind;
};

const PRIZE_SLOTS: ReadonlyArray<{ x: number; z: number }> = [
  { x: 30, z: 22 },
  { x: 52, z: 30 },
  { x: 72, z: 20 },
  { x: 26, z: 50 },
  { x: 48, z: 58 },
  { x: 70, z: 48 },
  { x: 40, z: 78 },
];

export function clampClaw(x: number): number {
  if (!Number.isFinite(x)) return CLAW_START;
  return Math.max(CLAW_MIN, Math.min(CLAW_MAX, Math.round(x)));
}

export function clampDepth(z: number): number {
  if (!Number.isFinite(z)) return CLAW_Z_START;
  return Math.max(CLAW_Z_MIN, Math.min(CLAW_Z_MAX, Math.round(z)));
}

export function moveClaw(x: number, direction: -1 | 1): number {
  return clampClaw(x + direction * CLAW_STEP);
}

/** -1 moves toward the back wall. 1 moves toward the player. */
export function moveDepth(z: number, direction: -1 | 1): number {
  return clampDepth(z + direction * CLAW_Z_STEP);
}

export function clawXFromPointer(clientX: number, left: number, width: number): number {
  if (!(width > 0) || !Number.isFinite(clientX)) return CLAW_START;
  return clampClaw(((clientX - left) / width) * 100);
}

/** Top of the glass is the back of the cabinet. The bottom is closest. */
export function clawZFromPointer(clientY: number, top: number, height: number): number {
  if (!(height > 0) || !Number.isFinite(clientY) || !Number.isFinite(top)) return CLAW_Z_START;
  const ratio = (clientY - top) / height;
  if (!Number.isFinite(ratio)) return CLAW_Z_START;
  return clampDepth(CLAW_Z_MIN + ratio * (CLAW_Z_MAX - CLAW_Z_MIN));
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
 * In two dimensions, `distance` is the rim of an ellipse: left/right uses
 * GRAB_REACH and forward/back uses the wider DEPTH_REACH.
 */
export function holdChance(distance: number): number {
  if (!Number.isFinite(distance) || distance < 0 || distance > GRAB_REACH) return 0;
  const closeness = 1 - distance / GRAB_REACH;
  return 0.02 + closeness * closeness * 0.055;
}

function depthOf(prizeZ: number | undefined, clawZ: number | undefined): number | null {
  if (prizeZ == null || clawZ == null) return null;
  if (!Number.isFinite(prizeZ) || !Number.isFinite(clawZ)) return null;
  return Math.abs(prizeZ - clawZ);
}

/** 0 at the prize, 1 on the rim of the grab ellipse, above 1 is a miss. */
function aimRatio(dx: number, dz: number | null): number {
  if (dz == null) return dx / GRAB_REACH;
  const nx = dx / GRAB_REACH;
  const nz = dz / DEPTH_REACH;
  return Math.hypot(nx, nz);
}

function nearestPrize(
  prizes: readonly { id: string; x: number; z?: number }[],
  clawX: number,
  clawZ: number | undefined,
): { id: string; x: number; z?: number } | null {
  let best: { id: string; x: number; z?: number } | null = null;
  let bestRatio = Infinity;
  for (const prize of prizes) {
    const ratio = aimRatio(Math.abs(prize.x - clawX), depthOf(prize.z, clawZ));
    if (ratio < bestRatio) {
      best = prize;
      bestRatio = ratio;
    }
  }
  return best;
}

export function decideGrab(input: {
  clawX: number;
  clawZ?: number;
  prizes: readonly { id: string; x: number; z?: number }[];
  consecutiveMisses: number;
  random: () => number;
}): GrabResult {
  const clawX = clampClaw(input.clawX);
  const clawZ = input.clawZ == null ? undefined : clampDepth(input.clawZ);
  const restingZ = clawZ ?? CLAW_Z_START;
  const nearest = nearestPrize(input.prizes, clawX, clawZ);
  if (input.consecutiveMisses >= 2 && nearest) {
    return {
      won: true,
      prizeId: nearest.id,
      clawX: clampClaw(nearest.x),
      clawZ: nearest.z == null ? restingZ : clampDepth(nearest.z),
      kind: "pity",
    };
  }
  if (!nearest) {
    return { won: false, prizeId: null, clawX, clawZ: restingZ, kind: "air" };
  }
  const dx = Math.abs(nearest.x - clawX);
  const ratio = aimRatio(dx, depthOf(nearest.z, clawZ));
  if (ratio > 1) {
    return { won: false, prizeId: null, clawX, clawZ: restingZ, kind: "air" };
  }
  const distance = ratio * GRAB_REACH;
  const bumped = holdChance(distance) + (input.consecutiveMisses >= 1 ? 0.04 : 0);
  if (input.random() < bumped) {
    return {
      won: true,
      prizeId: nearest.id,
      clawX: clampClaw(nearest.x),
      clawZ: nearest.z == null ? restingZ : clampDepth(nearest.z),
      kind: "hold",
    };
  }
  return { won: false, prizeId: nearest.id, clawX, clawZ: restingZ, kind: "slip" };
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

/** Seven prizes spread across the cabinet floor. Shinies are loaded less often. */
export function placePrizes(random: () => number): PlacedPrize[] {
  return takeWeighted(PRIZES, PRIZE_SLOTS.length, random).map((prize, index) => {
    const slot = PRIZE_SLOTS[index] ?? { x: CLAW_START, z: CLAW_Z_START };
    const x = Math.round(slot.x + (random() - 0.5) * 8);
    const z = Math.round(slot.z + (random() - 0.5) * 10);
    return {
      id: prize.id,
      x: Math.max(16, Math.min(84, x)),
      z: Math.max(CLAW_Z_MIN, Math.min(CLAW_Z_MAX, z)),
    };
  });
}
