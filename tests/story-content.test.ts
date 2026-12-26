import assert from "node:assert/strict";
import { test } from "node:test";
import { findGame, isHere, originAllowed } from "../games.config";
import {
  affixWords,
  beginningWords,
  blendNeighbors,
  cvcWords,
  digraphWords,
  diphthongNeighbors,
  diphthongWords,
  endingNeighbors,
  familyWords,
  heartWords,
  letterSounds,
  prefixNeighbors,
  rControlledNeighbors,
  rControlledWords,
  rEndBlendWords,
  sightWords,
  silentEPairs,
  slBlendWords,
  twoSyllableWords,
  vowelTeamNeighbors,
  vowelTeamWords,
  type WordFamily,
} from "../src/games/story-content";

const FAMILIES: WordFamily[] = ["-at", "-an", "-ig", "-op", "-ug"];
const REQUIRED_SIGHT = ["the", "and", "a", "I", "to", "said", "you", "he", "it", "in", "was", "is", "my", "we", "like", "see", "go", "can", "look"];
const REQUIRED_HEART = ["could", "would", "should", "every", "after", "again", "walk", "think", "thank", "round", "from", "were", "their", "because", "before", "where", "when", "once", "know", "does"];
const REQUIRED_SL = ["stop", "spin", "sled", "clap", "flag", "cast", "fast", "desk", "nest", "swim"];
const REQUIRED_R = ["frog", "trip", "crab", "drum", "grin", "band", "jump", "lamp", "pink", "tent"];
const REQUIRED_SILENT = ["cap", "cape", "kit", "kite", "hop", "hope", "cub", "cube", "tap", "tape", "bit", "bite", "not", "note", "tub", "tube"];
const REQUIRED_VOWEL = ["rain", "train", "play", "tray", "tree", "sleep", "leaf", "peach", "boat", "coat", "snow", "glow", "light", "night", "pie"];
const REQUIRED_R_VOWEL = ["star", "shark", "park", "fork", "storm", "horn", "fern", "herd", "bird", "shirt", "surf", "curl"];
const VOWEL_TEAMS = ["ai", "ay", "ee", "ea", "oa", "ow", "igh", "ie"] as const;
const R_PATTERNS = ["ar", "or", "er", "ir", "ur"] as const;
const REQUIRED_DIPHTHONG = ["coin", "toy", "boy", "cloud", "crown", "house", "moon", "spoon", "book", "hawk", "straw", "launch"];
const REQUIRED_TWO_SYLLABLE = ["sunset", "rabbit", "napkin", "basket", "magnet", "picnic", "cupcake", "pancake", "robot", "tiger", "planet", "muffin", "cactus", "velvet"];
const REQUIRED_AFFIX = ["jumped", "jumping", "played", "wishes", "boxes", "helper", "faster", "unpack", "unlock", "reread", "replay", "unhappy"];
const DIPHTHONGS = ["oi", "oy", "ou", "ow", "oo", "aw", "au"] as const;
const SYLLABLE_KINDS = ["closed", "open", "silent-e", "compound"] as const;
const AFFIXES = ["-ed", "-ing", "-es", "-er", "un-", "re-"] as const;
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

  const text = blob({ letterSounds, beginningWords, cvcWords, familyWords, digraphWords, sightWords, slBlendWords, rEndBlendWords, silentEPairs, heartWords, vowelTeamWords, rControlledWords, diphthongWords, twoSyllableWords, affixWords });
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

  const harder = blob({ slBlendWords, rEndBlendWords, silentEPairs, heartWords, vowelTeamWords, rControlledWords, diphthongWords, twoSyllableWords, affixWords });
  for (const word of BANNED) {
    assert.equal(new RegExp(`\\b${word}\\b`, "i").test(harder), false, word);
  }
});

