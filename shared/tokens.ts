import { createHmac, timingSafeEqual } from "node:crypto";
import { HubError } from "./errors";
import { DEV_COOKIE, MIN_SECRET_LENGTH } from "./limits";

export type TokenPurpose = "play" | "game" | "dev";

export type TokenClaims = {
  v: 1;
  purpose: TokenPurpose;
  sub: string;
  exp: number;
  kid?: string;
  game?: string;
  email?: string;
};

export function assertSecret(secret: string): void {
  if (secret.length < MIN_SECRET_LENGTH) {
    throw new HubError(
      503,
      "Playroom is missing its signing secret. A grown-up needs to set HUB_TOKEN_SECRET.",
      "no_secret",
    );
  }
}

export function signClaims(
  claims: Omit<TokenClaims, "v" | "exp">,
  secret: string,
  ttlMs: number,
  now: number,
): string {
  assertSecret(secret);
  const payload: TokenClaims = {
    v: 1,
    purpose: claims.purpose,
    sub: claims.sub,
    exp: now + ttlMs,
  };
  if (claims.kid) payload.kid = claims.kid;
  if (claims.game) payload.game = claims.game;
  if (claims.email) payload.email = claims.email;
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${body}.${sign(body, secret)}`;
}

export function verifyClaims(
  token: string,
  secret: string,
  now: number,
  purpose?: TokenPurpose,
): TokenClaims | null {
  if (secret.length < MIN_SECRET_LENGTH) return null;
  if (token.length < 20 || token.length > 2000) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;
  const expected = sign(body, secret);
  const got = Buffer.from(sig);
  const want = Buffer.from(expected);
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!isClaims(parsed)) return null;
  if (parsed.exp <= now) return null;
  if (purpose && parsed.purpose !== purpose) return null;
  return parsed;
}

function sign(body: string, secret: string): string {
  return createHmac("sha256", secret).update(body).digest("base64url");
}

function isClaims(value: unknown): value is TokenClaims {
  if (!value || typeof value !== "object") return false;
  const claims = value as Record<string, unknown>;
  if (claims.v !== 1) return false;
  if (claims.purpose !== "play" && claims.purpose !== "game" && claims.purpose !== "dev") return false;
  if (typeof claims.sub !== "string" || claims.sub.length < 1 || claims.sub.length > 80) return false;
  if (typeof claims.exp !== "number" || !Number.isFinite(claims.exp)) return false;
  if (claims.kid !== undefined && (typeof claims.kid !== "string" || claims.kid.length > 80)) return false;
  if (claims.game !== undefined && (typeof claims.game !== "string" || claims.game.length > 40)) return false;
  if (claims.email !== undefined && (typeof claims.email !== "string" || claims.email.length > 120)) return false;
  return true;
}

export function devParentFromCookie(
  cookieHeader: string | null,
  secret: string,
  now: number,
): { id: string; email: string } | null {
  if (!cookieHeader) return null;
  const token = readCookieValue(cookieHeader, DEV_COOKIE);
  if (!token) return null;
  const claims = verifyClaims(token, secret, now, "dev");
  if (!claims?.email) return null;
  return { id: claims.sub, email: claims.email };
}

export function readCookieValue(cookieHeader: string, name: string): string | null {
  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    if (trimmed.slice(0, eq) !== name) continue;
    try {
      return decodeURIComponent(trimmed.slice(eq + 1));
    } catch {
      return null;
    }
  }
  return null;
}
