/** Pseudo-3D chase view for Ten Racer. Canvas shapes only. No images. */

import { drawRearCar, type CarLook } from "./ten-racer-car";
import type { PerfLevels } from "./ten-racer-logic";
import {
  SEGMENT_M,
  TRACK_METERS,
  sampleAt,
  type Driver,
  type RaceWorld,
  type RoadPoint,
} from "./ten-racer-race";

const ROWS = 42;
const FOCAL = 5;
const CURVE = 0.1;

type Edge = {
  y: number;
  half: number;
  cx: number;
  scale: number;
  dist: number;
  sample: RoadPoint;
};

export type RaceFrameOptions = {
  perf?: PerfLevels;
  reducedMotion?: boolean;
};

const TREE = ["#2f8a45", "#3e9d4e", "#67a33a"];
const INK = "#241c16";
const PENNANT = ["#e23b2f", "#f2c014", "#2f6fdd", "#2f9d57", "#7a45c4"];

export function drawRaceFrame(
  ctx: CanvasRenderingContext2D,
  world: RaceWorld,
  width: number,
  height: number,
  now: number,
  options: RaceFrameOptions = {},
): void {
  const you = world.drivers.find((driver) => driver.id === "you");
  if (!you || width < 8 || height < 8) return;
  const still = options.reducedMotion === true;
  const clock = still ? 0 : now;
  const horizon = height * 0.38;
  const bottom = height * 0.98;
  const edges = projectEdges(you.distance, width, horizon, bottom);
  const look = options.perf ?? { speed: 0, torque: 0, shocks: 0 };
  sky(ctx, width, height, horizon, clock);
  road(ctx, edges, width, you.distance);
  props(ctx, edges);
  cars(ctx, world, you, edges, width, height, clock, look, still);
  effects(ctx, world, you, width, height, clock, still);
  if (world.phase === "countdown") lights(ctx, width, height, world.countdown);
  if (world.phase === "done") celebrate(ctx, width, height, clock, still);
}

function projectEdges(distance: number, width: number, horizon: number, bottom: number): Edge[] {
  const playerIndex = distance / SEGMENT_M;
  const frac = playerIndex - Math.floor(playerIndex);
  const cam = sampleAt(distance);
  const farScale = FOCAL / (FOCAL + ROWS);
  const edges: Edge[] = [];
  let shift = 0;
  let delta = 0;
  for (let n = 0; n <= ROWS; n += 1) {
    const ahead = Math.max(0, n - frac);
    const dist = distance + ahead * SEGMENT_M;
    const sample = sampleAt(dist);
    if (n > 0) {
      delta += sample.curve * CURVE;
      shift += delta;
    }
    const z = FOCAL + ahead;
    const scale = FOCAL / z;
    const t = (scale - farScale) / (1 - farScale);
    const hill = (sample.y - cam.y) * scale * 0.62;
    edges.push({
      y: horizon + (bottom - horizon) * t - hill,
      half: width * 0.4 * scale,
      cx: width / 2 + shift * scale * width * 0.36,
      scale,
      dist,
      sample,
    });
  }
  return edges;
}

