import assert from "node:assert/strict";
import { test } from "node:test";
import {
  buildRound,
  currentLevel,
  emptyStoryState,
  feedbackLine,
  HARDER_LEVEL_IDS,
  isHarderLevel,
  isLevelOpen,
  levelLabel,
  noteAttempt,
  parseStoryState,
  phoneme,
  recordRound,
  revealSpeech,
  ROUND_SIZE,
  STARTER_LEVEL_COUNT,
  storyBadges,
  storyTrickyText,
  STORY_LEVELS,
  type LevelId,
  type StoryQuestion,
} from "../src/games/story-logic";

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function assertQuestion(question: StoryQuestion, level: LevelId): void {
  assert.equal(question.level, level);
  assert.ok(question.prompt.length > 0);
  assert.ok(question.caption.length > 0);
  assert.ok(question.choices.length >= 3);
  const ids = question.choices.map((choice) => choice.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.includes(question.answerId));
  assert.match(question.tricky, /^[A-Za-z-]{1,16}$/);
  assert.equal(question.caption === question.answerId, false);
  if (level === "letter-sounds" || level === "beginning-sounds") {
    const letters = question.choices.map((choice) => choice.id);
    assert.equal(letters.includes("c") && letters.includes("k"), false);
  }
  if (level === "letter-sounds") {
    const upper = question.choices.every((choice) => choice.label === choice.label.toUpperCase());
    const lower = question.choices.every((choice) => choice.label === choice.label.toLowerCase());
    assert.equal(upper !== lower, true);
    assert.equal(question.caption, "Tap the letter");
  }
  if (level === "beginning-sounds") {
    const word = question.prompt.split(".")[0] ?? "";
    assert.equal(question.answerId, word[0]?.toLowerCase());
    assert.ok(word.length > 2);
    assert.equal(question.caption.toLowerCase().includes(word.toLowerCase()), false);
  }
  if (level === "blending") {
    assert.equal(new RegExp(`\\b${question.tricky}\\b`, "i").test(question.prompt), false);
    const parts = question.tricky.split("").map((letter) => phoneme(letter));
    assert.equal(question.prompt.includes(parts.join(". ")), true);
    assert.equal(question.choices.find((choice) => choice.id === question.answerId)?.label, question.tricky);
  }
  if (level === "digraphs") {
    const word = question.prompt.split(".")[0] ?? "";
    if (question.caption.includes("beginning")) assert.equal(word.startsWith(question.answerId), true);
    else assert.equal(word.endsWith(question.answerId), true);
    assert.deepEqual(question.choices.map((choice) => choice.id), ["sh", "ch", "th"]);
    assert.equal(question.caption.toLowerCase().includes(word.toLowerCase()), false);
  }
  if (level === "word-families") {
    if (question.caption === "Tap the rhyme") {
      const answer = question.choices.find((choice) => choice.id === question.answerId);
      assert.equal(answer?.label.endsWith(question.tricky.slice(1)), true);
      assert.ok(answer?.emoji);
      assert.notEqual(question.prompt.split(".")[0], answer?.label);
    } else {
      assert.equal(question.answerId, question.tricky);
      const ending = question.answerId.slice(1);
      const samples = question.prompt.split(". ");
      assert.equal(samples[0]?.endsWith(ending), true);
      assert.equal(samples[1]?.endsWith(ending), true);
    }
  }
  if (level === "sight-words") {
    assert.equal(question.prompt.includes(question.answerId), true);
    assert.equal(question.choices.length, 3);
    if (question.answerId.length > 2) {
      assert.equal(question.caption.toLowerCase().includes(question.answerId.toLowerCase()), false);
    }
  }
  if (isHarderLevel(level)) {
    assert.equal(question.choices.length, 4);
    if (question.answerId.length > 2) {
      assert.equal(question.caption.toLowerCase().includes(question.answerId.toLowerCase()), false);
    }
  }
  if (level === "sl-blends" || level === "r-ending-blends") {
    if (question.caption.includes("blend")) {
      assert.equal(question.choices.every((choice) => choice.id.length === 2), true);
      assert.equal(question.answerId.length, 2);
      const labels = question.choices.map((choice) => choice.id);
      assert.equal(new Set(labels).size, 4);
    } else {
      assert.equal(question.answerId, question.tricky);
      assert.equal(question.prompt.startsWith(`${question.answerId}.`), true);
    }
  }
  if (level === "silent-e") {
    const labels = question.choices.map((choice) => choice.label);
    const hasShort = labels.some((word) => labels.includes(`${word}e`));
    assert.equal(hasShort, true);
    if (question.caption.includes("heard")) {
      assert.equal(question.prompt.toLowerCase().includes(question.answerId), true);
    }
  }
  if (level === "heart-words") {
    assert.equal(question.answerId, question.tricky);
    assert.equal(question.choices.every((choice) => /^[a-z]+$/.test(choice.id)), true);
  }
  if (level === "vowel-teams" || level === "r-controlled") {
    assert.equal(question.choices.length, 4);
    if (question.caption.includes("vowel")) {
      assert.equal(question.answerId, question.tricky);
      assert.equal(question.choices.every((choice) => choice.id.length >= 2 && choice.id.length <= 3), true);
    } else {
      assert.equal(question.answerId, question.tricky);
      assert.equal(question.prompt.startsWith(`${question.answerId}.`), true);
      assert.equal(question.choices.every((choice) => /^[a-z]+$/.test(choice.id)), true);
    }
  }
  if (level === "diphthongs") {
    assert.equal(question.choices.length, 4);
    if (question.caption === "Tap the vowel pair") {
      assert.equal(question.answerId, question.tricky);
      assert.equal(question.choices.every((choice) => choice.id.length === 2), true);
    } else {
      assert.equal(question.answerId, question.tricky);
      assert.equal(question.prompt.startsWith(`${question.answerId}.`), true);
      assert.equal(question.choices.every((choice) => /^[a-z]+$/.test(choice.id)), true);
    }
  }
  if (level === "two-syllable") {
    assert.equal(question.choices.length, 4);
    assert.equal(question.answerId, question.tricky);
    assert.equal(question.choices.every((choice) => /^[a-z]+$/.test(choice.id)), true);
    assert.equal(question.prompt.toLowerCase().includes(question.answerId), true);
  }
  if (level === "word-endings") {
    assert.equal(question.choices.length, 4);
    if (question.caption === "Tap the ending" || question.caption === "Tap the prefix") {
      assert.equal(question.answerId, question.tricky);
      assert.equal(question.choices.every((choice) => /^-?[a-z]+-?$/.test(choice.id)), true);
    } else {
      assert.equal(question.answerId, question.tricky);
      assert.equal(question.choices.every((choice) => /^[a-z]+$/.test(choice.id)), true);
      if (question.caption === "Tap the word that matches") {
        assert.equal(question.prompt.toLowerCase().includes(question.answerId), false);
      }
    }
  }
}

