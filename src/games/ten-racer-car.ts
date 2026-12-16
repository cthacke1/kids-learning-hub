import type { CarStyle } from "./ten-racer-logic";

/** Horn ids that match the garage catalog. Sounds are generated here. No audio files. */
export const HORN_IDS = ["beep", "toot", "honk", "chirp"] as const;

export type BodyKind = "sport" | "truck" | "buggy";

const PAINT: Record<string, string> = {
  red: "#e23b2f",
  blue: "#2f6fdd",
  green: "#2f9d57",
  yellow: "#f2c014",
  orange: "#f07a14",
  purple: "#7a45c4",
};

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

export function carMarkup(car: CarStyle, showFlame: boolean): string {
  const paint = paintHex(car.paint);
  const light = shade(paint, 48);
  const dark = shade(paint, -36);
  const id = `ten-paint-${stamp}`;
  stamp += 1;
  return `<svg viewBox="0 0 340 180" width="100%" height="100%" aria-hidden="true" focusable="false"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${light}"/><stop offset="0.45" stop-color="${paint}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs>${flameMarkup(car.flame, showFlame)}<ellipse cx="176" cy="158" rx="118" ry="8" fill="#241c16" opacity="0.16"/>${spoilerMarkup(car.spoiler)}<path d="M86 132 C86 108 112 96 142 92 L176 62 C188 52 230 52 246 66 L278 96 C312 100 322 116 318 134 Z" fill="url(#${id})" stroke="#241c16" stroke-width="4" stroke-linejoin="round"/><path d="M184 66 H232 L256 96 H176 Z" fill="#d7f4ff" stroke="#241c16" stroke-width="3"/><path d="M196 72 H226 L240 90 H190 Z" fill="#ffffff" opacity="0.55"/><path d="M118 108 H168" stroke="#fffdf8" stroke-width="5" stroke-linecap="round" opacity="0.55"/><rect x="78" y="112" width="14" height="16" rx="3" fill="#ffd0c8" stroke="#241c16" stroke-width="2"/><circle cx="304" cy="116" r="8" fill="#fff6c2" stroke="#241c16" stroke-width="2"/>${stickerMarkup(car.sticker)}${wheelMarkup(128, car.wheels)}${wheelMarkup(262, car.wheels)}</svg>`;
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
): void {
  if (width < 8) return;
  const paint = paintHex(car.paint);
  const light = shade(paint, 42);
  const dark = shade(paint, -32);
  const u = width / 100;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(u, u);
  ctx.fillStyle = "rgba(36,28,22,0.18)";
  ctx.beginPath();
  ctx.ellipse(0, -6, 46, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  if (boost) flameRear(ctx, car.flame, flicker);
  if (kind === "truck") drawTruck(ctx, paint, light, dark, car);
  else if (kind === "buggy") drawBuggy(ctx, paint, light, dark, car);
  else drawSport(ctx, paint, light, dark, car);
  ctx.restore();
}

function drawSport(ctx: CanvasRenderingContext2D, paint: string, light: string, dark: string, car: CarStyle): void {
  wheelRear(ctx, -32, car.wheels, 14);
  wheelRear(ctx, 32, car.wheels, 14);
  body(ctx, -38, -70, 76, 46, 10, paint, light, dark);
  body(ctx, -24, -98, 48, 32, 8, paint, light, dark);
  ctx.fillStyle = "#d7f4ff";
  ctx.strokeStyle = "#241c16";
  ctx.lineWidth = 2;
  roundRect(ctx, -18, -92, 36, 18, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  roundRect(ctx, -12, -88, 12, 7, 2);
  ctx.fill();
  lights(ctx, -26, 26, -34);
  spoilerRear(ctx, car.spoiler, 44, -98);
  stickerRear(ctx, car.sticker, 0, -52);
}

function drawTruck(ctx: CanvasRenderingContext2D, paint: string, light: string, dark: string, car: CarStyle): void {
  wheelRear(ctx, -34, car.wheels, 16);
  wheelRear(ctx, 34, car.wheels, 16);
  body(ctx, -42, -96, 84, 70, 8, paint, light, dark);
  ctx.fillStyle = "#d7f4ff";
  ctx.strokeStyle = "#241c16";
  ctx.lineWidth = 2;
  roundRect(ctx, -26, -88, 52, 22, 4);
  ctx.fill();
  ctx.stroke();
  lights(ctx, -30, 30, -32);
  spoilerRear(ctx, car.spoiler === "none" ? "small" : car.spoiler, 48, -96);
  stickerRear(ctx, car.sticker, 0, -48);
}

function drawBuggy(ctx: CanvasRenderingContext2D, paint: string, light: string, dark: string, car: CarStyle): void {
  wheelRear(ctx, -38, car.wheels, 22);
  wheelRear(ctx, 38, car.wheels, 22);
  ctx.fillStyle = dark;
  ctx.beginPath();
  ctx.ellipse(0, -58, 48, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = paint;
  ctx.beginPath();
  ctx.ellipse(0, -64, 44, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = light;
  ctx.beginPath();
  ctx.ellipse(-8, -74, 18, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#241c16";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, -64, 44, 32, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#d7f4ff";
  ctx.beginPath();
  ctx.ellipse(0, -78, 22, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  lights(ctx, -28, 28, -48);
  stickerRear(ctx, car.sticker, 0, -58);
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
  roundRect(ctx, x, y + 4, w, h, r);
  ctx.fill();
  ctx.fillStyle = paint;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.fillStyle = light;
  roundRect(ctx, x + 6, y + 4, w * 0.42, 8, 3);
  ctx.fill();
  ctx.strokeStyle = "#241c16";
  ctx.lineWidth = 2.5;
  roundRect(ctx, x, y, w, h, r);
  ctx.stroke();
}

function lights(ctx: CanvasRenderingContext2D, left: number, right: number, y: number): void {
  for (const cx of [left, right]) {
    ctx.fillStyle = "#ffd6cc";
    ctx.strokeStyle = "#241c16";
    ctx.lineWidth = 2;
    roundRect(ctx, cx - 8, y, 16, 12, 3);
    ctx.fill();
    ctx.stroke();
  }
}

function wheelRear(ctx: CanvasRenderingContext2D, cx: number, id: string, radius: number): void {
  const chunky = id === "chunky";
  const r = chunky ? radius + 4 : radius;
  ctx.fillStyle = "#241c16";
  ctx.beginPath();
  ctx.arc(cx, -r * 0.15, r, 0, Math.PI * 2);
  ctx.fill();
  if (id === "sport") {
    ctx.strokeStyle = "#e23b2f";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, -r * 0.15, r * 0.62, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = id === "star" ? "#f2c014" : id === "sport" ? "#ffffff" : "#dedede";
  ctx.strokeStyle = "#241c16";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, -r * 0.15, id === "star" ? r * 0.38 : r * 0.32, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  if (id === "star") {
    ctx.fillStyle = "#241c16";
    star(ctx, cx, -r * 0.15, r * 0.22);
  }
}

function spoilerRear(ctx: CanvasRenderingContext2D, id: string, span: number, roof: number): void {
  if (id === "none") return;
  const tall = id === "tall";
  const rise = tall ? 14 : 8;
  ctx.fillStyle = "#241c16";
  ctx.fillRect(-span * 0.28, roof - rise, 5, rise);
  ctx.fillRect(span * 0.18, roof - rise, 5, rise);
  roundRect(ctx, -span / 2, roof - rise - 7, span, 7, 2);
  ctx.fill();
}

function stickerRear(ctx: CanvasRenderingContext2D, id: string, x: number, y: number): void {
  if (id === "none") return;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = id === "heart" ? "#e23b2f" : "#f2c014";
  ctx.strokeStyle = "#241c16";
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
    star(ctx, 0, 0, 10);
    ctx.fillStyle = "#f2c014";
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function flameRear(ctx: CanvasRenderingContext2D, id: string, flicker: number): void {
  const big = id === "big";
  const h = (big ? 34 : 22) + Math.sin(flicker * 18) * 4;
  ctx.fillStyle = "#ff8a1e";
  ctx.beginPath();
  ctx.moveTo(-16, -8);
  ctx.quadraticCurveTo(-20, -h, 0, -h - 8);
  ctx.quadraticCurveTo(20, -h, 16, -8);
  ctx.fill();
  ctx.fillStyle = "#ffd15c";
  ctx.beginPath();
  ctx.moveTo(-8, -8);
  ctx.quadraticCurveTo(-6, -h * 0.6, 0, -h);
  ctx.quadraticCurveTo(6, -h * 0.6, 8, -8);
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

function flameMarkup(id: string, show: boolean): string {
  if (!show || id === "off") return "";
  const big = id === "big";
  const extra = big
    ? `<path d="M78 118 C48 112 54 150 84 146 C64 136 66 126 78 118 Z" fill="#ffd15c" stroke="#241c16" stroke-width="2"/>`
    : "";
  return `<path d="M74 104 C40 100 48 142 80 138 C58 126 60 114 74 104 Z" fill="#ff8a1e" stroke="#241c16" stroke-width="2"/>${extra}`;
}

function spoilerMarkup(id: string): string {
  if (id === "tall") return `<path d="M48 28 H96 L88 78 H62 Z" fill="#241c16"/>`;
  if (id === "small") return `<path d="M58 64 H98 L92 84 H68 Z" fill="#241c16"/>`;
  return "";
}

function stickerMarkup(id: string): string {
  if (id === "star") {
    return `<polygon points="214,104 218,114 230,114 220,121 224,132 214,125 204,132 208,121 198,114 210,114" fill="#f2c014" stroke="#241c16" stroke-width="1.5"/>`;
  }
  if (id === "bolt") {
    return `<polygon points="220,100 206,120 216,120 208,138 230,116 218,116" fill="#f2c014" stroke="#241c16" stroke-width="1.5"/>`;
  }
  if (id === "heart") {
    return `<path d="M214 132 C204 120 204 110 214 116 C224 110 224 120 214 132 Z" fill="#e23b2f" stroke="#241c16" stroke-width="1.5"/>`;
  }
  if (id === "flag") {
    return `<path d="M204 102 H228 L220 112 L228 122 H204 Z" fill="#f2c014" stroke="#241c16" stroke-width="1.5"/>`;
  }
  return "";
}

function wheelMarkup(cx: number, id: string): string {
  const chunky = id === "chunky";
  const radius = chunky ? 28 : 22;
  const hub = id === "star"
    ? `<polygon points="${cx},112 ${cx + 4},122 ${cx + 14},122 ${cx + 6},128 ${cx + 9},138 ${cx},132 ${cx - 9},138 ${cx - 6},128 ${cx - 14},122 ${cx - 4},122" fill="#f2c014" stroke="#241c16" stroke-width="1.5"/>`
    : `<circle cx="${cx}" cy="124" r="${id === "sport" ? 8 : 6}" fill="${id === "sport" ? "#ffffff" : "#dedede"}" stroke="#241c16" stroke-width="2"/>`;
  const ring = id === "sport"
    ? `<circle cx="${cx}" cy="124" r="14" fill="none" stroke="#e23b2f" stroke-width="3"/>`
    : "";
  return `<circle cx="${cx}" cy="124" r="${radius}" fill="#241c16"/>${ring}${hub}`;
}

function shade(hex: string, amount: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const channel = (shift: number) => Math.max(0, Math.min(255, ((n >> shift) & 255) + amount));
  const r = channel(16);
  const g = channel(8);
  const b = channel(0);
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}
