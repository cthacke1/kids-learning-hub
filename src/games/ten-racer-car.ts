import type { CarStyle } from "./ten-racer-logic";

/** Horn ids that match the garage catalog. Sounds are generated here. No audio files. */
export const HORN_IDS = ["beep", "toot", "honk", "chirp"] as const;

export type BodyKind = "sport" | "truck" | "buggy";

/** How the performance upgrades show up on the car. Drawing only. */
export type CarLook = { speed: number; torque: number; shocks: number };

const STOCK_LOOK: CarLook = { speed: 0, torque: 0, shocks: 0 };

const PAINT: Record<string, string> = {
  red: "#e23b2f",
  blue: "#2f6fdd",
  green: "#2f9d57",
  yellow: "#f2c014",
  orange: "#f07a14",
  purple: "#7a45c4",
};

const INK = "#241c16";

type HornNote = { freq: number; ms: number; gap: number };
type HornSpec = { type: OscillatorType; notes: HornNote[] };

const HORNS: Record<string, HornSpec> = {
  beep: { type: "sine", notes: [{ freq: 660, ms: 140, gap: 0 }] },
  toot: { type: "square", notes: [{ freq: 520, ms: 90, gap: 40 }, { freq: 780, ms: 150, gap: 0 }] },
  honk: { type: "sawtooth", notes: [{ freq: 196, ms: 240, gap: 0 }] },
  chirp: { type: "sine", notes: [{ freq: 740, ms: 70, gap: 30 }, { freq: 1046, ms: 120, gap: 0 }] },
};

let audio: AudioContext | null = null;
let stamp = 1;

export function paintHex(id: string): string {
  return PAINT[id] ?? PAINT.red;
}

export function playHorn(id: string): void {
  const spec = HORNS[id];
  if (!spec || typeof window === "undefined") return;
  tone(spec.notes, spec.type, 0.06);
}

/** A short whoosh when boost starts. Generated on the device. */
export function playBoost(): void {
  if (typeof window === "undefined") return;
  tone(
    [{ freq: 180, ms: 70, gap: 0 }, { freq: 360, ms: 120, gap: 0 }],
    "triangle",
    0.04,
  );
}

function tone(notes: HornNote[], type: OscillatorType, volume: number): void {
  const Ctx = window.AudioContext
    ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  try {
    if (!audio || audio.state === "closed") audio = new Ctx();
    void audio.resume();
    let time = audio.currentTime + 0.01;
    for (const note of notes) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(note.freq, time);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(volume, time + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + note.ms / 1000);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(time);
      osc.stop(time + note.ms / 1000 + 0.03);
      time += (note.ms + note.gap) / 1000;
    }
  } catch {
    /* This device has no working sound. The race still works. */
  }
}

