import assert from "node:assert/strict";
import { test } from "node:test";
import { AVATAR_ART } from "../shared/avatar-art";
import { AVATARS } from "../shared/avatars";

test("every built-in avatar has artwork and no outside image", () => {
  assert.equal(Object.keys(AVATAR_ART).length, AVATARS.length);
  for (const avatar of AVATARS) {
    const art = AVATAR_ART[avatar.id];
    assert.equal(typeof art, "string");
    assert.match(art, /^<svg/);
    assert.doesNotMatch(art, /<image|href=|xlink/i);
  }
});
