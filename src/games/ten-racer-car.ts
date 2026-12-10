import type { CarStyle } from "./ten-racer-logic";

/** Horn ids that match the garage catalog. Sounds are generated here. No audio files. */
export const HORN_IDS = ["beep", "toot", "honk", "chirp"] as const;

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

export function playHorn(id: string): void {
  const spec = HORNS[id];
  if (!spec || typeof window === "undefined") return;
  const Ctx = window.AudioContext
    ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  try {
    if (!audio || audio.state === "closed") audio = new Ctx();
    void audio.resume();
    let time = audio.currentTime + 0.01;
    for (const note of spec.notes) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = spec.type;
      osc.frequency.setValueAtTime(note.freq, time);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(0.06, time + 0.02);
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
  const paint = PAINT[car.paint] ?? PAINT.red;
  return `<svg viewBox="0 0 240 120" width="100%" height="100%" aria-hidden="true" focusable="false">${flameMarkup(car.flame, showFlame)}${spoilerMarkup(car.spoiler)}<ellipse cx="120" cy="108" rx="78" ry="6" fill="#241c16" opacity="0.15"/><rect x="52" y="50" width="146" height="34" rx="16" fill="${paint}" stroke="#241c16" stroke-width="3"/><path d="M84 50 L104 30 H152 L170 50 Z" fill="${paint}" stroke="#241c16" stroke-width="3" stroke-linejoin="round"/><path d="M110 34 H146 L160 48 H106 Z" fill="#d7f1ff" stroke="#241c16" stroke-width="3"/>${stickerMarkup(car.sticker)}${wheelMarkup(78, car.wheels)}${wheelMarkup(168, car.wheels)}</svg>`;
}

function flameMarkup(id: string, show: boolean): string {
  if (!show || id === "off") return "";
  const big = id === "big";
  const extra = big
    ? `<path d="M58 70 C36 66 40 96 62 92 C48 84 50 76 58 70 Z" fill="#ffd15c" stroke="#241c16" stroke-width="2"/>`
    : "";
  return `<path d="M54 58 C28 56 34 88 58 86 C42 76 44 66 54 58 Z" fill="#ff8a1e" stroke="#241c16" stroke-width="2"/>${extra}`;
}

function spoilerMarkup(id: string): string {
  if (id === "tall") {
    return `<path d="M28 26 H62 L56 52 H40 Z" fill="#241c16"/>`;
  }
  if (id === "small") {
    return `<path d="M36 42 H64 L60 52 H44 Z" fill="#241c16"/>`;
  }
  return "";
}

function stickerMarkup(id: string): string {
  if (id === "star") {
    return `<polygon points="168,58 171,66 180,66 173,71 176,80 168,75 160,80 163,71 156,66 165,66" fill="#f2c014" stroke="#241c16" stroke-width="1.5"/>`;
  }
  if (id === "bolt") {
    return `<polygon points="172,56 162,72 170,72 164,86 180,68 172,68" fill="#f2c014" stroke="#241c16" stroke-width="1.5"/>`;
  }
  if (id === "heart") {
    return `<path d="M168 80 C160 70 160 62 168 66 C176 62 176 70 168 80 Z" fill="#e23b2f" stroke="#241c16" stroke-width="1.5"/>`;
  }
  if (id === "flag") {
    return `<path d="M160 58 H178 L172 66 L178 74 H160 Z" fill="#f2c014" stroke="#241c16" stroke-width="1.5"/>`;
  }
  return "";
}

function wheelMarkup(cx: number, id: string): string {
  const chunky = id === "chunky";
  const radius = chunky ? 22 : 16;
  const hub = id === "star"
    ? `<polygon points="${cx},78 ${cx + 3},86 ${cx + 11},86 ${cx + 5},91 ${cx + 7},99 ${cx},94 ${cx - 7},99 ${cx - 5},91 ${cx - 11},86 ${cx - 3},86" fill="#f2c014" stroke="#241c16" stroke-width="1.5"/>`
    : `<circle cx="${cx}" cy="88" r="${id === "sport" ? 6 : 5}" fill="${id === "sport" ? "#ffffff" : "#dedede"}" stroke="#241c16" stroke-width="2"/>`;
  const ring = id === "sport"
    ? `<circle cx="${cx}" cy="88" r="11" fill="none" stroke="#e23b2f" stroke-width="3"/>`
    : "";
  return `<circle cx="${cx}" cy="88" r="${radius}" fill="#241c16"/>${ring}${hub}`;
}