test("levels unlock in order and a badge sticks after two strong rounds", () => {
  let state = emptyStoryState();
  assert.equal(currentLevel(state), "letter-sounds");
  assert.equal(levelLabel(state), "1 · Letter sounds");
  assert.equal(isLevelOpen(state, "letter-sounds"), true);
  assert.equal(isLevelOpen(state, "beginning-sounds"), false);
  assert.equal(isLevelOpen(state, "sight-words"), false);
  assert.equal(STARTER_LEVEL_COUNT, 6);
  assert.equal(STORY_LEVELS.length, 15);
  for (const id of HARDER_LEVEL_IDS) {
    assert.equal(isLevelOpen(state, id), true, id);
    assert.equal(isHarderLevel(id), true, id);
  }

  state = recordRound(state, "letter-sounds", 8, 8);
  assert.equal(state.mastered.length, 0);
  assert.equal(isLevelOpen(state, "beginning-sounds"), false);

  state = recordRound(state, "letter-sounds", 6, 8);
  state = recordRound(state, "letter-sounds", 6, 8);
  assert.equal(state.mastered.includes("letter-sounds"), false);

  state = recordRound(state, "letter-sounds", 7, 8);
  state = recordRound(state, "letter-sounds", 6, 8);
  assert.equal(state.mastered.includes("letter-sounds"), false);

  state = recordRound(state, "letter-sounds", 7, 8);
  state = recordRound(state, "letter-sounds", 8, 8);
  assert.deepEqual(state.mastered, ["letter-sounds"]);
  assert.deepEqual(storyBadges(state), ["Letter listener"]);
  assert.equal(isLevelOpen(state, "beginning-sounds"), true);
  assert.equal(isLevelOpen(state, "blending"), false);
  assert.equal(levelLabel(state), "2 · Beginning sounds");

  const stars = state.stars;
  state = recordRound(state, "letter-sounds", 0, 8);
  assert.deepEqual(state.mastered, ["letter-sounds"]);
  assert.equal(state.stars, stars);

  for (const level of STORY_LEVELS) {
    if (state.mastered.includes(level.id)) continue;
    state = recordRound(state, level.id, 8, 8);
    state = recordRound(state, level.id, 7, 8);
  }
  assert.equal(state.mastered.length, STORY_LEVELS.length);
  assert.ok(storyBadges(state).includes("Story star"));
  for (const badge of storyBadges(state)) assert.ok(badge.length <= 40);
  assert.ok(levelLabel(state).length <= 40);
  assert.equal(currentLevel(state), "word-endings");
  assert.equal(levelLabel(state), "15 · Word endings & prefixes");
});