test("vowel teams and r-controlled lists keep close phonics distractors", () => {
  assert.ok(vowelTeamWords.length >= 16);
  assert.ok(rControlledWords.length >= 16);
  assert.equal(new Set(vowelTeamWords.map((item) => item.id)).size, vowelTeamWords.length);
  assert.equal(new Set(rControlledWords.map((item) => item.id)).size, rControlledWords.length);
  for (const word of REQUIRED_VOWEL) assert.ok(vowelTeamWords.some((item) => item.word === word), word);
  for (const word of REQUIRED_R_VOWEL) assert.ok(rControlledWords.some((item) => item.word === word), word);

  for (const team of VOWEL_TEAMS) {
    assert.ok(vowelTeamWords.some((item) => item.team === team), team);
    assert.ok((vowelTeamNeighbors[team] ?? []).length >= 3, team);
    assert.equal(vowelTeamNeighbors[team]?.includes(team), false, team);
  }
  for (const pattern of R_PATTERNS) {
    assert.ok(rControlledWords.some((item) => item.pattern === pattern), pattern);
    assert.ok((rControlledNeighbors[pattern] ?? []).length >= 3, pattern);
    assert.equal(rControlledNeighbors[pattern]?.includes(pattern), false, pattern);
  }

  const rain = vowelTeamWords.find((item) => item.word === "rain");
  assert.deepEqual(rain?.near, ["ran", "rane", "ray"]);
  const boat = vowelTeamWords.find((item) => item.word === "boat");
  assert.deepEqual(boat?.near, ["bot", "boot", "coat"]);
  const light = vowelTeamWords.find((item) => item.word === "light");
  assert.deepEqual(light?.near, ["lit", "late", "night"]);
  const star = rControlledWords.find((item) => item.word === "star");
  assert.deepEqual(star?.near, ["stir", "store", "stare"]);
  const bird = rControlledWords.find((item) => item.word === "bird");
  assert.deepEqual(bird?.near, ["barn", "burn", "born"]);
  const fork = rControlledWords.find((item) => item.word === "fork");
  assert.deepEqual(fork?.near, ["farm", "fern", "fort"]);

  for (const item of vowelTeamWords) {
    assert.equal(item.id, item.word);
    assert.ok(item.emoji.length > 0, item.word);
    assert.ok(item.word.includes(item.team), item.word);
    assert.ok(item.near.length >= 3, item.word);
    assert.equal(item.near.includes(item.word), false, item.word);
    assert.equal(new Set(item.near).size, item.near.length, item.word);
    assert.match(item.word, /^[a-z]+$/);
    assert.ok(item.word.length <= 16, item.word);
    for (const near of item.near) {
      assert.match(near, /^[a-z]+$/);
      assert.ok(near.length <= 16, near);
    }
  }
  for (const item of rControlledWords) {
    assert.equal(item.id, item.word);
    assert.ok(item.emoji.length > 0, item.word);
    assert.ok(item.word.includes(item.pattern), item.word);
    assert.ok(item.near.length >= 3, item.word);
    assert.equal(item.near.includes(item.word), false, item.word);
    assert.equal(new Set(item.near).size, item.near.length, item.word);
    assert.match(item.word, /^[a-z]+$/);
    assert.ok(item.word.length <= 16, item.word);
    for (const near of item.near) {
      assert.match(near, /^[a-z]+$/);
      assert.ok(near.length <= 16, near);
    }
  }
});