function sky(ctx: CanvasRenderingContext2D, width: number, height: number, horizon: number, now: number): void {
  const gradient = ctx.createLinearGradient(0, 0, 0, horizon + 12);
  gradient.addColorStop(0, "#2f78c8");
  gradient.addColorStop(0.45, "#79c4f2");
  gradient.addColorStop(0.82, "#d7f1ff");
  gradient.addColorStop(1, "#ffe3b0");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  const sunX = width * 0.82;
  const sunY = height * 0.11;
  const sunR = Math.max(16, width * 0.04);
  ctx.strokeStyle = "rgba(255, 214, 90, 0.85)";
  ctx.lineWidth = Math.max(2, sunR * 0.18);
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2 + now * 0.15;
    ctx.beginPath();
    ctx.moveTo(sunX + Math.cos(angle) * (sunR + 6), sunY + Math.sin(angle) * (sunR + 6));
    ctx.lineTo(sunX + Math.cos(angle) * (sunR + 16), sunY + Math.sin(angle) * (sunR + 16));
    ctx.stroke();
  }
  ctx.fillStyle = "#ffe56a";
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#f0b429";
  ctx.lineWidth = 3;
  ctx.stroke();
  hillLine(ctx, width, horizon + height * 0.02, height * 0.07, "#8eb9d4", now * 2);
  hillLine(ctx, width, horizon + 6, height * 0.055, "#7eaf62", now * 3 + 30);
  cloud(ctx, ((now * 16) % (width + 180)) - 90, height * 0.1, width * 0.055);
  cloud(ctx, ((now * 10 + width * 0.4) % (width + 200)) - 100, height * 0.16, width * 0.04);
  cloud(ctx, ((now * 7 + width * 0.15) % (width + 220)) - 110, height * 0.07, width * 0.032);
  bird(ctx, width * 0.22 + Math.sin(now) * 8, height * 0.14, width * 0.012);
  bird(ctx, width * 0.3 + Math.sin(now + 1) * 6, height * 0.18, width * 0.009);
}

function hillLine(ctx: CanvasRenderingContext2D, width: number, base: number, amp: number, color: string, shift: number): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, base + 4);
  for (let x = 0; x <= width; x += 18) {
    const y = base - amp - Math.sin((x + shift) * 0.012) * amp * 0.85 - Math.sin((x + shift) * 0.004) * amp * 0.45;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, base + 8);
  ctx.lineTo(0, base + 8);
  ctx.closePath();
  ctx.fill();
}

function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.fillStyle = "rgba(255,253,248,0.96)";
  ctx.beginPath();
  ctx.ellipse(x, y + r * 0.15, r * 1.15, r * 0.62, 0, 0, Math.PI * 2);
  ctx.arc(x - r * 0.45, y + r * 0.05, r * 0.62, 0, Math.PI * 2);
  ctx.arc(x + r * 0.15, y - r * 0.2, r * 0.72, 0, Math.PI * 2);
  ctx.arc(x + r * 0.7, y + r * 0.08, r * 0.5, 0, Math.PI * 2);
  ctx.fill();
}

function bird(ctx: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1.5, s * 0.35);
  ctx.beginPath();
  ctx.moveTo(x - s, y);
  ctx.quadraticCurveTo(x - s * 0.35, y - s * 0.7, x, y);
  ctx.quadraticCurveTo(x + s * 0.35, y - s * 0.7, x + s, y);
  ctx.stroke();
}

function road(ctx: CanvasRenderingContext2D, edges: Edge[], width: number, distance: number): void {
  const base = Math.floor(distance / SEGMENT_M);
  for (let n = ROWS; n >= 1; n -= 1) {
    const far = edges[n];
    const near = edges[n - 1];
    if (!far || !near || near.y <= far.y + 0.35) continue;
    const band = base + n;
    const grass = band % 3 === 0 ? "#8ed56a" : band % 2 === 0 ? "#3f9a46" : "#62b852";
    ctx.fillStyle = grass;
    ctx.fillRect(0, far.y, width, near.y - far.y + 1);
    if (band % 4 === 0) tuft(ctx, near, far);
    fillRoad(ctx, near, far, 1.42, "#c6a15e");
    fillRoad(ctx, near, far, 1.2, band % 2 === 0 ? "#f7f3ea" : "#e23b2f");
    const finish = near.dist >= TRACK_METERS - SEGMENT_M * 1.4 && far.dist <= TRACK_METERS + SEGMENT_M;
    const start = near.dist < SEGMENT_M * 2;
    if (finish || start) checkers(ctx, near, far, band);
    else fillRoad(ctx, near, far, 1, band % 2 === 0 ? "#4a5160" : "#3d4452");
    if (!finish && !start) {
      fillRoad(ctx, near, far, 0.62, "rgba(24,28,36,0.18)");
      dash(ctx, near, far, -0.9, 0.035, "rgba(255,253,248,0.92)");
      dash(ctx, near, far, 0.9, 0.035, "rgba(255,253,248,0.92)");
      if (band % 2 === 0) dash(ctx, near, far, 0, 0.045, "#f2c14b");
      if (band % 3 === 0) {
        dash(ctx, near, far, -0.42, 0.02, "rgba(255,253,248,0.8)");
        dash(ctx, near, far, 0.42, 0.02, "rgba(255,253,248,0.8)");
      }
    }
  }
}