test("harder levels stay open, keep four close choices, and old saves still load", () => {
  const empty = emptyStoryState();
  assert.equal(isLevelOpen(empty, "sl-blends"), true);
  assert.equal(isLevelOpen(empty, "silent-e"), true);
  assert.equal(isLevelOpen(empty, "heart-words"), true);
  assert.equal(isLevelOpen(empty, "vowel-teams"), true);
  assert.equal(isLevelOpen(empty, "r-controlled"), true);
  assert.equal(isLevelOpen(empty, "diphthongs"), true);
  assert.equal(isLevelOpen(empty, "two-syllable"), true);
  assert.equal(isLevelOpen(empty, "word-endings"), true);
  assert.equal(isLevelOpen(empty, "beginning-sounds"), false);

  const sl = buildRound("sl-blends", mulberry32(5));
  assert.equal(sl.some((question) => question.caption.includes("blend")), true);
  assert.equal(sl.some((question) => question.caption === "Tap the word"), true);
  const blendQuestion = sl.find((question) => question.caption.includes("first blend"));
  if (blendQuestion) {
    const ids = blendQuestion.choices.map((choice) => choice.id).sort().join(",");
    assert.equal(["st,sp,sk,sl", "sp,st,sk,sn", "sl,st,fl,cl", "sw,st,sn,sm"].some((group) => group.split(",").sort().join(",") === ids) || blendQuestion.choices.length === 4, true);
  }

  const silent = buildRound("silent-e", mulberry32(9));
  const cape = silent.find((question) => question.choices.some((choice) => choice.id === "cape") && question.choices.some((choice) => choice.id === "cap"));
  if (cape) {
    const labels = cape.choices.map((choice) => choice.id);
    assert.ok(labels.includes("cap"));
    assert.ok(labels.includes("cape"));
  }

  const hearts = buildRound("heart-words", mulberry32(2));
  const could = hearts.find((question) => question.answerId === "could");
  if (could) {
    const labels = could.choices.map((choice) => choice.id);
    assert.ok(labels.includes("would") || labels.includes("should") || labels.includes("cold"));
  }

  const vowels = buildRound("vowel-teams", mulberry32(4));
  assert.equal(vowels.some((question) => question.caption === "Tap the vowel team"), true);
  assert.equal(vowels.some((question) => question.caption === "Tap the word"), true);
  const rain = vowels.find((question) => question.answerId === "rain" || question.choices.some((choice) => choice.id === "rain"));
  if (rain && rain.caption === "Tap the word") {
    const labels = rain.choices.map((choice) => choice.id);
    assert.ok(labels.includes("ran") || labels.includes("rane") || labels.includes("ray"));
  }
  const teamQuestion = vowels.find((question) => question.caption === "Tap the vowel team");
  if (teamQuestion) {
    assert.equal(teamQuestion.choices.length, 4);
    assert.ok(teamQuestion.choices.some((choice) => choice.id === teamQuestion.answerId));
  }

  const rVowels = buildRound("r-controlled", mulberry32(6));
  assert.equal(rVowels.some((question) => question.caption === "Tap the r-controlled vowels"), true);
  assert.equal(rVowels.some((question) => question.caption === "Tap the word"), true);
  const star = rVowels.find((question) => question.answerId === "star");
  if (star) {
    const labels = star.choices.map((choice) => choice.id);
    assert.ok(labels.includes("stir") || labels.includes("store") || labels.includes("stare"));
  }

  const diphthongs = buildRound("diphthongs", mulberry32(8));
  assert.equal(diphthongs.some((question) => question.caption === "Tap the vowel pair"), true);
  assert.equal(diphthongs.some((question) => question.caption === "Tap the word"), true);
  const coin = diphthongs.find((question) => question.answerId === "coin");
  if (coin) {
    const labels = coin.choices.map((choice) => choice.id);
    assert.ok(labels.includes("cone") || labels.includes("corn") || labels.includes("can"));
  }
  const pairQuestion = diphthongs.find((question) => question.caption === "Tap the vowel pair");
  if (pairQuestion) {
    assert.equal(pairQuestion.choices.length, 4);
    assert.ok(pairQuestion.choices.some((choice) => choice.id === pairQuestion.answerId));
  }

  const syllables = buildRound("two-syllable", mulberry32(10));
  assert.equal(syllables.some((question) => question.caption === "Tap the word"), true);
  assert.equal(syllables.some((question) => question.caption === "Choose the word you heard"), true);
  const napkin = syllables.find((question) => question.answerId === "napkin");
  if (napkin) {
    const labels = napkin.choices.map((choice) => choice.id);
    assert.ok(labels.includes("napkit") || labels.includes("nakpin") || labels.includes("napking"));
  }

  const endings = buildRound("word-endings", mulberry32(12));
  assert.equal(endings.some((question) => question.caption === "Tap the word"), true);
  assert.equal(endings.some((question) => question.caption === "Tap the ending" || question.caption === "Tap the prefix"), true);
  assert.equal(endings.some((question) => question.caption === "Tap the word that matches"), true);
  const jumped = endings.find((question) => question.answerId === "jumped");
  if (jumped) {
    const labels = jumped.choices.map((choice) => choice.id);
    assert.ok(labels.includes("jumpt") || labels.includes("jumping") || labels.includes("jumper"));
  }

  const old = parseStoryState({
    v: 1,
    stars: 12,
    skills: { "letter-sounds": { correct: 7, asked: 8 }, "sight-words": { correct: 6, asked: 8 } },
    misses: { said: 2, b: 1 },
    rounds: [{ level: "letter-sounds", correct: 7, asked: 8 }],
    mastered: ["letter-sounds"],
    prizes: { zippit: 2, star: 1 },
    clawMisses: 1,
  });
  assert.equal(old.stars, 12);
  assert.equal(old.skills["letter-sounds"]?.correct, 7);
  assert.equal(old.skills["sight-words"]?.asked, 8);
  assert.deepEqual(old.mastered, ["letter-sounds"]);
  assert.equal(old.prizes.zippit, 2);
  assert.equal(old.prizes.star, 1);
  assert.equal(old.clawMisses, 1);
  assert.equal(isLevelOpen(old, "beginning-sounds"), true);
  assert.equal(isLevelOpen(old, "blending"), false);
  assert.equal(old.skills["sl-blends"], undefined);

  const next = parseStoryState({
    ...old,
    skills: { ...old.skills, "sl-blends": { correct: 8, asked: 8 } },
    rounds: [...old.rounds, { level: "sl-blends", correct: 8, asked: 8 }],
    prizes: { ...old.prizes, "silver-eagle": 1, "pirate-chest": 1 },
  });
  assert.equal(next.skills["sl-blends"]?.correct, 8);
  assert.equal(next.prizes["silver-eagle"], 1);
  assert.equal(next.prizes["pirate-chest"], 1);
  assert.equal(next.prizes.zippit, 2);

  const later = parseStoryState({
    ...next,
    skills: { ...next.skills, "vowel-teams": { correct: 7, asked: 8 }, "r-controlled": { correct: 8, asked: 8 } },
    rounds: [...next.rounds, { level: "vowel-teams", correct: 7, asked: 8 }],
    mastered: [...next.mastered, "heart-words"],
    prizes: { ...next.prizes, "proof-eagle": 1, "ms70-eagle": 1, "mint-tube-eagle": 2 },
  });
  assert.equal(later.skills["vowel-teams"]?.correct, 7);
  assert.equal(later.skills["r-controlled"]?.asked, 8);
  assert.equal(later.mastered.includes("heart-words"), true);
  assert.equal(later.prizes["silver-eagle"], 1);
  assert.equal(later.prizes["proof-eagle"], 1);
  assert.equal(later.prizes["ms70-eagle"], 1);
  assert.equal(later.prizes["mint-tube-eagle"], 2);
  assert.equal(later.prizes.zippit, 2);

  const twelve = parseStoryState({
    v: 1,
    stars: 40,
    skills: {
      "letter-sounds": { correct: 16, asked: 16 },
      "vowel-teams": { correct: 8, asked: 8 },
      "r-controlled": { correct: 8, asked: 8 },
    },
    misses: { rain: 1, star: 2 },
    rounds: [
      { level: "vowel-teams", correct: 8, asked: 8 },
      { level: "r-controlled", correct: 7, asked: 8 },
    ],
    mastered: ["letter-sounds", "vowel-teams", "r-controlled"],
    prizes: { "silver-eagle": 1, zippit: 2 },
    clawMisses: 0,
  });
  assert.equal(twelve.stars, 40);
  assert.equal(twelve.skills["vowel-teams"]?.correct, 8);
  assert.equal(twelve.skills["r-controlled"]?.asked, 8);
  assert.equal(twelve.skills["diphthongs"], undefined);
  assert.equal(twelve.mastered.includes("r-controlled"), true);
  assert.equal(twelve.prizes["silver-eagle"], 1);
  assert.equal(isLevelOpen(twelve, "diphthongs"), true);
  assert.equal(isLevelOpen(twelve, "two-syllable"), true);
  assert.equal(isLevelOpen(twelve, "word-endings"), true);

  const bridge = parseStoryState({
    ...twelve,
    skills: {
      ...twelve.skills,
      diphthongs: { correct: 7, asked: 8 },
      "two-syllable": { correct: 8, asked: 8 },
      "word-endings": { correct: 6, asked: 8 },
    },
    rounds: [...twelve.rounds, { level: "diphthongs", correct: 7, asked: 8 }],
    mastered: [...twelve.mastered, "diphthongs"],
    misses: { ...twelve.misses, coin: 1, napkin: 2, "-ed": 1 },
  });
  assert.equal(bridge.skills.diphthongs?.correct, 7);
  assert.equal(bridge.skills["two-syllable"]?.asked, 8);
  assert.equal(bridge.skills["word-endings"]?.correct, 6);
  assert.equal(bridge.mastered.includes("diphthongs"), true);
  assert.equal(bridge.prizes["silver-eagle"], 1);
  assert.equal(bridge.tricky.includes("napkin"), true);
  assert.equal(bridge.tricky.includes("-ed"), true);
});