export function carMarkup(car: CarStyle, showFlame: boolean, look: CarLook = STOCK_LOOK): string {
  const paint = paintHex(car.paint);
  const light = shade(paint, 52);
  const dark = shade(paint, -42);
  const id = `ten-paint-${stamp}`;
  stamp += 1;
  const speed = clampLook(look.speed);
  const torque = clampLook(look.torque);
  const shocks = clampLook(look.shocks);
  const chunky = car.wheels === "chunky";
  const wheelR = chunky ? 32 : car.wheels === "sport" ? 26 : 24;
  const lift = shocks * 7;
  const ground = 208;
  const wheelY = ground - wheelR;
  const wheelTop = wheelY - wheelR;
  const bodyBottom = wheelTop - lift;
  const roof = bodyBottom - 58;
  const rearX = 112;
  const frontX = 274;
  return `<svg viewBox="0 0 380 230" width="100%" height="100%" aria-hidden="true" focusable="false" data-wheels="${car.wheels}" data-spoiler="${car.spoiler}" data-flame="${car.flame}" data-speed="${speed}" data-torque="${torque}" data-shocks="${shocks}" data-wheel-r="${wheelR}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${light}"/><stop offset="0.42" stop-color="${paint}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs><ellipse cx="196" cy="${ground}" rx="132" ry="8" fill="${INK}" opacity="0.16"/>${sideFlame(car.flame, showFlame, bodyBottom)}${sideWheel(rearX, wheelY, wheelR, car.wheels)}${sideWheel(frontX, wheelY, wheelR, car.wheels)}${springsMarkup(shocks, rearX, frontX, bodyBottom, wheelTop)}<path d="M86 ${bodyBottom} L86 ${bodyBottom - 18} C86 ${bodyBottom - 46} 124 ${roof} 162 ${roof} L214 ${roof} C252 ${roof} 276 ${bodyBottom - 40} 300 ${bodyBottom - 22} L332 ${bodyBottom - 12} Q340 ${bodyBottom - 4} 324 ${bodyBottom} Z" fill="url(#${id})" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>${stripeMarkup(speed, roof, bodyBottom)}${scoopMarkup(torque, bodyBottom)}<path d="M156 ${roof + 10} H214 L238 ${bodyBottom - 26} H172 Z" fill="#d7f4ff" stroke="${INK}" stroke-width="3"/><path d="M168 ${roof + 16} H204 L214 ${bodyBottom - 32} H178 Z" fill="#ffffff" opacity="0.55"/>${spoilerMarkup(car.spoiler, roof, bodyBottom)}${sideSticker(car.sticker, bodyBottom)}<circle cx="318" cy="${bodyBottom - 16}" r="7" fill="#fff6c2" stroke="${INK}" stroke-width="2"/><rect x="92" y="${bodyBottom - 20}" width="12" height="10" rx="2" fill="#ffd0c8" stroke="${INK}" stroke-width="2"/></svg>`;
}

