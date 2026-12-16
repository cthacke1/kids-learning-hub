/** Ten Racer drive: one short lap, auto-accelerate, three rivals. Pure rules, no DOM. */

import type { BodyKind } from "./ten-racer-car";
import type { CarStyle, PerfLevels } from "./ten-racer-logic";

export const SEGMENT_M = 8;
export const COUNTDOWN_S = 3.6;
const BOOST_S = 2.4;
const BOOST_GAP_S = 9.5;
const BOOST_ADD = 4.4;
const GRIP_PENALTY = 0.58;

type Span = { length: number; curve: number; hill: number };

/** Curves and hills. Curve and hill are about -1 to 1, eased inside each span. */
const SPANS: readonly Span[] = [
  { length: 200, curve: 0.08, hill: 0.22 },
  { length: 170, curve: 0.95, hill: 0.16 },
  { length: 150, curve: -0.9, hill: -0.12 },
  { length: 160, curve: 0.14, hill: 0.98 },
  { length: 150, curve: 0.86, hill: 0.36 },
  { length: 170, curve: -0.98, hill: 0.12 },
  { length: 140, curve: 0.06, hill: -0.18 },
  { length: 160, curve: -0.72, hill: 0.82 },
  { length: 150, curve: 0.92, hill: 0.2 },
  { length: 150, curve: -0.12, hill: 0.06 },
];

const BUMPS = [520, 1040, 1360];

export type RoadPoint = {
  z: number;
  x: number;
  y: number;
  curve: number;
  hill: number;
  demand: number;
};

export type DriverId = "you" | "nia" | "bo" | "lux";

export type Driver = {
  id: DriverId;
  name: string;
  kind: BodyKind;
  car: CarStyle;
  lane: number;
  x: number;
  distance: number;
  speed: number;
  boostLeft: number;
  cooldown: number;
  bumpLeft: number;
  home: number;
  salt: number;
  top: number;
  accel: number;
  grip: number;
  bumpKeep: number;
  steer: number;
};

export type RacePhase = "countdown" | "racing" | "done";

export type RaceWorld = {
  drivers: Driver[];
  time: number;
  driveTime: number;
  countdown: number;
  phase: RacePhase;
  place: number;
  seed: number;
  leftHeld: boolean;
  rightHeld: boolean;
};

export type RaceInput = { left: boolean; right: boolean; boost: boolean };

export type Pace = { top: number; accel: number; grip: number; bumpKeep: number; steer: number };

const STOCK_CAR: CarStyle = {
  paint: "red",
  wheels: "plain",
  spoiler: "none",
  sticker: "none",
  flame: "off",
  horn: "beep",
};

const RIVALS: readonly { id: DriverId; name: string; kind: BodyKind; car: CarStyle; home: number; salt: number; pace: Pace; distance: number }[] = [
  {
    id: "nia",
    name: "Nia",
    kind: "sport",
    car: { paint: "blue", wheels: "star", spoiler: "small", sticker: "bolt", flame: "small", horn: "beep" },
    home: 0,
    salt: 0.4,
    distance: 28,
    pace: { top: 29.1, accel: 9.2, grip: 0.47, bumpKeep: 1, steer: 3.4 },
  },
  {
    id: "bo",
    name: "Bo",
    kind: "truck",
    car: { paint: "orange", wheels: "chunky", spoiler: "tall", sticker: "flag", flame: "off", horn: "honk" },
    home: 2,
    salt: 2.2,
    distance: 22,
    pace: { top: 26.05, accel: 8.5, grip: 0.73, bumpKeep: 1, steer: 3.1 },
  },
  {
    id: "lux",
    name: "Lux",
    kind: "buggy",
    car: { paint: "purple", wheels: "sport", spoiler: "none", sticker: "heart", flame: "off", horn: "chirp" },
    home: 0,
    salt: 4.4,
    distance: 40,
    pace: { top: 23.15, accel: 11, grip: 0.9, bumpKeep: 1, steer: 3.5 },
  },
];

const road = buildRoad();

export const TRACK_METERS = road.finish;

export function roadPoints(): readonly RoadPoint[] {
  return road.points;
}

export function sampleAt(meters: number): RoadPoint {
  const points = road.points;
  const first = points[0];
  if (!first || meters <= 0) return first ?? { z: 0, x: 0, y: 0, curve: 0, hill: 0, demand: 0 };
  const idx = meters / SEGMENT_M;
  const i = Math.min(points.length - 1, Math.max(0, Math.floor(idx)));
  const j = Math.min(points.length - 1, i + 1);
  const f = Math.min(1, Math.max(0, idx - i));
  const a = points[i] ?? first;
  const b = points[j] ?? a;
  return {
    z: meters,
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    curve: a.curve + (b.curve - a.curve) * f,
    hill: a.hill + (b.hill - a.hill) * f,
    demand: a.demand + (b.demand - a.demand) * f,
  };
}

