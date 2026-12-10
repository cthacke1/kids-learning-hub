export type FingerId = "lp" | "lr" | "lm" | "li" | "ri" | "rm" | "rr" | "rp" | "th";

export const FINGER_NAME: Record<FingerId, string> = {
  lp: "left pinky",
  lr: "left ring finger",
  lm: "left middle finger",
  li: "left index finger",
  ri: "right index finger",
  rm: "right middle finger",
  rr: "right ring finger",
  rp: "right pinky",
  th: "thumbs",
};

export type KeyCap = {
  id: string;
  label: string;
  finger: FingerId;
  home?: boolean;
  bump?: boolean;
  wide?: boolean;
};

const FINGER_BY_KEY: Record<string, FingerId> = {
  "1": "lp", q: "lp", a: "lp", z: "lp",
  "2": "lr", w: "lr", s: "lr", x: "lr",
  "3": "lm", e: "lm", d: "lm", c: "lm",
  "4": "li", "5": "li", r: "li", t: "li", f: "li", g: "li", v: "li", b: "li",
  "6": "ri", "7": "ri", y: "ri", u: "ri", h: "ri", j: "ri", n: "ri", m: "ri",
  "8": "rm", i: "rm", k: "rm", ",": "rm",
  "9": "rr", o: "rr", l: "rr", ".": "rr",
  "0": "rp", p: "rp", ";": "rp", "'": "rp", "/": "rp",
  " ": "th",
};

const LEFT_FINGERS = new Set<FingerId>(["lp", "lr", "lm", "li"]);

/** Characters that are Shift plus another key. */
const SHIFT_OF: Record<string, string> = {
  "!": "1",
  "?": "/",
};

export const KEY_ROWS: KeyCap[][] = [
  ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].map((id) => cap(id, id)),
  ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"].map((id) => cap(id, id)),
  ["a", "s", "d", "f", "g", "h", "j", "k", "l", ";", "'"].map((id) => cap(id, id, { home: "asdfjkl;".includes(id), bump: id === "f" || id === "j" })),
  ["z", "x", "c", "v", "b", "n", "m", ",", ".", "/"].map((id) => cap(id, id)),
  [
    { id: "shift-left", label: "Shift", finger: "lp", wide: true },
    { id: "space", label: "space", finger: "th" },
    { id: "shift-right", label: "Shift", finger: "rp", wide: true },
  ],
];

function cap(id: string, label: string, flags: { home?: boolean; bump?: boolean } = {}): KeyCap {
  return { id, label, finger: FINGER_BY_KEY[id] ?? "th", home: flags.home, bump: flags.bump };
}

export function physicalKey(char: string): string {
  if (char === " ") return " ";
  if (SHIFT_OF[char]) return SHIFT_OF[char];
  if (/^[A-Z]$/.test(char)) return char.toLowerCase();
  return char;
}

export function needsShift(char: string): boolean {
  if (SHIFT_OF[char]) return true;
  return /^[A-Z]$/.test(char);
}

export function fingerForKey(keyId: string): FingerId {
  if (keyId === "shift-left") return "lp";
  if (keyId === "shift-right") return "rp";
  if (keyId === "space") return "th";
  return FINGER_BY_KEY[keyId] ?? "th";
}

export type KeyTarget = {
  capId: string;
  shiftCapId: "shift-left" | "shift-right" | null;
  finger: FingerId;
};

export function keyTarget(char: string): KeyTarget | null {
  const key = physicalKey(char);
  const finger = key === " " ? "th" : FINGER_BY_KEY[key];
  if (!finger) return null;
  const capId = key === " " ? "space" : key;
  if (!needsShift(char)) return { capId, shiftCapId: null, finger };
  const shiftCapId = LEFT_FINGERS.has(finger) ? "shift-right" : "shift-left";
  return { capId, shiftCapId, finger };
}

const MARK_NAME: Record<string, string> = {
  ";": "the semicolon",
  "'": "the apostrophe",
  ".": "the period",
  ",": "the comma",
  "?": "the question mark",
  "!": "the exclamation point",
  "/": "the slash",
};

export function coaching(char: string): string {
  if (char === " ") return "Press the space bar with a thumb. Keep your other fingers on the home row.";
  const target = keyTarget(char);
  if (!target) return "Rest your fingers on the home row.";
  const name = FINGER_NAME[target.finger];
  const home = "asdfjkl;".includes(target.capId);
  const back = home
    ? "That finger stays on the home row."
    : "Reach for it, then bring that finger back to the home row.";
  const shown = MARK_NAME[char] ?? char;
  if (target.shiftCapId) {
    const holder = target.shiftCapId === "shift-left" ? "left pinky" : "right pinky";
    return `Hold Shift with your ${holder}. Press ${shown} with your ${name}. ${back}`;
  }
  return `Use your ${name} for ${shown}. ${back}`;
}

export const HOME_TIP = "Rest your fingers on the home row. F and J have little bumps so you can find them without looking.";