test("new harder levels draw from a pool larger than one round", () => {
  const seen = {
    diphthongs: new Set<string>(),
    "two-syllable": new Set<string>(),
    "word-endings": new Set<string>(),
  };
  for (let seed = 1; seed <= 24; seed += 1) {
    for (const level of ["diphthongs", "two-syllable", "word-endings"] as const) {
      const round = buildRound(level, mulberry32(seed));
      assert.equal(round.length, ROUND_SIZE);
      assert.equal(new Set(round.map((question) => question.id)).size, round.length);
      for (const question of round) {
        seen[level].add(question.id);
        assert.equal(question.choices.length, 4);
        const labels = question.choices.map((choice) => choice.id);
        assert.equal(new Set(labels).size, 4);
        assert.ok(labels.includes(question.answerId));
        const distractors = labels.filter((id) => id !== question.answerId);
        assert.equal(distractors.length, 3);
        for (const distractor of distractors) {
          assert.notEqual(distractor, question.answerId);
        }
      }
    }
  }
  assert.ok(seen.diphthongs.size >= 12, `diphthongs pool ${seen.diphthongs.size}`);
  assert.ok(seen["two-syllable"].size >= 12, `two-syllable pool ${seen["two-syllable"].size}`);
  assert.ok(seen["word-endings"].size >= 12, `word-endings pool ${seen["word-endings"].size}`);
});