export function perfProfile(levels: PerfLevels): Pace {
  const speed = levelOf(levels.speed);
  const torque = levelOf(levels.torque);
  const shocks = levelOf(levels.shocks);
  return {
    top: 26.4 + speed * 1.2,
    accel: 8 + torque * 1.6,
    grip: 0.54 + shocks * 0.084,
    bumpKeep: 0.82 + shocks * 0.032,
    steer: 2.5 + shocks * 0.55,
  };
}

export function raceBonus(place: number): number {
  if (place <= 1) return 8;
  if (place === 2) return 5;
  if (place === 3) return 3;
  return 2;
}

export function placeName(place: number): string {
  if (place <= 1) return "first";
  if (place === 2) return "second";
  if (place === 3) return "third";
  return "fourth";
}

export function placeTag(place: number): string {
  if (place <= 1) return "1st";
  if (place === 2) return "2nd";
  if (place === 3) return "3rd";
  return "4th";
}

export function finishLine(place: number, bonus: number): string {
  const cheer = place <= 1 ? "Hooray! You won!" : "Hooray! Great race!";
  const word = bonus === 1 ? "point" : "points";
  return `${cheer} You finished in ${placeName(place)} place. You earned ${bonus} bonus ${word}.`;
}

export function countdownCue(left: number): string {
  if (left > 2.7) return "3";
  if (left > 1.7) return "2";
  if (left > 0.7) return "1";
  if (left > 0) return "Go";
  return "";
}

export function countdownSay(cue: string): string {
  if (cue === "3") return "Three";
  if (cue === "2") return "Two";
  if (cue === "1") return "One";
  if (cue === "Go") return "Go";
  return "";
}

export function createRace(perf: PerfLevels, car: CarStyle = STOCK_CAR, seed = 1, countdown = COUNTDOWN_S): RaceWorld {
  const pace = perfProfile(perf);
  const you: Driver = {
    id: "you",
    name: "You",
    kind: "sport",
    car: { ...car },
    lane: 1,
    x: 1,
    distance: 0,
    speed: 0,
    boostLeft: 0,
    cooldown: 0,
    bumpLeft: 0,
    home: 1,
    salt: 0,
    ...pace,
  };
  const drivers: Driver[] = [
    you,
    ...RIVALS.map((rival) => ({
      id: rival.id,
      name: rival.name,
      kind: rival.kind,
      car: { ...rival.car },
      lane: rival.home,
      x: rival.home,
      distance: rival.distance,
      speed: 0,
      boostLeft: 0,
      cooldown: 0,
      bumpLeft: 0,
      home: rival.home,
      salt: rival.salt + seed * 0.13,
      ...rival.pace,
    })),
  ];
  return {
    drivers,
    time: 0,
    driveTime: 0,
    countdown: Math.max(0, countdown),
    phase: countdown > 0 ? "countdown" : "racing",
    place: 4,
    seed,
    leftHeld: false,
    rightHeld: false,
  };
}

export function stepRace(world: RaceWorld, dt: number, input: RaceInput): RaceWorld {
  const span = Math.max(0, Math.min(dt, 0.25));
  if (span === 0 || world.phase === "done") return world;
  const ticks = Math.max(1, Math.ceil(span / 0.05));
  const h = span / ticks;
  let next = world;
  for (let i = 0; i < ticks; i += 1) next = stepOnce(next, h, input);
  return next;
}

export type RaceResult = { place: number; seconds: number; distance: number };

/** A kid who sits in the middle lane and taps boost whenever it is ready. */
export function simulateRace(perf: PerfLevels, seed = 1): RaceResult {
  let world = createRace(perf, STOCK_CAR, seed, 0);
  let guard = 0;
  while (world.phase !== "done" && guard < 4000) {
    world = stepRace(world, 0.1, { left: false, right: false, boost: true });
    guard += 1;
  }
  const you = driverById(world, "you");
  return { place: world.place, seconds: world.driveTime, distance: you.distance };
}

/** Speed once the car has reached a spot on the lap. Boost stays off. */
export function speedAfter(perf: PerfLevels, meters: number): number {
  let world = createRace(perf, STOCK_CAR, 1, 0);
  let guard = 0;
  while (guard < 4000) {
    const you = driverById(world, "you");
    if (you.distance >= meters || world.phase === "done") return you.speed;
    world = stepRace(world, 0.05, { left: false, right: false, boost: false });
    guard += 1;
  }
  return driverById(world, "you").speed;
}

