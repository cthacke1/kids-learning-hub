/** Pseudo-3D chase view for Ten Racer. Canvas only. No images. */

import { drawRearCar } from "./ten-racer-car";
import {
  SEGMENT_M,
  TRACK_METERS,
  sampleAt,
  type Driver,
  type RaceWorld,
  type RoadPoint,
} from "./ten-racer-race";

const ROWS = 48;
const FOCAL = 5.6;
const CURVE = 0.078;

type Edge = {
  y: number;
  half: number;
  cx: number;
  scale: number;
  dist: number;
  sample: RoadPoint;
};

const TREE = ["#2f8a45", "#3e9d4e", "#67a33a"];
const BALLOON = ["#e23b2f", "#f2c014", "#7a45c4", "#2f6fdd"];

export function drawRaceFrame(
  ctx: CanvasRenderingContext2D,
  world: RaceWorld,
  width: number,
  height: number,
  now: number,
): void {
  const you = world.drivers.find((driver) => driver.id === "you");
  if (!you || width < 8 || height < 8) return;
  const horizon = height * 0.36;
  const bottom = height * 0.98;
  const edges = projectEdges(you.distance, width, horizon, bottom);
  sky(ctx, width, height, horizon, now);
  road(ctx, edges, width, you.distance);
  props(ctx, edges, you.distance);
  cars(ctx, world, you, edges, width, height, now);
  if (world.phase === "countdown") lights(ctx, width, height, world.countdown);
  if (world.phase === "done") celebrate(ctx, width, height, now);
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
    const hill = (sample.y - cam.y) * scale * 0.5;
    edges.push({
      y: horizon + (bottom - horizon) * t - hill,
      half: width * 0.5 * scale,
      cx: width / 2 + shift * scale * width * 0.34,
      scale,
      dist,
      sample,
    });
  }
  return edges;
}

function sky(ctx: CanvasRenderingContext2D, width: number, height: number, horizon: number, now: number): void {
  const gradient = ctx.createLinearGradient(0, 0, 0, horizon + 8);
  gradient.addColorStop(0, "#5eb6f2");
  gradient.addColorStop(0.55, "#b7e4fb");
  gradient.addColorStop(1, "#ffe6b0");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#ffe56a";
  ctx.beginPath();
  ctx.arc(width * 0.8, height * 0.12, Math.max(18, width * 0.045), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,229,106,0.35)";
  ctx.beginPath();
  ctx.arc(width * 0.8, height * 0.12, Math.max(28, width * 0.07), 0, Math.PI * 2);
  ctx.fill();
  hillLine(ctx, width, horizon, height * 0.05, "#9fd0dc", now * 2);
  hillLine(ctx, width, horizon + 4, height * 0.045, "#8fbf6e", now * 4 + 40);
  cloud(ctx, ((now * 18) % (width + 160)) - 80, height * 0.1, width * 0.05);
  cloud(ctx, ((now * 12 + width * 0.45) % (width + 180)) - 90, height * 0.16, width * 0.038);
  cloud(ctx, ((now * 8 + width * 0.2) % (width + 200)) - 100, height * 0.08, width * 0.03);
}

function hillLine(ctx: CanvasRenderingContext2D, width: number, base: number, amp: number, color: string, shift: number): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, base);
  for (let x = 0; x <= width; x += 16) {
    const y = base - amp - Math.sin((x + shift) * 0.01) * amp - Math.sin((x + shift) * 0.004) * amp * 0.6;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, base + 2);
  ctx.lineTo(0, base + 2);
  ctx.closePath();
  ctx.fill();
}

function cloud(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.fillStyle = "rgba(255,253,248,0.95)";
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.arc(x + r * 0.9, y + r * 0.15, r * 0.75, 0, Math.PI * 2);
  ctx.arc(x - r * 0.85, y + r * 0.2, r * 0.65, 0, Math.PI * 2);
  ctx.fill();
}