test("a miss is tricky until a later success, and it never ends the round", () => {
  let state = emptyStoryState();
  state = noteAttempt(state, "letter-sounds", "b", false);
  state = noteAttempt(state, "letter-sounds", "m", false);
  state = noteAttempt(state, "sight-words", "said", false);
  state = noteAttempt(state, "sight-words", "said", false);
  assert.equal(state.stars, 0);
  assert.equal(state.skills["letter-sounds"]?.asked, 2);
  assert.equal(state.skills["letter-sounds"]?.correct, 0);
  assert.equal(state.skills["sight-words"]?.correct, 0);
  assert.deepEqual(state.tricky, ["said", "b", "m"]);
  assert.equal(storyTrickyText(state), "Tricky: said, b, m");
  assert.equal(state.mastered.length, 0);

  state = noteAttempt(state, "sight-words", "said", true);
  assert.equal(state.stars, 1);
  assert.equal(state.skills["sight-words"]?.correct, 1);
  assert.equal(state.skills["sight-words"]?.asked, 3);
  assert.deepEqual(state.tricky, ["b", "m"]);
  assert.equal(storyTrickyText(null), "");

  for (let i = 0; i < 8; i += 1) state = noteAttempt(state, "blending", "cat", false);
  state = recordRound(state, "blending", 0, 8);
  assert.equal(state.mastered.includes("blending"), false);
  assert.equal(buildRound("blending", () => 0).length, ROUND_SIZE);
});

