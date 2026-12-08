import assert from "node:assert/strict";
import { test } from "node:test";
import { signClaims, verifyClaims } from "../shared/tokens";

const secret = "test-secret-0123456789";
const now = Date.parse("2026-06-01T15:00:00.000Z");

test("signed tokens verify and expire", () => {
  const token = signClaims({ purpose: "game", sub: "family-a", kid: "kid-1", game: "case-cracker" }, secret, 1000, now);
  const claims = verifyClaims(token, secret, now + 500, "game");
  assert.equal(claims?.sub, "family-a");
  assert.equal(claims?.game, "case-cracker");
  assert.equal(verifyClaims(token, secret, now + 1000, "game"), null);
});

test("a token for one purpose cannot be used as another", () => {
  const token = signClaims({ purpose: "play", sub: "family-a", kid: "kid-1" }, secret, 5000, now);
  assert.equal(verifyClaims(token, secret, now, "game"), null);
  assert.ok(verifyClaims(token, secret, now, "play"));
});

test("tampered tokens and the wrong secret are rejected", () => {
  const token = signClaims({ purpose: "dev", sub: "family-a", email: "a@example.com" }, secret, 5000, now);
  const [body, sig] = token.split(".");
  const flipped = sig.endsWith("a") ? `${sig.slice(0, -1)}b` : `${sig.slice(0, -1)}a`;
  assert.equal(verifyClaims(`${body}.${flipped}`, secret, now), null);
  const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as { sub: string };
  payload.sub = "family-b";
  const forged = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  assert.equal(verifyClaims(`${forged}.${sig}`, secret, now), null);
  assert.equal(verifyClaims(token, "another-secret-0123456789", now), null);
  assert.equal(verifyClaims(`${body}.${sig}.extra`, secret, now), null);
});

test("a short secret cannot sign", () => {
  assert.throws(() => signClaims({ purpose: "play", sub: "family-a" }, "short", 1000, now));
  assert.equal(verifyClaims("abc.def", "short", now), null);
});