export function drawRearCar(
  ctx: CanvasRenderingContext2D,
  car: CarStyle,
  kind: BodyKind,
  x: number,
  y: number,
  width: number,
  boost: boolean,
  flicker = 0,
  look: CarLook = STOCK_LOOK,
  spin = 0,
): void {
  if (width < 8) return;
  const paint = paintHex(car.paint);
  const light = shade(paint, 46);
  const dark = shade(paint, -36);
  const u = width / 100;
  const tuned = {
    speed: clampLook(look.speed),
    torque: clampLook(look.torque),
    shocks: clampLook(look.shocks),
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(u, u);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.fillStyle = "rgba(36,28,22,0.2)";
  ctx.beginPath();
  ctx.ellipse(0, -2, 48, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  if (boost) flameRear(ctx, car.flame, flicker);
  if (kind === "truck") drawTruck(ctx, paint, light, dark, car, tuned, boost, spin);
  else if (kind === "buggy") drawBuggy(ctx, paint, light, dark, car, tuned, boost, spin);
  else drawSport(ctx, paint, light, dark, car, tuned, boost, spin);
  ctx.restore();
}

function drawSport(
  ctx: CanvasRenderingContext2D,
  paint: string,
  light: string,
  dark: string,
  car: CarStyle,
  look: CarLook,
  boost: boolean,
  spin: number,
): void {
  const ride = look.shocks * 3.2;
  const radius = wheelSize(car.wheels);
  const spread = car.wheels === "chunky" ? 40 : 34;
  const bb = -2 * radius - ride;
  axle(ctx, spread, radius, look.shocks);
  if (look.shocks > 0) wishbone(ctx, spread, radius, bb);
  wheelRear(ctx, -spread, car.wheels, radius, spin);
  wheelRear(ctx, spread, car.wheels, radius, spin);
  suspension(ctx, spread, radius, ride, look.shocks);
  if (ride < 6) {
    fender(ctx, -spread, -radius, radius + 3, paint);
    fender(ctx, spread, -radius, radius + 3, paint);
  }
  body(ctx, -42, bb - 38, 84, 40, 12, paint, light, dark);
  body(ctx, -28, bb - 70, 56, 36, 10, paint, light, dark);
  glass(ctx, -20, bb - 64, 40, 20);
  if (look.speed >= 2) trunkStripe(ctx, 0, bb - 34, look.speed);
  tailLamps(ctx, -30, 30, bb - 10, boost);
  bumper(ctx, bb, look.torque);
  exhausts(ctx, bb, look.speed, boost);
  spoilerRear(ctx, car.spoiler, 52, bb - 70);
  stickerRear(ctx, car.sticker, 0, bb - 22);
}

function drawTruck(
  ctx: CanvasRenderingContext2D,
  paint: string,
  light: string,
  dark: string,
  car: CarStyle,
  look: CarLook,
  boost: boolean,
  spin: number,
): void {
  const ride = look.shocks * 2.6;
  const radius = wheelSize(car.wheels) + 1;
  const spread = 38;
  const bb = -2 * radius - ride;
  axle(ctx, spread, radius, look.shocks);
  if (look.shocks > 0) wishbone(ctx, spread, radius, bb);
  wheelRear(ctx, -spread, car.wheels, radius, spin);
  wheelRear(ctx, spread, car.wheels, radius, spin);
  suspension(ctx, spread, radius, ride, look.shocks);
  body(ctx, -46, bb - 62, 92, 64, 8, paint, light, dark);
  ctx.fillStyle = dark;
  roundRect(ctx, -40, bb - 28, 80, 16, 3);
  ctx.fill();
  glass(ctx, -30, bb - 54, 60, 20);
  if (look.speed >= 2) trunkStripe(ctx, 0, bb - 24, look.speed);
  tailLamps(ctx, -34, 34, bb - 8, boost);
  bumper(ctx, bb, Math.max(2, look.torque));
  spoilerRear(ctx, car.spoiler === "none" ? "small" : car.spoiler, 58, bb - 62);
  stickerRear(ctx, car.sticker, 0, bb - 40);
}

function drawBuggy(
  ctx: CanvasRenderingContext2D,
  paint: string,
  light: string,
  dark: string,
  car: CarStyle,
  look: CarLook,
  boost: boolean,
  spin: number,
): void {
  const ride = look.shocks * 2.2;
  const radius = wheelSize(car.wheels) + 6;
  const spread = 42;
  axle(ctx, spread, radius, look.shocks);
  if (look.shocks > 0) wishbone(ctx, spread, radius, -2 * radius - ride);
  wheelRear(ctx, -spread, car.wheels, radius, spin);
  wheelRear(ctx, spread, car.wheels, radius, spin);
  suspension(ctx, spread, radius, ride + 4, look.shocks);
  const cy = -2 * radius - 2 - ride;
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(0, cy + 6, 36, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = paint;
  ctx.beginPath();
  ctx.ellipse(0, cy, 34, 26, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.ellipse(-8, cy - 10, 14, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, cy, 34, 26, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-22, cy + 8);
  ctx.lineTo(-22, cy - 30);
  ctx.lineTo(22, cy - 30);
  ctx.lineTo(22, cy + 8);
  ctx.stroke();
  glass(ctx, -16, cy - 22, 32, 16);
  tailLamps(ctx, -26, 26, cy + 10, boost);
  if (look.speed >= 2) trunkStripe(ctx, 0, cy - 4, look.speed);
  stickerRear(ctx, car.sticker, 0, cy + 2);
}

function wishbone(ctx: CanvasRenderingContext2D, spread: number, radius: number, bodyY: number): void {
  ctx.strokeStyle = "#3e4654";
  ctx.lineWidth = 3;
  for (const side of [-1, 1]) {
    const hubX = side * spread;
    ctx.beginPath();
    ctx.moveTo(hubX * 0.42, bodyY + 6);
    ctx.lineTo(hubX, -radius);
    ctx.moveTo(hubX * 0.12, bodyY + 6);
    ctx.lineTo(hubX, -radius);
    ctx.stroke();
  }
}

function axle(ctx: CanvasRenderingContext2D, spread: number, radius: number, shocks: number): void {
  if (shocks <= 0) return;
  ctx.strokeStyle = "#5c6772";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-spread + 2, -radius);
  ctx.lineTo(spread - 2, -radius);
  ctx.stroke();
}

function suspension(ctx: CanvasRenderingContext2D, spread: number, radius: number, ride: number, shocks: number): void {
  if (shocks <= 0 || ride < 6) return;
  const wheelTop = -2 * radius;
  const top = wheelTop - ride + 3;
  spring(ctx, -spread + radius * 0.15, top, wheelTop);
  spring(ctx, spread - radius * 0.15, top, wheelTop);
}

function spring(ctx: CanvasRenderingContext2D, x: number, top: number, bottom: number): void {
  const coils = 4;
  const span = bottom - top;
  if (span < 6) return;
  ctx.strokeStyle = "#5c6772";
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x, top);
  for (let i = 0; i < coils; i += 1) {
    const y = top + (span * (i + 0.5)) / coils;
    ctx.lineTo(x + (i % 2 === 0 ? 5 : -5), y);
  }
  ctx.lineTo(x, bottom);
  ctx.stroke();
}

function fender(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, paint: string): void {
  ctx.strokeStyle = paint;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function body(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  paint: string,
  light: string,
  dark: string,
): void {
  ctx.fillStyle = dark;
  roundRect(ctx, x + 2, y + 5, w - 4, h, r);
  ctx.fill();
  const gradient = ctx.createLinearGradient(x, y, x, y + h);
  gradient.addColorStop(0, light);
  gradient.addColorStop(0.45, paint);
  gradient.addColorStop(1, dark);
  ctx.fillStyle = gradient;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  roundRect(ctx, x + w * 0.12, y + 4, w * 0.34, Math.max(4, h * 0.16), 3);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  roundRect(ctx, x, y, w, h, r);
  ctx.stroke();
}

function glass(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = "#b9e7fb";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  roundRect(ctx, x + 3, y + 3, w * 0.28, h * 0.35, 2);
  ctx.fill();
}

function trunkStripe(ctx: CanvasRenderingContext2D, x: number, y: number, speed: number): void {
  ctx.fillStyle = "rgba(255,253,248,0.88)";
  ctx.fillRect(x - 2, y, 4, 22);
  if (speed >= 4) {
    ctx.fillRect(x - 10, y + 2, 3, 18);
    ctx.fillRect(x + 7, y + 2, 3, 18);
  }
}

function tailLamps(ctx: CanvasRenderingContext2D, left: number, right: number, y: number, boost: boolean): void {
  for (const cx of [left, right]) {
    ctx.fillStyle = boost ? "#ffd15c" : "#ff5a4a";
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, y, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = boost ? "#fff6c2" : "#ffd0c8";
    ctx.beginPath();
    ctx.arc(cx - 1.5, y - 1.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function bumper(ctx: CanvasRenderingContext2D, y: number, torque: number): void {
  ctx.fillStyle = "#2c313a";
  roundRect(ctx, -36, y - 4, 72, 8, 3);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  roundRect(ctx, -36, y - 4, 72, 8, 3);
  ctx.stroke();
  if (torque < 2) return;
  const fins = torque >= 4 ? 5 : 3;
  ctx.fillStyle = INK;
  for (let i = 0; i < fins; i += 1) {
    const x = -16 + (i * 32) / Math.max(1, fins - 1);
    ctx.fillRect(x, y + 3, 3, 6 + torque);
  }
}

function exhausts(ctx: CanvasRenderingContext2D, y: number, speed: number, boost: boolean): void {
  if (speed < 3 && !boost) return;
  for (const x of [-22, 22]) {
    ctx.fillStyle = "#1b1f26";
    ctx.beginPath();
    ctx.arc(x, y + 2, 3.2, 0, Math.PI * 2);
    ctx.fill();
    if (boost) {
      ctx.fillStyle = "#ffd15c";
      ctx.beginPath();
      ctx.arc(x, y + 2, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function wheelSize(id: string): number {
  if (id === "chunky") return 20;
  if (id === "sport") return 16;
  return 14.5;
}

function wheelRear(ctx: CanvasRenderingContext2D, cx: number, id: string, radius: number, spin: number): void {
  const cy = -radius;
  ctx.fillStyle = "#1b1a18";
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#3a342e";
  ctx.lineWidth = Math.max(2, radius * 0.16);
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.78, 0, Math.PI * 2);
  ctx.stroke();
  if (id === "sport") {
    ctx.strokeStyle = "#e23b2f";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.62, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = id === "star" ? "#f2c014" : id === "sport" ? "#f7f8fb" : "#d5d8df";
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(spin);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.6;
  const spokes = id === "sport" ? 5 : 3;
  for (let i = 0; i < spokes; i += 1) {
    const angle = (i / spokes) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle) * radius * 0.36, Math.sin(angle) * radius * 0.36);
    ctx.stroke();
  }
  ctx.restore();
  ctx.fillStyle = "#f7f8fb";
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.12, 0, Math.PI * 2);
  ctx.fill();
  if (id === "star") {
    ctx.fillStyle = "#f2c014";
    star(ctx, cx, cy, radius * 0.24);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.stroke();
}

function spoilerRear(ctx: CanvasRenderingContext2D, id: string, span: number, roof: number): void {
  if (id === "none") return;
  const tall = id === "tall";
  const rise = tall ? 18 : 9;
  const wingY = roof - rise;
  ctx.fillStyle = INK;
  ctx.fillRect(-span * 0.28, wingY, 4, rise);
  ctx.fillRect(span * 0.22, wingY, 4, rise);
  roundRect(ctx, -span * 0.62, wingY - 7, span * 1.24, 8, 2);
  ctx.fill();
  ctx.fillStyle = "#3a342e";
  roundRect(ctx, -span * 0.5, wingY - 5, span, 3, 1);
  ctx.fill();
  if (!tall) return;
  ctx.fillStyle = INK;
  ctx.fillRect(-span * 0.62, wingY - 14, 4, 16);
  ctx.fillRect(span * 0.62 - 4, wingY - 14, 4, 16);
}

function stickerRear(ctx: CanvasRenderingContext2D, id: string, x: number, y: number): void {
  if (id === "none") return;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = id === "heart" ? "#e23b2f" : "#f2c014";
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  if (id === "heart") {
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.bezierCurveTo(-14, -2, -8, -12, 0, -6);
    ctx.bezierCurveTo(8, -12, 14, -2, 0, 8);
    ctx.fill();
    ctx.stroke();
  } else if (id === "bolt") {
    ctx.beginPath();
    ctx.moveTo(4, -12);
    ctx.lineTo(-6, 1);
    ctx.lineTo(1, 1);
    ctx.lineTo(-4, 12);
    ctx.lineTo(8, -2);
    ctx.lineTo(1, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (id === "flag") {
    ctx.beginPath();
    ctx.moveTo(-8, -8);
    ctx.lineTo(10, -8);
    ctx.lineTo(6, 0);
    ctx.lineTo(10, 8);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    star(ctx, 0, 0, 9);
    ctx.stroke();
  }
  ctx.restore();
}

function flameRear(ctx: CanvasRenderingContext2D, id: string, flicker: number): void {
  const big = id === "big";
  const h = (big ? 28 : 18) + Math.sin(flicker * 18) * 4;
  jet(ctx, -46, -8, h * 0.85, big ? 12 : 8);
  jet(ctx, 46, -8, h * 0.75, big ? 12 : 8);
  jet(ctx, 0, 4, h * 0.45, big ? 10 : 7);
}

function jet(ctx: CanvasRenderingContext2D, x: number, y: number, length: number, width: number): void {
  ctx.fillStyle = "#ff7a18";
  ctx.beginPath();
  ctx.moveTo(x - width, y);
  ctx.quadraticCurveTo(x - width * 0.4, y + length * 0.55, x, y + length);
  ctx.quadraticCurveTo(x + width * 0.4, y + length * 0.55, x + width, y);
  ctx.fill();
  ctx.fillStyle = "#ffe27a";
  ctx.beginPath();
  ctx.moveTo(x - width * 0.45, y);
  ctx.quadraticCurveTo(x, y + length * 0.45, x + width * 0.45, y);
  ctx.fill();
}

function star(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number): void {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const rad = -Math.PI / 2 + (i * Math.PI) / 5;
    const dist = i % 2 === 0 ? r : r * 0.45;
    const px = cx + Math.cos(rad) * dist;
    const py = cy + Math.sin(rad) * dist;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function springsMarkup(shocks: number, rearX: number, frontX: number, bodyBottom: number, wheelTop: number): string {
  if (shocks <= 0) return "";
  const coil = (x: number) => {
    const top = bodyBottom + 2;
    const bottom = wheelTop + 1;
    const span = bottom - top;
    if (span < 8) return "";
    let d = `M${x} ${top.toFixed(1)}`;
    for (let i = 0; i < 5; i += 1) {
      const y = top + (span * (i + 0.5)) / 5;
      const sx = x + (i % 2 === 0 ? 7 : -7);
      d += ` L${sx} ${y.toFixed(1)}`;
    }
    d += ` L${x} ${bottom.toFixed(1)}`;
    return `<path d="${d}" fill="none" stroke="#5c6772" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  };
  return `<g data-part="springs">${coil(rearX)}${coil(frontX)}</g>`;
}

function sideFlame(id: string, show: boolean, bodyBottom: number): string {
  if (!show || id === "off") return "";
  const big = id === "big";
  const y = bodyBottom - 8;
  const extra = big
    ? `<path d="M70 ${y + 6} C36 ${y} 42 ${y + 36} 74 ${y + 30} C54 ${y + 22} 56 ${y + 12} 70 ${y + 6} Z" fill="#ffd15c" stroke="${INK}" stroke-width="2"/>`
    : "";
  return `<g data-part="flame"><path d="M78 ${y} C40 ${y - 4} 46 ${y + 34} 82 ${y + 28} C58 ${y + 18} 60 ${y + 8} 78 ${y} Z" fill="#ff8a1e" stroke="${INK}" stroke-width="2"/>${extra}</g>`;
}

function spoilerMarkup(id: string, roof: number, bodyBottom: number): string {
  if (id === "none") return "";
  const tall = id === "tall";
  const wingY = tall ? roof - 28 : roof - 6;
  const strutBottom = bodyBottom - 20;
  return `<g data-part="spoiler"><rect x="78" y="${wingY}" width="6" height="${strutBottom - wingY}" fill="${INK}"/><rect x="112" y="${wingY}" width="6" height="${strutBottom - wingY}" fill="${INK}"/><rect x="62" y="${wingY - 8}" width="70" height="10" rx="3" fill="${INK}"/>${tall ? `<rect x="60" y="${wingY - 16}" width="6" height="20" fill="${INK}"/><rect x="128" y="${wingY - 16}" width="6" height="20" fill="${INK}"/>` : ""}</g>`;
}

function stripeMarkup(speed: number, roof: number, bodyBottom: number): string {
  if (speed < 2) return "";
  const y = roof + 18;
  const extra = speed >= 4
    ? `<path d="M150 ${y + 8} Q210 ${bodyBottom - 18} 312 ${bodyBottom - 16}" fill="none" stroke="#fffdf8" stroke-width="3" stroke-linecap="round" opacity="0.8"/>`
    : "";
  return `<g data-part="stripe"><path d="M148 ${y} Q214 ${bodyBottom - 8} 318 ${bodyBottom - 14}" fill="none" stroke="#fffdf8" stroke-width="6" stroke-linecap="round" opacity="0.85"/>${extra}</g>`;
}

function scoopMarkup(torque: number, bodyBottom: number): string {
  if (torque < 1) return "";
  const h = 7 + torque * 2;
  const y = bodyBottom - 24 - h;
  return `<g data-part="scoop"><ellipse cx="292" cy="${y + h}" rx="18" ry="${h}" fill="#241c16" opacity="0.25"/><ellipse cx="292" cy="${y + h * 0.7}" rx="14" ry="${Math.max(4, h * 0.55)}" fill="#fffdf8" opacity="0.35" stroke="${INK}" stroke-width="2"/></g>`;
}

function sideSticker(id: string, bodyBottom: number): string {
  const y = bodyBottom - 18;
  if (id === "star") {
    return `<polygon points="196,${y - 16} 200,${y - 6} 212,${y - 6} 202,${y + 1} 206,${y + 12} 196,${y + 5} 186,${y + 12} 190,${y + 1} 180,${y - 6} 192,${y - 6}" fill="#f2c014" stroke="${INK}" stroke-width="1.5"/>`;
  }
  if (id === "bolt") {
    return `<polygon points="204,${y - 16} 190,${y} 200,${y} 192,${y + 16} 214,${y - 4} 202,${y - 4}" fill="#f2c014" stroke="${INK}" stroke-width="1.5"/>`;
  }
  if (id === "heart") {
    return `<path d="M196 ${y + 12} C186 ${y} 186 ${y - 10} 196 ${y - 4} C206 ${y - 10} 206 ${y} 196 ${y + 12} Z" fill="#e23b2f" stroke="${INK}" stroke-width="1.5"/>`;
  }
  if (id === "flag") {
    return `<path d="M184 ${y - 12} H210 L202 ${y - 2} L210 ${y + 8} H184 Z" fill="#f2c014" stroke="${INK}" stroke-width="1.5"/>`;
  }
  return "";
}

function sideWheel(cx: number, cy: number, radius: number, id: string): string {
  const hub = id === "star" ? "#f2c014" : id === "sport" ? "#ffffff" : "#dedede";
  const ring = id === "sport"
    ? `<circle cx="${cx}" cy="${cy}" r="${Math.round(radius * 0.62)}" fill="none" stroke="#e23b2f" stroke-width="3"/>`
    : "";
  const starHub = id === "star"
    ? `<polygon points="${cx},${cy - 8} ${cx + 3},${cy - 2} ${cx + 9},${cy - 2} ${cx + 4},${cy + 2} ${cx + 6},${cy + 8} ${cx},${cy + 4} ${cx - 6},${cy + 8} ${cx - 4},${cy + 2} ${cx - 9},${cy - 2} ${cx - 3},${cy - 2}" fill="${INK}"/>`
    : "";
  return `<g data-part="wheel"><circle cx="${cx}" cy="${cy}" r="${radius}" fill="#1b1a18" stroke="${INK}" stroke-width="3"/><circle cx="${cx}" cy="${cy}" r="${Math.round(radius * 0.72)}" fill="none" stroke="#3a342e" stroke-width="4"/>${ring}<circle cx="${cx}" cy="${cy}" r="${Math.round(radius * 0.38)}" fill="${hub}" stroke="${INK}" stroke-width="2"/>${starHub}</g>`;
}

function clampLook(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.min(5, Math.floor(value));
}

function shade(hex: string, amount: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const channel = (shift: number) => Math.max(0, Math.min(255, ((n >> shift) & 255) + amount));
  const r = channel(16);
  const g = channel(8);
  const b = channel(0);
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}
