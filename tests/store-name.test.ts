import assert from "node:assert/strict";
import { test } from "node:test";
import { findGame, originAllowed, withLaunchCode } from "../games.config";
import { accountId, familyStoreName, isLocalDevContext } from "../shared/ids";

test("only production uses the production store", () => {
  assert.equal(familyStoreName("production", "main"), "playroom-production");
  assert.equal(familyStoreName("dev", "main"), "playroom-dev");
  assert.notEqual(familyStoreName("deploy-preview", "feat/games"), "playroom-production");
  assert.notEqual(familyStoreName("branch-deploy", "main"), "playroom-production");
  assert.notEqual(familyStoreName(undefined, undefined), "playroom-production");
  assert.match(familyStoreName("deploy-preview", "feat/games"), /^playroom-feat-games/);
});

test("local dev is only the dev context", () => {
  assert.equal(isLocalDevContext("dev"), true);
  assert.equal(isLocalDevContext("production"), false);
  assert.equal(isLocalDevContext("deploy-preview"), false);
  assert.equal(isLocalDevContext(undefined), false);
});

test("account ids cannot escape their prefix", () => {
  assert.equal(accountId("family-a"), "family-a");
  const weird = accountId("family-a/../../family-b");
  assert.match(weird, /^u_[a-f0-9]{40}$/);
  assert.notEqual(weird, "family-b");
  assert.equal(accountId(weird), weird);
});

test("game origins and launch urls", () => {
  const game = findGame("case-cracker");
  assert.ok(game);
  assert.equal(originAllowed(game, game.origin, false), true);
  assert.equal(originAllowed({ ...game, devOrigins: ["http://localhost:9999"] }, "http://localhost:9999", false), false);
  assert.equal(originAllowed({ ...game, devOrigins: ["http://localhost:9999"] }, "http://localhost:9999", true), true);
  const soon = findGame("story-sounds");
  assert.ok(soon);
  assert.equal(originAllowed(soon, "https://example.com", true), false);
  const url = new URL(withLaunchCode("https://case-cracker.netlify.app/?mode=practice", "abc"));
  assert.equal(url.searchParams.get("mode"), "practice");
  assert.equal(url.searchParams.get("hub_code"), "abc");
});