test("diphthong, two-syllable, and affix lists keep close phonics distractors", () => {
  assert.ok(diphthongWords.length >= 12);
  assert.ok(twoSyllableWords.length >= 12);
  assert.ok(affixWords.length >= 12);
  assert.equal(new Set(diphthongWords.map((item) => item.id)).size, diphthongWords.length);
  assert.equal(new Set(twoSyllableWords.map((item) => item.id)).size, twoSyllableWords.length);
  assert.equal(new Set(affixWords.map((item) => item.id)).size, affixWords.length);
  for (const word of REQUIRED_DIPHTHONG) assert.ok(diphthongWords.some((item) => item.word === word), word);
  for (const word of REQUIRED_TWO_SYLLABLE) assert.ok(twoSyllableWords.some((item) => item.word === word), word);
  for (const word of REQUIRED_AFFIX) assert.ok(affixWords.some((item) => item.word === word), word);

  for (const pair of DIPHTHONGS) {
    assert.ok(diphthongWords.some((item) => item.pair === pair), pair);
    assert.ok((diphthongNeighbors[pair] ?? []).length >= 3, pair);
    assert.equal(diphthongNeighbors[pair]?.includes(pair), false, pair);
  }
  for (const kind of SYLLABLE_KINDS) {
    assert.ok(twoSyllableWords.some((item) => item.kind === kind), kind);
  }
  for (const affix of AFFIXES) {
    assert.ok(affixWords.some((item) => item.affix === affix), affix);
  }
  for (const ending of ["-ed", "-ing", "-es", "-er"] as const) {
    assert.ok((endingNeighbors[ending] ?? []).length >= 3, ending);
    assert.equal(endingNeighbors[ending]?.includes(ending), false, ending);
  }
  for (const prefix of ["un-", "re-"] as const) {
    assert.ok((prefixNeighbors[prefix] ?? []).length >= 3, prefix);
    assert.equal(prefixNeighbors[prefix]?.includes(prefix), false, prefix);
  }

  const coin = diphthongWords.find((item) => item.word === "coin");
  assert.deepEqual(coin?.near, ["cone", "corn", "can"]);
  const cloud = diphthongWords.find((item) => item.word === "cloud");
  assert.deepEqual(cloud?.near, ["clown", "clod", "claw"]);
  const hawk = diphthongWords.find((item) => item.word === "hawk");
  assert.deepEqual(hawk?.near, ["hook", "hark", "hack"]);
  const napkin = twoSyllableWords.find((item) => item.word === "napkin");
  assert.deepEqual(napkin?.near, ["napkit", "nakpin", "napking"]);
  const basket = twoSyllableWords.find((item) => item.word === "basket");
  assert.deepEqual(basket?.near, ["baskit", "bashet", "backset"]);
  const robot = twoSyllableWords.find((item) => item.word === "robot");
  assert.deepEqual(robot?.near, ["robit", "rabot", "robote"]);
  const cupcake = twoSyllableWords.find((item) => item.word === "cupcake");
  assert.deepEqual(cupcake?.near, ["cupbake", "capcake", "cubcake"]);
  const jumped = affixWords.find((item) => item.word === "jumped");
  assert.deepEqual(jumped?.near, ["jumpt", "jumping", "jumper"]);
  const wishes = affixWords.find((item) => item.word === "wishes");
  assert.deepEqual(wishes?.near, ["wishs", "wished", "wishing"]);
  const unpack = affixWords.find((item) => item.word === "unpack");
  assert.deepEqual(unpack?.near, ["repack", "unpick", "unback"]);
  const reread = affixWords.find((item) => item.word === "reread");
  assert.deepEqual(reread?.near, ["unread", "rered", "reading"]);

  for (const item of diphthongWords) {
    assert.equal(item.id, item.word);
    assert.ok(item.emoji.length > 0, item.word);
    assert.ok(item.word.includes(item.pair), item.word);
    assert.ok(item.near.length >= 3, item.word);
    assert.equal(item.near.includes(item.word), false, item.word);
    assert.equal(new Set(item.near).size, item.near.length, item.word);
    assert.match(item.word, /^[a-z]+$/);
    assert.ok(item.word.length <= 16, item.word);
    for (const near of item.near) {
      assert.match(near, /^[a-z]+$/);
      assert.ok(near.length <= 16, near);
    }
  }
  for (const item of twoSyllableWords) {
    assert.equal(item.id, item.word);
    assert.ok(item.emoji.length > 0, item.word);
    assert.ok(item.near.length >= 3, item.word);
    assert.equal(item.near.includes(item.word), false, item.word);
    assert.equal(new Set(item.near).size, item.near.length, item.word);
    assert.equal(item.sentence.toLowerCase().includes(item.word), true, item.word);
    assert.match(item.word, /^[a-z]+$/);
    assert.ok(item.word.length <= 16, item.word);
    for (const near of item.near) {
      assert.match(near, /^[a-z]+$/);
      assert.ok(near.length <= 16, near);
      assert.notEqual(near, item.word);
    }
  }
  for (const item of affixWords) {
    assert.equal(item.id, item.word);
    assert.ok(item.emoji.length > 0, item.word);
    assert.ok(item.near.length >= 3, item.word);
    assert.equal(item.near.includes(item.word), false, item.word);
    assert.equal(new Set(item.near).size, item.near.length, item.word);
    assert.equal(item.meaning.toLowerCase().includes(item.word), false, item.word);
    assert.match(item.word, /^[a-z]+$/);
    assert.ok(item.word.length <= 16, item.word);
    if (item.affix.startsWith("-")) assert.equal(item.word.endsWith(item.affix.slice(1)), true, item.word);
    else assert.equal(item.word.startsWith(item.affix.slice(0, -1)), true, item.word);
    for (const near of item.near) {
      assert.match(near, /^[a-z]+$/);
      assert.ok(near.length <= 16, near);
    }
  }

  const bridge = blob({ diphthongWords, twoSyllableWords, affixWords });
  for (const word of BANNED) {
    assert.equal(new RegExp(`\\b${word}\\b`, "i").test(bridge), false, word);
  }
});