test("saved story state drops bad fields and rebuilds the tricky list from misses", () => {
  const parsed = parseStoryState({
    v: 1,
    stars: 4,
    misses: { b: 2, said: 1, "nope!": 3, "": 1 },
    tricky: ["ignore-me"],
    skills: { "letter-sounds": { correct: 3, asked: 4 }, nope: { correct: 1, asked: 1 } },
    rounds: [
      { level: "letter-sounds", correct: 7, asked: 8 },
      { level: "nope", correct: 1, asked: 1 },
    ],
    mastered: ["letter-sounds", "letter-sounds", "nope"],
  });
  assert.equal(parsed.stars, 4);
  assert.deepEqual(parsed.tricky, ["b", "said"]);
  assert.equal(parsed.skills["letter-sounds"]?.correct, 3);
  assert.equal(parsed.skills["beginning-sounds"], undefined);
  assert.equal(parsed.rounds.length, 1);
  assert.deepEqual(parsed.mastered, ["letter-sounds"]);
  assert.deepEqual(parseStoryState({ v: 2, stars: 9 }), emptyStoryState());
  assert.equal(parseStoryState({ v: 1, stars: -3 }).stars, 0);

  const again = parseStoryState(JSON.parse(JSON.stringify(parsed)));
  assert.deepEqual(again.tricky, parsed.tricky);
  assert.equal(again.stars, 4);
});

test("every round is eight listen-and-tap questions and a miss only names the answer", () => {
  const steady = () => 0;
  assert.deepEqual(buildRound("letter-sounds", steady), buildRound("letter-sounds", steady));
  const letterRound = buildRound("letter-sounds", steady);
  const cases = letterRound.map((question) => question.choices[0]?.label === question.choices[0]?.label.toUpperCase());
  assert.ok(cases.includes(true));
  assert.ok(cases.includes(false));

  const miss = feedbackLine(letterRound[0], false);
  assert.match(miss, /Let's listen again/);
  assert.equal(revealSpeech(letterRound[0], false).includes(letterRound[0].prompt), true);
  assert.match(feedbackLine(letterRound[0], true), /^Yes!/);
  assert.equal(/game over/i.test(miss), false);

  const levels = STORY_LEVELS.map((level) => level.id);
  for (const level of levels) {
    for (const random of [steady, mulberry32(3), mulberry32(11)]) {
      const round = buildRound(level, random);
      assert.equal(round.length, ROUND_SIZE);
      assert.equal(new Set(round.map((question) => question.id)).size, round.length);
      for (const question of round) assertQuestion(question, level);
    }
  }
});