function road(ctx: CanvasRenderingContext2D, edges: Edge[], width: number, distance: number): void {
  const base = Math.floor(distance / SEGMENT_M);
  for (let n = ROWS; n >= 1; n -= 1) {
    const far = edges[n];
    const near = edges[n - 1];
    if (!far || !near) continue;
    if (near.y - far.y < 0.4) continue;
    const band = base + n;
    ctx.fillStyle = band % 2 === 0 ? "#3f9d49" : "#69c15d";
    ctx.fillRect(0, far.y, width, near.y - far.y + 1);
    const rumble = band % 2 === 0 ? "#f7f3ea" : "#e23b2f";
    fillRoad(ctx, near, far, 1.16, rumble);
    const finish = near.dist >= TRACK_METERS - SEGMENT_M && far.dist <= TRACK_METERS + SEGMENT_M;
    if (finish) checkers(ctx, near, far, band);
    else fillRoad(ctx, near, far, 1, "#454c5c");
    if (!finish && band % 4 === 0) dash(ctx, near, far, 0, 0.07, "#f2c14b");
    if (!finish && band % 3 === 0) {
      dash(ctx, near, far, -0.32, 0.025, "rgba(255,253,248,0.9)");
      dash(ctx, near, far, 0.32, 0.025, "rgba(255,253,248,0.9)");
    }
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
  const cols = 8;
  for (let c = 0; c < cols; c += 1) {
    const a = -1 + (c / cols) * 2;
    const b = -1 + ((c + 1) / cols) * 2;
    ctx.fillStyle = (c + band) % 2 === 0 ? "#241c16" : "#fffdf8";
    ctx.beginPath();
    ctx.moveTo(near.cx + near.half * a, near.y);
    ctx.lineTo(near.cx + near.half * b, near.y);
    ctx.lineTo(far.cx + far.half * b, far.y);
    ctx.lineTo(far.cx + far.half * a, far.y);
    ctx.closePath();
    ctx.fill();
  }
}

function props(ctx: CanvasRenderingContext2D, edges: Edge[], distance: number): void {
  const base = Math.floor(distance / SEGMENT_M);
  for (let n = ROWS - 1; n >= 2; n -= 1) {
    const edge = edges[n];
    if (!edge || edge.scale < 0.08) continue;
    const band = base + n;
    if (band % 6 === 0) tree(ctx, edge.cx - edge.half * 1.7, edge.y, edge.scale * 150, band);
    if (band % 6 === 3) tree(ctx, edge.cx + edge.half * 1.7, edge.y, edge.scale * 140, band + 1);
    if (band % 9 === 4) bush(ctx, edge.cx - edge.half * 1.35, edge.y, edge.scale * 70);
    if (band % 11 === 7) balloon(ctx, edge.cx + edge.half * 1.9, edge.y, edge.scale * 90, band);
    if (edge.dist > TRACK_METERS - 24 && edge.dist < TRACK_METERS + 8) banner(ctx, edge);
  }
}

function tree(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, band: number): void {
  const h = Math.max(8, size);
  ctx.fillStyle = "#8a5a32";
  ctx.fillRect(x - h * 0.08, y - h * 0.45, h * 0.16, h * 0.45);
  ctx.fillStyle = TREE[Math.abs(band) % TREE.length] ?? TREE[0];
  ctx.beginPath();
  ctx.arc(x, y - h * 0.62, h * 0.28, 0, Math.PI * 2);
  ctx.arc(x - h * 0.16, y - h * 0.48, h * 0.2, 0, Math.PI * 2);
  ctx.arc(x + h * 0.16, y - h * 0.5, h * 0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#241c16";
  ctx.lineWidth = Math.max(1, h * 0.04);
  ctx.stroke();
}

function bush(ctx: CanvasRenderingContext2D, x: number, y: number, size: number): void {
  const r = Math.max(4, size * 0.22);
  ctx.fillStyle = "#2f8f46";
  ctx.beginPath();
  ctx.arc(x, y - r, r, 0, Math.PI * 2);
  ctx.arc(x + r * 0.8, y - r * 0.4, r * 0.75, 0, Math.PI * 2);
  ctx.fill();
}

function balloon(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, band: number): void {
  const r = Math.max(4, size * 0.18);
  ctx.strokeStyle = "#241c16";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - r * 2.2);
  ctx.stroke();
  ctx.fillStyle = BALLOON[Math.abs(band) % BALLOON.length] ?? BALLOON[0];
  ctx.beginPath();
  ctx.arc(x, y - r * 3, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function banner(ctx: CanvasRenderingContext2D, edge: Edge): void {
  const w = edge.half * 1.3;
  const h = Math.max(10, edge.scale * 70);
  const y = edge.y - h * 1.6;
  ctx.fillStyle = "#241c16";
  ctx.fillRect(edge.cx - w, y, w * 2, h);
  ctx.fillStyle = "#fffdf8";
  const cell = w / 6;
  for (let c = 0; c < 12; c += 1) {
    if (c % 2 === 0) ctx.fillRect(edge.cx - w + c * cell, y, cell, h / 2);
    else ctx.fillRect(edge.cx - w + c * cell, y + h / 2, cell, h / 2);
  }
}

function cars(
  ctx: CanvasRenderingContext2D,
  world: RaceWorld,
  you: Driver,
  edges: Edge[],
  width: number,
  height: number,
  now: number,
): void {
  const rivals = world.drivers
    .filter((driver) => driver.id !== "you" && driver.distance > you.distance + 1)
    .sort((a, b) => b.distance - a.distance);
  for (const rival of rivals) {
    const ahead = (rival.distance - you.distance) / SEGMENT_M;
    if (ahead > ROWS - 1) continue;
    const edge = edgeAt(edges, ahead);
    if (!edge) continue;
    const lane = (rival.x - 1) * edge.half * 0.55;
    const size = Math.max(12, Math.min(width * 0.16, edge.half * 0.42));
    drawRearCar(ctx, rival.car, rival.kind, edge.cx + lane, edge.y, size, rival.boostLeft > 0, now);
  }
  const lean = (you.lane - you.x) * -0.18;
  const carW = Math.max(72, width * 0.2);
  ctx.save();
  ctx.translate(width / 2 + (you.x - 1) * width * 0.16, height * 0.96);
  ctx.rotate(lean);
  drawRearCar(ctx, you.car, "sport", 0, 0, carW, you.boostLeft > 0, now);
  ctx.restore();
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

function lights(ctx: CanvasRenderingContext2D, width: number, height: number, countdown: number): void {
  const go = countdown <= 0.7;
  const lit = go ? 3 : countdown > 2.7 ? 1 : countdown > 1.7 ? 2 : 3;
  const y = height * 0.22;
  const r = Math.max(10, width * 0.028);
  const gap = r * 2.6;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(width / 2 + (i - 1) * gap, y, r, 0, Math.PI * 2);
    ctx.fillStyle = i < lit ? (go ? "#3dce6e" : "#e23b2f") : "#3a332c";
    ctx.fill();
    ctx.strokeStyle = "#241c16";
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

function celebrate(ctx: CanvasRenderingContext2D, width: number, height: number, now: number): void {
  const colors = ["#e23b2f", "#f2c014", "#2f6fdd", "#2f9d57", "#7a45c4", "#fffdf8"];
  for (let i = 0; i < 26; i += 1) {
    const x = (Math.sin(i * 1.7) * 0.5 + 0.5) * width;
    const speed = 40 + (i % 5) * 18;
    const y = ((now * speed + i * 37) % (height + 30)) - 20;
    ctx.fillStyle = colors[i % colors.length] ?? colors[0];
    ctx.fillRect(x, y, 8 + (i % 3) * 3, 12);
  }
}
