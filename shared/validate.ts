import { isAvatarId } from "./avatars";
import { HubError } from "./errors";
import { MAX_STATE_CHARS } from "./limits";

export type KidWrite = {
  nickname: string;
  avatar: string;
  ageOrGrade: string;
  /** Undefined means "leave the PIN as it is". Null clears it. */
  pin?: string | null;
};

export type ProgressPatch = {
  level?: number | string | null;
  score?: number | null;
  badges?: string[];
  state?: Record<string, unknown> | null;
  present: {
    level: boolean;
    score: boolean;
    badges: boolean;
    state: boolean;
  };
};

const CONTROL = /[\u0000-\u001F\u007F]/;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

export function normalizeEmail(value: unknown): string {
  if (typeof value !== "string") throw new HubError(400, "Enter an email address.", "bad_email");
  const email = value.trim().toLowerCase();
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HubError(400, "That email doesn't look right.", "bad_email");
  }
  return email;
}

export function parseKidWrite(body: unknown): KidWrite {
  if (!isRecord(body)) throw new HubError(400, "That form didn't come through.", "bad_kid");
  const nickname = cleanNickname(body.nickname);
  const avatar = cleanAvatar(body.avatar);
  const ageOrGrade = cleanAge(body.ageOrGrade);
  let pin: string | null | undefined;
  if ("pin" in body) {
    if (body.pin === "" || body.pin === null) pin = null;
    else if (typeof body.pin === "string" && /^\d{4}$/.test(body.pin)) pin = body.pin;
    else throw new HubError(400, "A PIN is 4 numbers, or leave it blank.", "bad_pin");
  }
  return { nickname, avatar, ageOrGrade, pin };
}

export function parseProgressPatch(body: unknown): ProgressPatch {
  if (!isRecord(body)) throw new HubError(400, "Progress needs to be a JSON object.", "bad_progress");
  const allowed = new Set(["level", "score", "badges", "state"]);
  for (const key of Object.keys(body)) {
    if (!allowed.has(key)) {
      throw new HubError(400, "Progress can only include level, score, badges, and state.", "bad_progress");
    }
  }
  const patch: ProgressPatch = {
    present: {
      level: "level" in body,
      score: "score" in body,
      badges: "badges" in body,
      state: "state" in body,
    },
  };
  if (patch.present.level) patch.level = cleanLevel(body.level);
  if (patch.present.score) patch.score = cleanScore(body.score);
  if (patch.present.badges) patch.badges = cleanBadges(body.badges);
  if (patch.present.state) patch.state = cleanState(body.state);
  return patch;
}

function cleanNickname(value: unknown): string {
  if (typeof value !== "string") throw new HubError(400, "Add a first name or nickname.", "bad_kid");
  const name = value.trim().replace(/\s+/g, " ");
  if (name.length < 1 || name.length > 24) {
    throw new HubError(400, "Use a name between 1 and 24 characters.", "bad_kid");
  }
  if (CONTROL.test(name) || /[<>]/.test(name)) {
    throw new HubError(400, "Use a name without special symbols.", "bad_kid");
  }
  return name;
}

function cleanAvatar(value: unknown): string {
  if (typeof value !== "string" || !isAvatarId(value)) {
    throw new HubError(400, "Choose one of the pictures.", "bad_avatar");
  }
  return value;
}

function cleanAge(value: unknown): string {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value !== "string" && typeof value !== "number") {
    throw new HubError(400, "Age or grade should be a short note.", "bad_kid");
  }
  const age = String(value).trim().replace(/\s+/g, " ");
  if (age.length > 24 || CONTROL.test(age) || /[<>]/.test(age)) {
    throw new HubError(400, "Keep age or grade to a short note.", "bad_kid");
  }
  return age;
}

function cleanLevel(value: unknown): number | string | null {
  if (value === null) return null;
  if (typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1_000_000) return value;
  if (typeof value === "string") {
    const level = value.trim();
    if (level.length > 0 && level.length <= 40 && !CONTROL.test(level)) return level;
  }
  throw new HubError(400, "Level needs to be a number or a short label.", "bad_progress");
}

function cleanScore(value: unknown): number | null {
  if (value === null) return null;
  if (typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1_000_000_000) return value;
  throw new HubError(400, "Score needs to be a number.", "bad_progress");
}

function cleanBadges(value: unknown): string[] {
  if (value === null) return [];
  if (!Array.isArray(value) || value.length > 24) {
    throw new HubError(400, "Send up to 24 badges.", "bad_progress");
  }
  return value.map((badge) => {
    if (typeof badge !== "string") throw new HubError(400, "Badges need to be short labels.", "bad_progress");
    const clean = badge.trim();
    if (clean.length < 1 || clean.length > 40 || CONTROL.test(clean)) {
      throw new HubError(400, "Badges need to be short labels.", "bad_progress");
    }
    return clean;
  });
}

function cleanState(value: unknown): Record<string, unknown> | null {
  if (value === null) return null;
  if (!isRecord(value)) throw new HubError(400, "Saved game state needs to be an object.", "bad_progress");
  if (Object.hasOwn(value, "__proto__") || Object.hasOwn(value, "constructor") || Object.hasOwn(value, "prototype")) {
    throw new HubError(400, "That saved game state can't be stored.", "bad_progress");
  }
  let encoded: string;
  try {
    encoded = JSON.stringify(value);
  } catch {
    throw new HubError(400, "That saved game state can't be stored.", "bad_progress");
  }
  if (encoded.length > MAX_STATE_CHARS) {
    throw new HubError(413, "That saved game state is too large.", "too_large");
  }
  return value;
}