function tuft(ctx: CanvasRenderingContext2D, near: Edge, far: Edge): void {
  ctx.fillStyle = "rgba(36, 90, 40, 0.28)";
  const y = (near.y + far.y) / 2;
  for (const side of [-1, 1]) {
    const x = near.cx + side * near.half * 1.55;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 4, y - 7);
    ctx.lineTo(x + 1, y - 2);
    ctx.lineTo(x + 5, y - 8);
    ctx.lineTo(x + 2, y);
    ctx.fill();
  }
}

function fillRoad(ctx: CanvasRenderingContext2D, near: Edge, far: Edge, span: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(near.cx - near.half * span, near.y);
  ctx.lineTo(near.cx + near.half * span, near.y);
  ctx.lineTo(far.cx + far.half * span, far.y);
  ctx.lineTo(far.cx - far.half * span, far.y);
  ctx.closePath();
  ctx.fill();
}

function dash(ctx: CanvasRenderingContext2D, near: Edge, far: Edge, lane: number, girth: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(near.cx + near.half * (lane - girth), near.y);
  ctx.lineTo(near.cx + near.half * (lane + girth), near.y);
  ctx.lineTo(far.cx + far.half * (lane + girth), far.y);
  ctx.lineTo(far.cx + far.half * (lane - girth), far.y);
  ctx.closePath();
  ctx.fill();
}

function checkers(ctx: CanvasRenderingContext2D, near: Edge, far: Edge, band: number): void {
  const cols = 10;
  for (let c = 0; c < cols; c += 1) {
    const a = -1 + (c / cols) * 2;
    const b = -1 + ((c + 1) / cols) * 2;
    ctx.fillStyle = (c + band) % 2 === 0 ? INK : "#fffdf8";
    ctx.beginPath();
    ctx.moveTo(near.cx + near.half * a, near.y);
    ctx.lineTo(near.cx + near.half * b, near.y);
    ctx.lineTo(far.cx + far.half * b, far.y);
    ctx.lineTo(far.cx + far.half * a, far.y);
    ctx.closePath();
    ctx.fill();
  }
}

function props(ctx: CanvasRenderingContext2D, edges: Edge[]): void {
  const base = Math.floor((edges[0]?.dist ?? 0) / SEGMENT_M);
  for (let n = ROWS - 1; n >= 2; n -= 1) {
    const edge = edges[n];
    if (!edge || edge.scale < 0.08) continue;
    const band = base + n;
    const left = edge.cx - edge.half * 1.62;
    const right = edge.cx + edge.half * 1.62;
    if (band % 5 === 0) tree(ctx, left, edge.y, edge.scale * 168, band);
    if (band % 5 === 2) tree(ctx, right, edge.y, edge.scale * 150, band + 1);
    if (band % 6 === 3) bush(ctx, edge.cx - edge.half * 1.28, edge.y, edge.scale * 64);
    if (band % 6 === 1) flowers(ctx, edge.cx + edge.half * 1.22, edge.y, edge.scale * 40, band);
    if (band % 8 === 4) bush(ctx, edge.cx + edge.half * 1.34, edge.y, edge.scale * 52);
  }
  const start = closest(edges, 36);
  if (start) gate(ctx, start, false);
  const finish = closest(edges, TRACK_METERS - 4);
  if (finish) gate(ctx, finish, true);
  const stands = [140, 560, 980, 1360];
  for (let i = 0; i < stands.length; i += 1) {
    const edge = closest(edges, stands[i] ?? 0);
    if (edge) grandstand(ctx, edge, i % 2 === 0 ? 1 : -1);
  }
  for (const dist of [280, 760, 1180]) {
    const edge = closest(edges, dist);
    if (edge) balloons(ctx, edge.cx + edge.half * 1.85, edge.y, edge.scale * 90, dist);
  }
  for (const dist of [460, 900]) {
    const edge = closest(edges, dist);
    if (edge) hay(ctx, edge.cx - edge.half * 1.55, edge.y, edge.scale * 70);
  }
}