function stepOnce(world: RaceWorld, dt: number, input: RaceInput): RaceWorld {
  if (world.phase === "done") return world;
  const drivers = world.drivers.map((driver) => ({ ...driver }));
  const you = drivers.find((driver) => driver.id === "you");
  if (!you) return world;

  let lane = you.lane;
  if (input.left && !world.leftHeld) lane -= 1;
  if (input.right && !world.rightHeld) lane += 1;
  you.lane = Math.max(0, Math.min(2, lane));
  easeLane(you, dt);

  const time = world.time + dt;
  if (world.countdown > 0) {
    const countdown = Math.max(0, world.countdown - dt);
    return {
      ...world,
      drivers,
      time,
      countdown,
      phase: countdown > 0 ? "countdown" : "racing",
      leftHeld: input.left,
      rightHeld: input.right,
    };
  }

  if (you.boostLeft > 0) {
    you.boostLeft = Math.max(0, you.boostLeft - dt);
    if (you.boostLeft === 0) you.cooldown = BOOST_GAP_S;
  } else if (you.cooldown > 0) {
    you.cooldown = Math.max(0, you.cooldown - dt);
  } else if (input.boost) {
    you.boostLeft = BOOST_S;
  }
  if (you.bumpLeft > 0) you.bumpLeft = Math.max(0, you.bumpLeft - dt);

  const prev = you.distance;
  drive(you, dt, you.boostLeft > 0);
  for (const other of drivers) {
    if (other.id === "you") continue;
    other.lane = wander(other, other.distance);
    easeLane(other, dt);
    drive(other, dt, false);
  }
  bumpRoad(you, prev);
  bumpCars(you, drivers);

  let phase: RacePhase = "racing";
  let place = placeOf(drivers);
  if (you.distance >= TRACK_METERS) {
    you.distance = TRACK_METERS;
    phase = "done";
    place = placeOf(drivers);
  }

  return {
    ...world,
    drivers,
    time,
    driveTime: world.driveTime + dt,
    countdown: 0,
    phase,
    place,
    leftHeld: input.left,
    rightHeld: input.right,
  };
}

function drive(driver: Driver, dt: number, boost: boolean): void {
  const demand = sampleAt(driver.distance).demand;
  const overload = Math.max(0, demand - driver.grip);
  const factor = Math.max(0.68, 1 - overload * GRIP_PENALTY);
  const top = driver.top * factor + (boost ? BOOST_ADD : 0);
  const accel = driver.accel + (boost ? 5 : 0);
  if (driver.speed < top) driver.speed = Math.min(top, driver.speed + accel * dt);
  else driver.speed = Math.max(top, driver.speed - 16 * dt);
  driver.distance += driver.speed * dt;
}

function easeLane(driver: Driver, dt: number): void {
  const diff = driver.lane - driver.x;
  const step = driver.steer * dt;
  if (Math.abs(diff) <= step) driver.x = driver.lane;
  else driver.x += Math.sign(diff) * step;
}

function wander(driver: Driver, z: number): number {
  const wave = Math.sin(z * 0.01 + driver.salt);
  if (wave > 0.94) return Math.min(2, driver.home + 1);
  if (wave < -0.94) return Math.max(0, driver.home - 1);
  return driver.home;
}

function bumpRoad(you: Driver, prev: number): void {
  if (you.bumpLeft > 0) return;
  for (const mark of BUMPS) {
    if (prev < mark && you.distance >= mark) {
      you.speed *= you.bumpKeep;
      you.bumpLeft = 0.5;
      return;
    }
  }
}

function bumpCars(you: Driver, drivers: Driver[]): void {
  if (you.bumpLeft > 0) return;
  for (const other of drivers) {
    if (other.id === "you") continue;
    const along = Math.abs(other.distance - you.distance);
    if (along < 5.5 && Math.abs(other.x - you.x) < 0.4) {
      you.speed *= you.bumpKeep;
      you.bumpLeft = 0.55;
      return;
    }
  }
}

function placeOf(drivers: Driver[]): number {
  const you = drivers.find((driver) => driver.id === "you");
  if (!you) return 4;
  let ahead = 0;
  for (const driver of drivers) {
    if (driver.id !== "you" && driver.distance > you.distance + 0.4) ahead += 1;
  }
  return ahead + 1;
}

function driverById(world: RaceWorld, id: DriverId): Driver {
  const found = world.drivers.find((driver) => driver.id === id);
  if (!found) throw new Error(`Missing ${id}`);
  return found;
}

function levelOf(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.min(5, Math.floor(value));
}

function buildRoad(): { points: RoadPoint[]; finish: number } {
  const points: RoadPoint[] = [];
  let z = 0;
  let x = 0;
  let y = 0;
  for (const span of SPANS) {
    const steps = Math.max(1, Math.round(span.length / SEGMENT_M));
    for (let i = 0; i < steps; i += 1) {
      const ease = Math.sin(Math.PI * ((i + 0.5) / steps));
      const curve = span.curve * (0.4 + 0.6 * ease);
      const hill = span.hill * (0.4 + 0.6 * ease);
      const demand = Math.min(1, Math.abs(curve) * 0.82 + Math.abs(hill) * 0.48);
      points.push({ z, x, y, curve, hill, demand });
      x += curve * 120;
      y += hill * 40;
      z += SEGMENT_M;
    }
  }
  return { points, finish: z };
}
