import assert from "node:assert/strict";
import { test } from "node:test";
import { findGame, isHere, originAllowed } from "../games.config";
import {
  beginningWords,
  cvcWords,
  digraphWords,
  familyWords,
  letterSounds,
  sightWords,
  type WordFamily,
} from "../src/games/story-content";

const FAMILIES: WordFamily[] = ["-at", "-an", "-ig", "-op", "-ug"];
const REQUIRED_SIGHT = ["the", "and", "a", "I", "to", "said", "you", "he", "it", "in", "was", "is", "my", "we", "like", "see", "go", "can", "look"];
const BANNED = [
  "kill", "gun", "blood", "death", "hate", "stupid", "dumb", "scary", "weapon",
  "drug", "beer", "wine", "damn", "hell", "nude", "burleigh", "floca", "armstrong",
  "aldrin", "kangaroo", "murder",
];

function blob(value: unknown): string {
  return JSON.stringify(value).toLowerCase();
}

test("letter sounds cover the alphabet with one shared sound for c and k", () => {
  assert.equal(letterSounds.length, 26);
  assert.deepEqual(letterSounds.map((item) => item.letter), "abcdefghijklmnopqrstuvwxyz".split(""));
  const bySound = new Map<string, string[]>();
  for (const item of letterSounds) {
    assert.ok(item.sound.length >= 2, item.letter);
    assert.equal(item.like.toLowerCase().startsWith(item.letter), true, item.letter);
    const list = bySound.get(item.sound) ?? [];
    list.push(item.letter);
    bySound.set(item.sound, list);
  }
  for (const [sound, letters] of bySound) {
    if (sound === "kuh") assert.deepEqual([...letters].sort(), ["c", "k"]);
    else assert.equal(letters.length, 1, sound);
  }
});

test("picture words match their letters, families, and digraphs", () => {
  assert.equal(new Set(beginningWords.map((item) => item.id)).size, beginningWords.length);
  assert.deepEqual(beginningWords.map((item) => item.letter), "abcdefghijklmnopqrstuvwxyz".split(""));
  for (const item of beginningWords) {
    assert.ok(item.emoji.length > 0);
    assert.equal(item.word.toLowerCase().startsWith(item.letter), true, item.id);
    assert.equal(/^[a-z-]+$/.test(item.word), true, item.word);
  }

  assert.ok(cvcWords.length >= 16);
  assert.equal(new Set(cvcWords.map((item) => item.id)).size, cvcWords.length);
  for (const item of cvcWords) {
    assert.match(item.word, /^[b-df-hj-np-tv-z][aeiou][b-df-hj-np-tv-z]$/, item.word);
    assert.ok(item.emoji.length > 0, item.word);
    assert.equal(item.id, item.word);
  }

  assert.equal(new Set(familyWords.map((item) => item.id)).size, familyWords.length);
  for (const family of FAMILIES) {
    assert.ok(familyWords.filter((item) => item.family === family).length >= 3, family);
  }
  for (const item of familyWords) {
    assert.ok(FAMILIES.includes(item.family));
    assert.equal(item.word.endsWith(item.family.slice(1)), true, item.word);
    assert.ok(item.emoji.length > 0, item.word);
  }

  assert.equal(new Set(digraphWords.map((item) => item.id)).size, digraphWords.length);
  for (const digraph of ["sh", "ch", "th"] as const) {
    assert.ok(digraphWords.some((item) => item.digraph === digraph && item.where === "start"), digraph);
    assert.ok(digraphWords.some((item) => item.digraph === digraph && item.where === "end"), digraph);
  }
  for (const item of digraphWords) {
    assert.ok(item.emoji.length > 0, item.word);
    if (item.where === "start") {
      assert.equal(item.word.startsWith(item.digraph), true, item.word);
      assert.equal(item.word.endsWith(item.digraph), false, item.word);
    } else {
      assert.equal(item.word.endsWith(item.digraph), true, item.word);
      assert.equal(item.word.startsWith(item.digraph), false, item.word);
    }
  }
});

test("sight words include the early Dolch list and the shelf entry stays inside Playroom", () => {
  assert.equal(new Set(sightWords).size, sightWords.length);
  for (const word of sightWords) assert.match(word, /^[A-Za-z]+$/);
  for (const word of REQUIRED_SIGHT) assert.ok(sightWords.includes(word), word);

  const text = blob({ letterSounds, beginningWords, cvcWords, familyWords, digraphWords, sightWords });
  for (const word of BANNED) {
    assert.equal(new RegExp(`\\b${word}\\b`, "i").test(text), false, word);
  }

  const game = findGame("story-sounds");
  assert.ok(game);
  assert.equal(isHere(game), true);
  assert.equal(game.status, "ready");
  assert.equal(game.url, "");
  assert.equal(game.origin, "");
  assert.equal(game.path, "/play/story-sounds");
  assert.equal(game.note, "Plays in Playroom");
  assert.equal(game.title, "Story Sounds");
  assert.equal(game.audience, "Around age 6");
  assert.equal(originAllowed(game, "https://example.com", true), false);
  assert.equal(originAllowed(game, "http://localhost:8888", true), false);
});
