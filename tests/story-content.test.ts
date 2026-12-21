import assert from "node:assert/strict";
import { test } from "node:test";
import { findGame, isHere, originAllowed } from "../games.config";
import {
  beginningWords,
  blendNeighbors,
  cvcWords,
  digraphWords,
  familyWords,
  heartWords,
  letterSounds,
  rEndBlendWords,
  sightWords,
  silentEPairs,
  slBlendWords,
  type WordFamily,
} from "../src/games/story-content";

const FAMILIES: WordFamily[] = ["-at", "-an", "-ig", "-op", "-ug"];
const REQUIRED_SIGHT = ["the", "and", "a", "I", "to", "said", "you", "he", "it", "in", "was", "is", "my", "we", "like", "see", "go", "can", "look"];
const REQUIRED_HEART = ["could", "would", "should", "every", "after", "again", "walk", "think", "thank", "round", "from", "were", "their", "because", "before", "where", "when", "once", "know", "does"];
const REQUIRED_SL = ["stop", "spin", "sled", "clap", "flag", "cast", "fast", "desk", "nest", "swim"];
const REQUIRED_R = ["frog", "trip", "crab", "drum", "grin", "band", "jump", "lamp", "pink", "tent"];
const REQUIRED_SILENT = ["cap", "cape", "kit", "kite", "hop", "hope", "cub", "cube", "tap", "tape", "bit", "bite", "not", "note", "tub", "tube"];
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

  const text = blob({ letterSounds, beginningWords, cvcWords, familyWords, digraphWords, sightWords, slBlendWords, rEndBlendWords, silentEPairs, heartWords });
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

test("harder Grade 1 lists cover blends, silent-e pairs, and heart words", () => {
  assert.ok(slBlendWords.length >= 16);
  assert.ok(rEndBlendWords.length >= 16);
  assert.equal(new Set(slBlendWords.map((item) => item.id)).size, slBlendWords.length);
  assert.equal(new Set(rEndBlendWords.map((item) => item.id)).size, rEndBlendWords.length);
  for (const word of REQUIRED_SL) assert.ok(slBlendWords.some((item) => item.word === word), word);
  for (const word of REQUIRED_R) assert.ok(rEndBlendWords.some((item) => item.word === word), word);

  for (const item of [...slBlendWords, ...rEndBlendWords]) {
    assert.equal(item.id, item.word);
    assert.ok(item.emoji.length > 0, item.word);
    assert.ok(item.near.length >= 3, item.word);
    assert.equal(item.near.includes(item.word), false, item.word);
    assert.equal(new Set(item.near).size, item.near.length, item.word);
    assert.ok(blendNeighbors[item.blend]?.length >= 3, item.blend);
    if (item.where === "start") assert.equal(item.word.startsWith(item.blend), true, item.word);
    else assert.equal(item.word.endsWith(item.blend), true, item.word);
    assert.match(item.word, /^[a-z]+$/);
    for (const near of item.near) assert.match(near, /^[a-z]+$/);
  }
  assert.ok(slBlendWords.some((item) => item.where === "start" && item.blend.startsWith("s")));
  assert.ok(slBlendWords.some((item) => item.where === "start" && "blclflglplsl".includes(item.blend)));
  assert.ok(slBlendWords.some((item) => item.where === "end"));
  assert.ok(rEndBlendWords.some((item) => item.where === "start"));
  assert.ok(rEndBlendWords.some((item) => item.where === "end"));

  assert.ok(silentEPairs.length >= 8);
  const silentWords = silentEPairs.flatMap((pair) => [pair.short.word, pair.long.word]);
  for (const word of REQUIRED_SILENT) assert.ok(silentWords.includes(word), word);
  for (const pair of silentEPairs) {
    assert.equal(pair.long.word, `${pair.short.word}e`);
    assert.equal(pair.short.word[1], pair.vowel);
    assert.ok(pair.near.length >= 3, pair.id);
    assert.ok(pair.sentence.toLowerCase().includes(pair.long.word) || pair.sentence.toLowerCase().includes(pair.short.word), pair.id);
    assert.ok(pair.short.emoji.length > 0 && pair.long.emoji.length > 0);
  }

  assert.equal(new Set(heartWords.map((item) => item.word)).size, heartWords.length);
  for (const word of REQUIRED_HEART) assert.ok(heartWords.some((item) => item.word === word), word);
  for (const item of heartWords) {
    assert.ok(item.near.length >= 3, item.word);
    assert.equal(item.near.includes(item.word), false, item.word);
    assert.equal(new Set(item.near).size, item.near.length, item.word);
    assert.equal(item.sentence.toLowerCase().includes(item.word), true, item.word);
    assert.match(item.word, /^[a-z]+$/);
  }

  const harder = blob({ slBlendWords, rEndBlendWords, silentEPairs, heartWords });
  for (const word of BANNED) {
    assert.equal(new RegExp(`\\b${word}\\b`, "i").test(harder), false, word);
  }
});