function closest(edges: Edge[], dist: number): Edge | null {
  let best: Edge | null = null;
  let score = 7;
  for (const edge of edges) {
    const gap = Math.abs(edge.dist - dist);
    if (gap < score) {
      score = gap;
      best = edge;
    }
  }
  return best;
}

function tree(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, band: number): void {
  const h = Math.max(7, size);
  const kind = Math.abs(band) % 3;
  ctx.fillStyle = "#8a5a32";
  ctx.fillRect(x - h * 0.07, y - h * 0.42, h * 0.14, h * 0.42);
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1, h * 0.035);
  if (kind === 1) {
    ctx.fillStyle = TREE[Math.abs(band) % TREE.length] ?? TREE[0];
    for (let i = 0; i < 3; i += 1) {
      const top = y - h * (0.42 + i * 0.22);
      const half = h * (0.34 - i * 0.08);
      ctx.beginPath();
      ctx.moveTo(x, top - h * 0.22);
      ctx.lineTo(x - half, top + h * 0.08);
      ctx.lineTo(x + half, top + h * 0.08);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    return;
  }
  ctx.fillStyle = kind === 2 ? "#3e9d4e" : (TREE[Math.abs(band) % TREE.length] ?? TREE[0]);
  ctx.beginPath();
  ctx.arc(x, y - h * 0.62, h * 0.26, 0, Math.PI * 2);
  ctx.arc(x - h * 0.16, y - h * 0.48, h * 0.2, 0, Math.PI * 2);
  ctx.arc(x + h * 0.16, y - h * 0.5, h * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (h < 20) return;
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.beginPath();
  ctx.arc(x - h * 0.08, y - h * 0.7, h * 0.08, 0, Math.PI * 2);
  ctx.fill();
  if (kind !== 2) return;
  ctx.fillStyle = "#e23b2f";
  ctx.beginPath();
  ctx.arc(x + h * 0.12, y - h * 0.55, h * 0.06, 0, Math.PI * 2);
  ctx.arc(x - h * 0.14, y - h * 0.5, h * 0.05, 0, Math.PI * 2);
  ctx.fill();
}

function bush(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  const r = Math.max(4, size * 0.22);
  ctx.fillStyle = "#2f8f46";
  ctx.beginPath();
  ctx.arc(x, y - r, r, 0, Math.PI * 2);
  ctx.arc(x + r * 0.8, y - r * 0.35, r * 0.72, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function flowers(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, band: number): void {
  const r = Math.max(2, size * 0.12);
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = PENNANT[(band + i) % PENNANT.length] ?? PENNANT[0];
    ctx.beginPath();
    ctx.arc(x + (i - 1) * r * 2.1, y - r * 1.4, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function gate(ctx: CanvasRenderingContext2D, edge: Edge, finish: boolean): void {
  const span = edge.half * 1.15;
  const left = edge.cx - span;
  const right = edge.cx + span;
  const bannerH = Math.max(8, edge.scale * 42);
  const y = edge.y - Math.max(20, edge.scale * 130);
  const poleW = Math.max(2, edge.scale * 12);
  ctx.fillStyle = INK;
  ctx.fillRect(left, y, poleW, edge.y - y);
  ctx.fillRect(right - poleW, y, poleW, edge.y - y);
  if (finish) {
    const cols = 8;
    const cell = (right - left) / cols;
    for (let c = 0; c < cols; c += 1) {
      ctx.fillStyle = c % 2 === 0 ? INK : "#fffdf8";
      ctx.fillRect(left + c * cell, y, cell + 0.5, bannerH / 2);
      ctx.fillStyle = c % 2 === 0 ? "#fffdf8" : INK;
      ctx.fillRect(left + c * cell, y + bannerH / 2, cell + 0.5, bannerH / 2);
    }
  } else {
    ctx.fillStyle = "#e25b32";
    ctx.fillRect(left, y, right - left, bannerH);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(left, y, right - left, bannerH);
  }
  if (edge.scale > 0.16) {
    ctx.font = `800 ${Math.max(11, edge.scale * 32)}px Nunito, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineWidth = Math.max(2, edge.scale * 6);
    ctx.strokeStyle = finish ? "#fffdf8" : INK;
    ctx.strokeText(finish ? "FINISH" : "START", edge.cx, y + bannerH * 0.5);
    ctx.fillStyle = finish ? INK : "#fffdf8";
    ctx.fillText(finish ? "FINISH" : "START", edge.cx, y + bannerH * 0.5);
  }
  const count = 7;
  for (let i = 0; i < count; i += 1) {
    const px = left + ((i + 0.5) / count) * (right - left);
    pennant(ctx, px, y + bannerH, Math.max(4, edge.scale * 18), PENNANT[i % PENNANT.length] ?? PENNANT[0]);
  }
}

function pennant(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string): void {
  ctx.fillStyle = color;
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x - size * 0.35, y);
  ctx.lineTo(x + size * 0.35, y);
  ctx.lineTo(x, y + size);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function grandstand(ctx: CanvasRenderingContext2D, edge: Edge, side: number): void {
  const w = Math.max(18, edge.scale * 160);
  const h = Math.max(14, edge.scale * 120);
  const x = edge.cx + side * edge.half * 1.9 - (side > 0 ? 0 : w);
  const y = edge.y - h;
  ctx.fillStyle = "#c4a574";
  ctx.fillRect(x, y + h * 0.2, w, h * 0.8);
  ctx.strokeStyle = INK;
  ctx.lineWidth = Math.max(1, edge.scale * 4);
  ctx.strokeRect(x, y + h * 0.2, w, h * 0.8);
  const colors = ["#e23b2f", "#2f6fdd", "#f2c014", "#2f9d57"];
  for (let row = 0; row < 4; row += 1) {
    ctx.fillStyle = colors[row] ?? colors[0];
    const ry = y + h * 0.28 + row * h * 0.16;
    ctx.fillRect(x + w * 0.08, ry, w * 0.84, h * 0.12);
  }
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.moveTo(x - w * 0.06, y + h * 0.22);
  ctx.lineTo(x + w * 0.5, y - h * 0.02);
  ctx.lineTo(x + w * 1.06, y + h * 0.22);
  ctx.closePath();
  ctx.fill();
  if (edge.scale < 0.16) return;
  ctx.fillStyle = "rgba(255,253,248,0.85)";
  for (let row = 0; row < 4; row += 1) {
    for (let seat = 0; seat < 5; seat += 1) {
      ctx.fillRect(x + w * (0.16 + seat * 0.15), y + h * (0.3 + row * 0.16), w * 0.05, h * 0.05);
    }
  }
}

function balloons(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, band: number): void {
  const r = Math.max(3, size * 0.16);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - r * 2.4);
  ctx.stroke();
  for (let i = 0; i < 3; i += 1) {
    const bx = x + (i - 1) * r * 1.3;
    const by = y - r * (3.1 + (i === 1 ? 0.6 : 0));
    ctx.fillStyle = PENNANT[(band + i) % PENNANT.length] ?? PENNANT[0];
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

function hay(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  const w = Math.max(8, size * 0.55);
  const h = Math.max(6, size * 0.32);
  ctx.fillStyle = "#e2b23a";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  roundBox(ctx, x - w / 2, y - h, w, h, 3);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = "#f2c014";
  ctx.beginPath();
  ctx.moveTo(x - w * 0.2, y - h);
  ctx.lineTo(x - w * 0.2, y);
  ctx.moveTo(x + w * 0.15, y - h);
  ctx.lineTo(x + w * 0.15, y);
  ctx.stroke();
}

function cars(
  ctx: CanvasRenderingContext2D,
  world: RaceWorld,
  you: Driver,
  edges: Edge[],
  width: number,
  height: number,
  now: number,
  look: CarLook,
  still: boolean,
): void {
  const rivals = world.drivers
    .filter((driver) => driver.id !== "you" && driver.distance > you.distance + 1)
    .sort((a, b) => b.distance - a.distance);
  for (const rival of rivals) {
    const ahead = (rival.distance - you.distance) / SEGMENT_M;
    if (ahead > ROWS - 1) continue;
    const edge = edgeAt(edges, ahead);
    if (!edge || edge.y < height * 0.2) continue;
    const lane = (rival.x - 1) * edge.half * 0.62;
    const size = Math.max(14, Math.min(width * 0.2, edge.half * 0.72));
    const spin = still || world.phase !== "racing" ? 0 : now * Math.max(4, rival.speed) * 0.08;
    drawRearCar(ctx, rival.car, rival.kind, edge.cx + lane, edge.y, size, rival.boostLeft > 0, now, rivalLook(rival.id), spin);
  }
  const lean = (you.lane - you.x) * -0.2;
  const bob = !still && you.bumpLeft > 0 ? Math.sin(now * 26) * Math.min(4, height * 0.01) : 0;
  const carW = Math.max(78, width * 0.23);
  const spin = still || world.phase !== "racing" ? 0 : now * Math.max(4, you.speed) * 0.08;
  ctx.save();
  ctx.translate(width / 2 + (you.x - 1) * width * 0.17, height * 0.9 + bob);
  ctx.rotate(lean);
  drawRearCar(ctx, you.car, "sport", 0, 0, carW, you.boostLeft > 0, now, look, spin);
  ctx.restore();
}

function rivalLook(id: string): CarLook {
  if (id === "bo") return { speed: 1, torque: 3, shocks: 4 };
  if (id === "lux") return { speed: 2, torque: 2, shocks: 3 };
  return { speed: 3, torque: 2, shocks: 1 };
}

function edgeAt(edges: Edge[], ahead: number): Edge | null {
  const index = Math.max(0, Math.min(edges.length - 1, ahead));
  const i = Math.floor(index);
  const j = Math.min(edges.length - 1, i + 1);
  const a = edges[i];
  const b = edges[j];
  if (!a || !b) return null;
  const f = index - i;
  return {
    y: a.y + (b.y - a.y) * f,
    half: a.half + (b.half - a.half) * f,
    cx: a.cx + (b.cx - a.cx) * f,
    scale: a.scale + (b.scale - a.scale) * f,
    dist: a.dist + (b.dist - a.dist) * f,
    sample: a.sample,
  };
}

function effects(
  ctx: CanvasRenderingContext2D,
  world: RaceWorld,
  you: Driver,
  width: number,
  height: number,
  now: number,
  still: boolean,
): void {
  if (still || world.phase !== "racing") return;
  const boosting = you.boostLeft > 0;
  const fast = you.speed > 22;
  if (boosting || fast) speedLines(ctx, width, height, now, boosting);
  if (boosting || you.bumpLeft > 0 || Math.abs(you.lane - you.x) > 0.08) {
    dust(ctx, width / 2 + (you.x - 1) * width * 0.17, height * 0.9, now, boosting);
  }
}

function speedLines(ctx: CanvasRenderingContext2D, width: number, height: number, now: number, strong: boolean): void {
  const count = strong ? 9 : 5;
  ctx.strokeStyle = strong ? "rgba(255,255,255,0.55)" : "rgba(255,255,255,0.35)";
  ctx.lineWidth = strong ? 3 : 2;
  ctx.beginPath();
  for (let i = 0; i < count; i += 1) {
    const y = ((now * (strong ? 320 : 180) + i * 53) % (height * 0.62)) + height * 0.22;
    const len = 16 + (i % 4) * 14;
    ctx.moveTo(10, y);
    ctx.lineTo(10 + len, y);
    ctx.moveTo(width - 10, y + 8);
    ctx.lineTo(width - 10 - len, y + 8);
  }
  ctx.stroke();
}

function dust(ctx: CanvasRenderingContext2D, x: number, y: number, now: number, strong: boolean): void {
  const count = strong ? 7 : 4;
  ctx.save();
  for (let i = 0; i < count; i += 1) {
    const t = (now * 1.3 + i * 0.17) % 1;
    const side = i % 2 === 0 ? -1 : 1;
    const px = x + side * (22 + t * 36);
    const py = y - 6 - t * 14;
    ctx.globalAlpha = (1 - t) * 0.55;
    ctx.fillStyle = "#e6d2a8";
    ctx.beginPath();
    ctx.arc(px, py, 3 + t * 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function lights(ctx: CanvasRenderingContext2D, width: number, height: number, countdown: number): void {
  const go = countdown <= 0.7;
  const lit = go ? 3 : countdown > 2.7 ? 1 : countdown > 1.7 ? 2 : 3;
  const y = height * 0.2;
  const r = Math.max(8, width * 0.02);
  const gap = r * 2.5;
  const barW = gap * 2 + r * 4;
  const x0 = width / 2 - barW / 2;
  ctx.fillStyle = INK;
  roundBox(ctx, x0, y - r * 1.35, barW, r * 2.7, r);
  ctx.fill();
  ctx.fillRect(x0 + r, y, 4, height * 0.16);
  ctx.fillRect(x0 + barW - r - 4, y, 4, height * 0.16);
  for (let i = 0; i < 3; i += 1) {
    const cx = width / 2 + (i - 1) * gap;
    ctx.beginPath();
    ctx.arc(cx, y, r, 0, Math.PI * 2);
    ctx.fillStyle = i < lit ? (go ? "#3dce6e" : "#e23b2f") : "#3a332c";
    ctx.fill();
    ctx.strokeStyle = "#fffdf8";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function celebrate(ctx: CanvasRenderingContext2D, width: number, height: number, now: number, still: boolean): void {
  const colors = ["#e23b2f", "#f2c014", "#2f6fdd", "#2f9d57", "#7a45c4", "#fffdf8"];
  for (let i = 0; i < 18; i += 1) {
    const x = (Math.sin(i * 1.7) * 0.5 + 0.5) * width;
    const speed = 36 + (i % 5) * 16;
    const y = still ? height * (0.15 + (i % 6) * 0.1) : ((now * speed + i * 37) % (height + 24)) - 16;
    ctx.save();
    ctx.translate(x, y);
    if (!still) ctx.rotate(i + now);
    ctx.fillStyle = colors[i % colors.length] ?? colors[0];
    ctx.fillRect(-5, -7, 10, 14);
    ctx.restore();
  }
  waveFlag(ctx, width * 0.08, height * 0.2, Math.max(28, width * 0.05), "#e23b2f", still ? 0 : now);
  waveFlag(ctx, width * 0.88, height * 0.2, Math.max(28, width * 0.05), "#2f6fdd", still ? 0 : now + 1);
  for (let i = 0; i < 3; i += 1) {
    const life = still ? 0.6 : (now * 0.45 + i * 0.33) % 1;
    const cx = width * (0.25 + i * 0.25);
    const cy = height * (0.22 + (i % 2) * 0.08);
    ctx.strokeStyle = colors[i * 2] ?? colors[0];
    ctx.globalAlpha = 1 - life;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 8 + life * Math.min(40, width * 0.06), 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
}

function waveFlag(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, now: number): void {
  ctx.fillStyle = "#8a5a32";
  ctx.fillRect(x, y, Math.max(3, size * 0.08), size * 1.35);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + 2);
  ctx.quadraticCurveTo(x + size * 0.45, y + size * 0.05 + Math.sin(now * 6) * 3, x + size * 0.7, y + size * 0.22);
  ctx.lineTo(x, y + size * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function roundBox(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}
