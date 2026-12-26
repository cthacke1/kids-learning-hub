import { isPrizeId, prizeById } from "./claw-prizes";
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
  type AffixWord,
  type BlendWord,
  type DigraphWord,
  type DiphthongWord,
  type FamilyWord,
  type HeartWord,
  type LetterSound,
  type PictureWord,
  type RControlledWord,
  type SilentEPair,
  type TwoSyllableWord,
  type VowelTeamWord,
  type WordFamily,
} from "./story-content";

export const ROUND_SIZE = 8;
/** A round counts as strong at 80% or better. Two strong rounds master a level. */
export const MASTER_RATE = 0.8;

export const STORY_LEVELS = [
  { id: "letter-sounds", title: "Letter sounds", badge: "Letter listener", emoji: "🔤", blurb: "Hear a sound. Tap the letter." },
  { id: "beginning-sounds", title: "Beginning sounds", badge: "First sounds", emoji: "👂", blurb: "Hear a word. Tap its first letter." },
  { id: "blending", title: "Blending", badge: "Word blender", emoji: "🐱", blurb: "Hear each sound. Tap the picture." },
  { id: "word-families", title: "Rhymes", badge: "Rhyme finder", emoji: "🎵", blurb: "Hear a word. Tap the one that rhymes." },
  { id: "digraphs", title: "Sh, ch, th", badge: "Digraph star", emoji: "🐚", blurb: "Hear a word. Tap sh, ch, or th." },
  { id: "sight-words", title: "Sight words", badge: "Sight reader", emoji: "👀", blurb: "Hear a word. Tap the word." },
  { id: "sl-blends", title: "S and L blends", badge: "Blend builder", emoji: "🛑", blurb: "Hear a word. Tap the blend or the word." },
  { id: "r-ending-blends", title: "R and ending blends", badge: "Ending blend star", emoji: "🐸", blurb: "Hear a word. Tap the blend or the word." },
  { id: "silent-e", title: "Silent-e words", badge: "Silent-e star", emoji: "🪁", blurb: "Hear a word. Tap the silent-e word." },
  { id: "heart-words", title: "Grade 1 heart words", badge: "Heart word reader", emoji: "💛", blurb: "Hear a heart word. Tap the word." },
  { id: "vowel-teams", title: "Vowel teams", badge: "Vowel team star", emoji: "🌧️", blurb: "Hear a word. Tap the vowel team or the word." },
  { id: "r-controlled", title: "R-controlled vowels", badge: "Bossy r reader", emoji: "⭐", blurb: "Hear a word. Tap the r-controlled vowels or the word." },
  { id: "diphthongs", title: "Diphthongs & vowel pairs", badge: "Vowel pair star", emoji: "🪙", blurb: "Hear a word. Tap the vowel pair or the word." },
  { id: "two-syllable", title: "Two-syllable words", badge: "Two-syllable reader", emoji: "🐰", blurb: "Hear a two-syllable word. Tap the word." },
  { id: "word-endings", title: "Word endings & prefixes", badge: "Ending and prefix star", emoji: "🔓", blurb: "Hear a word. Tap the ending, prefix, or word." },
] as const;

export type LevelId = (typeof STORY_LEVELS)[number]["id"];

/** Levels 1–6 stay in order. The harder levels after that are open from the start. */
export const STARTER_LEVEL_COUNT = 6;

export const HARDER_LEVEL_IDS: LevelId[] = STORY_LEVELS.slice(STARTER_LEVEL_COUNT).map((level) => level.id);

export type StoryChoice = {
  id: string;
  label: string;
  emoji?: string;
  /** Spoken form, when it should differ from the printed label. */
  say?: string;
};

export type StoryQuestion = {
  id: string;
  level: LevelId;
  /** Spoken aloud. Hear it again repeats this. */
  prompt: string;
  /** Short line on screen. It does not name the answer. */
  caption: string;
  emoji?: string;
  choices: StoryChoice[];
  answerId: string;
  /** Letter, family, digraph, or word a grown-up sees after a miss. */
  tricky: string;
};

export type SkillStats = {
  correct: number;
  asked: number;
};

export type RoundMark = {
  level: LevelId;
  correct: number;
  asked: number;
};

export type StoryState = {
  v: 1;
  stars: number;
  skills: Partial<Record<LevelId, SkillStats>>;
  /** Miss counts still being practiced. This is the source of truth for tricky. */
  misses: Record<string, number>;
  /** Top misses, most missed first. Saved so grown-ups can read it. */
  tricky: string[];
  rounds: RoundMark[];
  /** Badges stick once earned. */
  mastered: LevelId[];
  /** Prize ids won from the claw machine, with how many of each. */
  prizes: Record<string, number>;
  /** Misses in a row at the claw. Two misses make the next grab a win. */
  clawMisses: number;
};

const FAMILIES: WordFamily[] = ["-at", "-an", "-ig", "-op", "-ug"];
const LEVEL_IDS = new Set<string>(STORY_LEVELS.map((level) => level.id));
const TRICKY_KEY = /^[A-Za-z-]{1,16}$/;
const SOUND = new Map(letterSounds.map((item) => [item.letter, item.sound]));

export function emptyStoryState(): StoryState {
  return { v: 1, stars: 0, skills: {}, misses: {}, tricky: [], rounds: [], mastered: [], prizes: {}, clawMisses: 0 };
}

function clampCount(value: unknown, max: number): number {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return 0;
  return Math.min(max, Math.floor(value));
}

function rankTricky(misses: Record<string, number>): string[] {
  return Object.entries(misses)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 8)
    .map(([key]) => key);
}

function orderMastered(ids: LevelId[]): LevelId[] {
  return STORY_LEVELS.map((level) => level.id).filter((id) => ids.includes(id));
}

export function parseStoryState(value: unknown): StoryState {
  if (!value || typeof value !== "object" || Array.isArray(value)) return emptyStoryState();
  const raw = value as Record<string, unknown>;
  if (raw.v !== 1) return emptyStoryState();
  const state = emptyStoryState();
  state.stars = clampCount(raw.stars, 1_000_000);
  if (raw.misses && typeof raw.misses === "object" && !Array.isArray(raw.misses)) {
    for (const [key, count] of Object.entries(raw.misses as Record<string, unknown>)) {
      if (!TRICKY_KEY.test(key)) continue;
      const misses = clampCount(count, 99);
      if (misses > 0) state.misses[key] = misses;
    }
  }
  state.tricky = rankTricky(state.misses);
  if (raw.skills && typeof raw.skills === "object" && !Array.isArray(raw.skills)) {
    for (const [name, stats] of Object.entries(raw.skills as Record<string, unknown>)) {
      if (!LEVEL_IDS.has(name) || !stats || typeof stats !== "object" || Array.isArray(stats)) continue;
      const row = stats as Record<string, unknown>;
      const asked = clampCount(row.asked, 1_000_000);
      const correct = Math.min(asked, clampCount(row.correct, 1_000_000));
      state.skills[name as LevelId] = { correct, asked };
    }
  }
  if (Array.isArray(raw.rounds)) {
    for (const round of raw.rounds) {
      if (!round || typeof round !== "object" || Array.isArray(round)) continue;
      const row = round as Record<string, unknown>;
      if (typeof row.level !== "string" || !LEVEL_IDS.has(row.level)) continue;
      const asked = clampCount(row.asked, ROUND_SIZE);
      if (asked === 0) continue;
      state.rounds.push({
        level: row.level as LevelId,
        asked,
        correct: Math.min(asked, clampCount(row.correct, ROUND_SIZE)),
      });
    }
    state.rounds = state.rounds.slice(-40);
  }
  if (Array.isArray(raw.mastered)) {
    const ids = raw.mastered.filter((id): id is LevelId => typeof id === "string" && LEVEL_IDS.has(id));
    state.mastered = orderMastered([...new Set(ids)]);
  }
  state.clawMisses = clampCount(raw.clawMisses, 2);
  if (raw.prizes && typeof raw.prizes === "object" && !Array.isArray(raw.prizes)) {
    for (const [id, count] of Object.entries(raw.prizes as Record<string, unknown>)) {
      if (!isPrizeId(id)) continue;
      const kept = clampCount(count, 99);
      if (kept > 0) state.prizes[id] = kept;
    }
  }
  return state;
}

export function phoneme(letter: string): string {
  const sound = SOUND.get(letter);
  if (!sound) throw new Error(`No sound for ${letter}`);
  return sound;
}

export function noteAttempt(state: StoryState, level: LevelId, tricky: string, correct: boolean): StoryState {
  const misses = { ...state.misses };
  if (TRICKY_KEY.test(tricky)) {
    if (correct) delete misses[tricky];
    else misses[tricky] = Math.min(99, (misses[tricky] ?? 0) + 1);
  }
  const ranked = Object.entries(misses)
    .filter(([, count]) => count > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 24);
  const kept = Object.fromEntries(ranked);
  const current = state.skills[level] ?? { correct: 0, asked: 0 };
  return {
    ...state,
    stars: state.stars + (correct ? 1 : 0),
    misses: kept,
    tricky: rankTricky(kept),
    skills: {
      ...state.skills,
      [level]: {
        correct: current.correct + (correct ? 1 : 0),
        asked: current.asked + 1,
      },
    },
  };
}

export function recordRound(state: StoryState, level: LevelId, correct: number, asked: number): StoryState {
  const askedSafe = Math.max(0, Math.min(ROUND_SIZE, Math.floor(asked)));
  const correctSafe = Math.min(askedSafe, Math.max(0, Math.floor(Number.isFinite(correct) ? correct : 0)));
  if (askedSafe === 0) return state;
  const rounds = [...state.rounds, { level, correct: correctSafe, asked: askedSafe }].slice(-40);
  const recent = rounds.filter((round) => round.level === level).slice(-2);
  const passed = recent.length >= 2 && recent.every((round) => round.correct / round.asked >= MASTER_RATE);
  const mastered = state.mastered.includes(level) || !passed ? state.mastered : orderMastered([...state.mastered, level]);
  return { ...state, rounds, mastered };
}

export function isHarderLevel(level: LevelId): boolean {
  return HARDER_LEVEL_IDS.includes(level);
}

export function isLevelOpen(state: StoryState, level: LevelId): boolean {
  const index = STORY_LEVELS.findIndex((item) => item.id === level);
  if (index < 0) return false;
  if (index === 0 || index >= STARTER_LEVEL_COUNT) return true;
  return STORY_LEVELS.slice(0, index).every((item) => state.mastered.includes(item.id));
}

export function currentLevel(state: StoryState): LevelId {
  const next = STORY_LEVELS.find((level) => !state.mastered.includes(level.id));
  return next?.id ?? STORY_LEVELS[STORY_LEVELS.length - 1].id;
}

export function levelLabel(state: StoryState): string {
  const id = currentLevel(state);
  const index = STORY_LEVELS.findIndex((level) => level.id === id);
  const title = STORY_LEVELS[index]?.title ?? "Letter sounds";
  return `${index + 1} · ${title}`;
}

export function storyBadges(state: StoryState): string[] {
  const labels: string[] = STORY_LEVELS.filter((level) => state.mastered.includes(level.id)).map((level) => level.badge);
  if (labels.length === STORY_LEVELS.length) labels.push("Story star");
  return labels;
}

export function storyTrickyText(value: unknown): string {
  const state = parseStoryState(value);
  if (state.tricky.length === 0) return "";
  return `Tricky: ${state.tricky.join(", ")}`;
}

export function storyPrizeText(value: unknown): string {
  const state = parseStoryState(value);
  const parts = Object.entries(state.prizes)
    .filter(([, count]) => count > 0)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([id, count]) => {
      const prize = prizeById(id);
      if (!prize) return "";
      return count > 1 ? `${prize.name} ×${count}` : prize.name;
    })
    .filter((part) => part.length > 0);
  if (parts.length === 0) return "";
  return `Prizes: ${parts.join(", ")}`;
}

export function spokenAnswer(question: StoryQuestion): string {
  const answer = question.choices.find((choice) => choice.id === question.answerId);
  return answer?.say ?? answer?.label ?? "that one";
}

export function feedbackLine(question: StoryQuestion, correct: boolean): string {
  const answer = question.choices.find((choice) => choice.id === question.answerId);
  const name = answer?.label ?? "that one";
  if (correct) return `Yes! ${name}`;
  return `Let's listen again. This one is ${name}.`;
}

export function revealSpeech(question: StoryQuestion, correct: boolean): string {
  const say = spokenAnswer(question);
  if (correct) return `Yes! ${say}.`;
  return `Let's listen again. ${question.prompt} This one is ${say}.`;
}

function shuffle<T>(list: T[], random: () => number): T[] {
  const next = list.slice();
  for (let i = next.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    const swap = next[i];
    next[i] = next[j];
    next[j] = swap;
  }
  return next;
}

function take<T>(list: T[], count: number, random: () => number): T[] {
  return shuffle(list, random).slice(0, count);
}

function letterChoice(letter: string, letterCase: "upper" | "lower"): StoryChoice {
  const label = letterCase === "upper" ? letter.toUpperCase() : letter;
  return { id: letter, label, say: label };
}

function letterSet(target: LetterSound, letterCase: "upper" | "lower", random: () => number): StoryChoice[] {
  const usedSounds = new Set([target.sound]);
  const picked: LetterSound[] = [target];
  for (const item of shuffle(letterSounds, random)) {
    if (item.letter === target.letter || usedSounds.has(item.sound)) continue;
    usedSounds.add(item.sound);
    picked.push(item);
    if (picked.length === 4) break;
  }
  return shuffle(picked, random).map((item) => letterChoice(item.letter, letterCase));
}

function pictureChoice(item: PictureWord | FamilyWord): StoryChoice {
  return { id: item.id, label: item.word, emoji: item.emoji, say: item.word };
}

function pickPictures<T extends { id: string; emoji: string }>(items: T[], count: number, random: () => number, usedEmoji: Set<string>): T[] {
  const shuffled = shuffle(items, random);
  const picked: T[] = [];
  const emojis = new Set(usedEmoji);
  const ids = new Set<string>();
  for (const item of shuffled) {
    if (ids.has(item.id) || emojis.has(item.emoji)) continue;
    ids.add(item.id);
    emojis.add(item.emoji);
    picked.push(item);
    if (picked.length === count) return picked;
  }
  for (const item of shuffled) {
    if (ids.has(item.id)) continue;
    ids.add(item.id);
    picked.push(item);
    if (picked.length === count) break;
  }
  return picked;
}

function blendPrompt(word: string): string {
  const parts = word.split("").map((letter) => phoneme(letter));
  return `Listen. ${parts.join(". ")}. Tap the picture.`;
}

function buildLetters(random: () => number): StoryQuestion[] {
  return take(letterSounds, ROUND_SIZE, random).map((target, index) => {
    const letterCase = index % 2 === 0 ? "upper" : "lower";
    return {
      id: `letter-${target.letter}-${letterCase}`,
      level: "letter-sounds",
      prompt: `Which letter says ${target.sound}, like ${target.like}?`,
      caption: "Tap the letter",
      emoji: "👂",
      choices: letterSet(target, letterCase, random),
      answerId: target.letter,
      tricky: target.letter,
    };
  });
}

function buildBeginning(random: () => number): StoryQuestion[] {
  return take(beginningWords, ROUND_SIZE, random).map((word) => {
    const target = letterSounds.find((item) => item.letter === word.letter);
    if (!target) throw new Error(`No letter sound for ${word.letter}`);
    return {
      id: `begin-${word.id}`,
      level: "beginning-sounds" as const,
      prompt: `${word.word}. Tap the first letter.`,
      caption: "Tap the first letter",
      emoji: word.emoji,
      choices: letterSet(target, "upper", random),
      answerId: word.letter,
      tricky: word.letter,
    };
  });
}

function buildBlending(random: () => number): StoryQuestion[] {
  return take(cvcWords, ROUND_SIZE, random).map((word) => {
    const others = cvcWords.filter((item) => item.id !== word.id);
    const choices = shuffle([word, ...pickPictures(others, 2, random, new Set([word.emoji]))], random).map(pictureChoice);
    return {
      id: `blend-${word.id}`,
      level: "blending" as const,
      prompt: blendPrompt(word.word),
      caption: "Tap the picture",
      emoji: "👂",
      choices,
      answerId: word.id,
      tricky: word.word,
    };
  });
}

function rhymeDistractors(family: WordFamily, random: () => number): FamilyWord[] {
  const pool = familyWords.filter((item) => item.family !== family);
  const shuffled = shuffle(pool, random);
  const picked: FamilyWord[] = [];
  const used = new Set<WordFamily>();
  for (const item of shuffled) {
    if (used.has(item.family)) continue;
    used.add(item.family);
    picked.push(item);
    if (picked.length === 2) return picked;
  }
  return picked;
}

function buildRhymes(random: () => number): StoryQuestion[] {
  const cues = take(familyWords, 6, random);
  const rhymes = cues.map((cue) => {
    const same = familyWords.filter((item) => item.family === cue.family && item.id !== cue.id);
    const answer = take(same, 1, random)[0];
    if (!answer) throw new Error(`No rhyme for ${cue.word}`);
    const choices = shuffle([answer, ...rhymeDistractors(cue.family, random)], random).map(pictureChoice);
    const names = choices.map((choice) => choice.say ?? choice.label).join(". ");
    return {
      id: `rhyme-${cue.id}`,
      level: "word-families" as const,
      prompt: `${cue.word}. Tap the rhyme. ${names}.`,
      caption: "Tap the rhyme",
      emoji: cue.emoji,
      choices,
      answerId: answer.id,
      tricky: cue.family,
    };
  });
  const familyPicks = take(FAMILIES, 2, random);
  const families = familyPicks.map((family, index) => {
    const samples = take(familyWords.filter((item) => item.family === family), 2, random);
    const shown = shuffle([family, ...take(FAMILIES.filter((item) => item !== family), 2, random)], random);
    const choices = shown.map((id) => ({ id, label: id, say: id.slice(1) }));
    const names = choices.map((choice) => choice.say).join(". ");
    return {
      id: `family-${family}-${index}`,
      level: "word-families" as const,
      prompt: `${samples[0].word}. ${samples[1].word}. These rhyme. Tap the family. ${names}.`,
      caption: "Tap the family",
      emoji: "🎵",
      choices,
      answerId: family,
      tricky: family,
    };
  });
  return [...rhymes, ...families];
}

function buildDigraphs(random: () => number): StoryQuestion[] {
  const choices: StoryChoice[] = [
    { id: "sh", label: "sh", say: "shh" },
    { id: "ch", label: "ch", say: "ch" },
    { id: "th", label: "th", say: "th" },
  ];
  return take(digraphWords, ROUND_SIZE, random).map((word: DigraphWord) => ({
    id: `digraph-${word.id}`,
    level: "digraphs" as const,
    prompt: `${word.word}. Tap the sound at the ${word.where === "start" ? "beginning" : "end"}. shh. ch. th.`,
    caption: word.where === "start" ? "Tap the beginning sound" : "Tap the ending sound",
    emoji: word.emoji,
    choices,
    answerId: word.digraph,
    tricky: word.digraph,
  }));
}

function buildSight(random: () => number): StoryQuestion[] {
  return take(sightWords, ROUND_SIZE, random).map((word) => {
    const choices = shuffle([word, ...take(sightWords.filter((item) => item !== word), 2, random)], random).map((item) => ({
      id: item,
      label: item,
      say: item,
    }));
    return {
      id: `sight-${word}`,
      level: "sight-words" as const,
      prompt: `Find the word. ${word}.`,
      caption: "Tap the word",
      choices,
      answerId: word,
      tricky: word,
    };
  });
}

function wordChoice(word: string): StoryChoice {
  return { id: word, label: word, say: word };
}

function patternChoice(id: string): StoryChoice {
  return { id, label: id, say: id.replace(/-/g, "") };
}

function fourPatternChoices(answer: string, near: string[], random: () => number): StoryChoice[] {
  const picked = [answer];
  for (const item of shuffle(near, random)) {
    if (picked.includes(item)) continue;
    picked.push(item);
    if (picked.length === 4) break;
  }
  if (picked.length < 4) throw new Error(`Need four choices for ${answer}`);
  return shuffle(picked, random).map(patternChoice);
}

function fourChoices(answer: string, near: string[], random: () => number): StoryChoice[] {
  const picked = [answer];
  for (const item of shuffle(near, random)) {
    if (picked.includes(item)) continue;
    picked.push(item);
    if (picked.length === 4) break;
  }
  if (picked.length < 4) throw new Error(`Need four choices for ${answer}`);
  return shuffle(picked, random).map(wordChoice);
}

function blendChoices(blend: string, random: () => number): StoryChoice[] {
  const near = blendNeighbors[blend];
  if (!near || near.length < 3) throw new Error(`Need close blends for ${blend}`);
  return fourChoices(blend, near, random);
}

function buildBlendLevel(level: "sl-blends" | "r-ending-blends", words: BlendWord[], random: () => number): StoryQuestion[] {
  return take(words, ROUND_SIZE, random).map((item, index) => {
    const tapBlend = index % 2 === 0;
    if (tapBlend) {
      const place = item.where === "start" ? "beginning" : "end";
      return {
        id: `${level}-blend-${item.id}`,
        level,
        prompt: `${item.word}. Tap the blend at the ${place}.`,
        caption: item.where === "start" ? "Tap the first blend" : "Tap the last blend",
        emoji: item.emoji,
        choices: blendChoices(item.blend, random),
        answerId: item.blend,
        tricky: item.blend,
      };
    }
    return {
      id: `${level}-word-${item.id}`,
      level,
      prompt: `${item.word}. Tap the word.`,
      caption: "Tap the word",
      emoji: item.emoji,
      choices: fourChoices(item.word, item.near, random),
      answerId: item.word,
      tricky: item.word,
    };
  });
}

function silentChoices(pair: SilentEPair, answer: string, random: () => number): StoryChoice[] {
  const near = answer === pair.long.word ? pair.near : [pair.long.word, ...pair.near.filter((item) => item !== pair.short.word)];
  return fourChoices(answer, near, random);
}

function buildSilentE(random: () => number): StoryQuestion[] {
  return take(silentEPairs, ROUND_SIZE, random).map((pair, index) => {
    if (index % 2 === 0) {
      return {
        id: `silent-long-${pair.id}`,
        level: "silent-e" as const,
        prompt: `${pair.long.word}. Tap the word with the silent e.`,
        caption: "Tap the silent-e word",
        emoji: pair.long.emoji,
        choices: silentChoices(pair, pair.long.word, random),
        answerId: pair.long.word,
        tricky: pair.long.word,
      };
    }
    const hearLong = index % 4 === 1;
    const answer = hearLong ? pair.long : pair.short;
    return {
      id: `silent-sentence-${pair.id}`,
      level: "silent-e" as const,
      prompt: `${pair.sentence} Tap the word you heard.`,
      caption: "Choose the word you heard",
      emoji: answer.emoji,
      choices: silentChoices(pair, answer.word, random),
      answerId: answer.word,
      tricky: answer.word,
    };
  });
}

function buildHeart(random: () => number): StoryQuestion[] {
  return take(heartWords, ROUND_SIZE, random).map((item: HeartWord, index) => {
    const sentence = index % 2 === 1;
    return {
      id: `heart-${item.word}`,
      level: "heart-words" as const,
      prompt: sentence ? `${item.sentence} Tap the heart word.` : `Find the word. ${item.word}.`,
      caption: sentence ? "Tap the heart word" : "Tap the word",
      choices: fourChoices(item.word, item.near, random),
      answerId: item.word,
      tricky: item.word,
    };
  });
}

function teamChoices(team: string, near: string[] | undefined, random: () => number): StoryChoice[] {
  if (!near || near.length < 3) throw new Error(`Need close teams for ${team}`);
  return fourChoices(team, near, random);
}

function buildVowelTeams(random: () => number): StoryQuestion[] {
  return take(vowelTeamWords, ROUND_SIZE, random).map((item: VowelTeamWord, index) => {
    if (index % 2 === 0) {
      return {
        id: `vowel-team-${item.id}`,
        level: "vowel-teams" as const,
        prompt: `${item.word}. Tap the vowel team.`,
        caption: "Tap the vowel team",
        emoji: item.emoji,
        choices: teamChoices(item.team, vowelTeamNeighbors[item.team], random),
        answerId: item.team,
        tricky: item.team,
      };
    }
    return {
      id: `vowel-word-${item.id}`,
      level: "vowel-teams" as const,
      prompt: `${item.word}. Tap the word.`,
      caption: "Tap the word",
      emoji: item.emoji,
      choices: fourChoices(item.word, item.near, random),
      answerId: item.word,
      tricky: item.word,
    };
  });
}

function buildRControlled(random: () => number): StoryQuestion[] {
  return take(rControlledWords, ROUND_SIZE, random).map((item: RControlledWord, index) => {
    if (index % 2 === 0) {
      return {
        id: `r-controlled-team-${item.id}`,
        level: "r-controlled" as const,
        prompt: `${item.word}. Tap the r-controlled vowels.`,
        caption: "Tap the r-controlled vowels",
        emoji: item.emoji,
        choices: teamChoices(item.pattern, rControlledNeighbors[item.pattern], random),
        answerId: item.pattern,
        tricky: item.pattern,
      };
    }
    return {
      id: `r-controlled-word-${item.id}`,
      level: "r-controlled" as const,
      prompt: `${item.word}. Tap the word.`,
      caption: "Tap the word",
      emoji: item.emoji,
      choices: fourChoices(item.word, item.near, random),
      answerId: item.word,
      tricky: item.word,
    };
  });
}

function buildDiphthongs(random: () => number): StoryQuestion[] {
  return take(diphthongWords, ROUND_SIZE, random).map((item: DiphthongWord, index) => {
    if (index % 2 === 0) {
      return {
        id: `diphthong-pair-${item.id}`,
        level: "diphthongs" as const,
        prompt: `${item.word}. Tap the vowel pair.`,
        caption: "Tap the vowel pair",
        emoji: item.emoji,
        choices: teamChoices(item.pair, diphthongNeighbors[item.pair], random),
        answerId: item.pair,
        tricky: item.pair,
      };
    }
    return {
      id: `diphthong-word-${item.id}`,
      level: "diphthongs" as const,
      prompt: `${item.word}. Tap the word.`,
      caption: "Tap the word",
      emoji: item.emoji,
      choices: fourChoices(item.word, item.near, random),
      answerId: item.word,
      tricky: item.word,
    };
  });
}

function buildTwoSyllable(random: () => number): StoryQuestion[] {
  return take(twoSyllableWords, ROUND_SIZE, random).map((item: TwoSyllableWord, index) => {
    const sentence = index % 2 === 1;
    return {
      id: `two-syllable-${item.id}`,
      level: "two-syllable" as const,
      prompt: sentence ? `${item.sentence} Tap the word you heard.` : `${item.word}. Tap the word.`,
      caption: sentence ? "Choose the word you heard" : "Tap the word",
      emoji: item.emoji,
      choices: fourChoices(item.word, item.near, random),
      answerId: item.word,
      tricky: item.word,
    };
  });
}

function isPrefix(affix: AffixWord["affix"]): affix is "un-" | "re-" {
  return affix === "un-" || affix === "re-";
}

function buildWordEndings(random: () => number): StoryQuestion[] {
  return take(affixWords, ROUND_SIZE, random).map((item: AffixWord, index) => {
    const mode = index % 3;
    if (mode === 0) {
      return {
        id: `affix-word-${item.id}`,
        level: "word-endings" as const,
        prompt: `${item.word}. Tap the word.`,
        caption: "Tap the word",
        emoji: item.emoji,
        choices: fourChoices(item.word, item.near, random),
        answerId: item.word,
        tricky: item.word,
      };
    }
    if (mode === 1) {
      const prefix = isPrefix(item.affix);
      const near = isPrefix(item.affix) ? prefixNeighbors[item.affix] : endingNeighbors[item.affix];
      return {
        id: `affix-form-${item.id}`,
        level: "word-endings" as const,
        prompt: prefix ? `${item.word}. Tap the prefix.` : `${item.word}. Tap the ending.`,
        caption: prefix ? "Tap the prefix" : "Tap the ending",
        emoji: item.emoji,
        choices: fourPatternChoices(item.affix, near, random),
        answerId: item.affix,
        tricky: item.affix,
      };
    }
    return {
      id: `affix-meaning-${item.id}`,
      level: "word-endings" as const,
      prompt: `${item.meaning} Tap the word.`,
      caption: "Tap the word that matches",
      emoji: item.emoji,
      choices: fourChoices(item.word, item.near, random),
      answerId: item.word,
      tricky: item.word,
    };
  });
}

export function buildRound(level: LevelId, random: () => number = Math.random): StoryQuestion[] {
  if (level === "letter-sounds") return buildLetters(random);
  if (level === "beginning-sounds") return buildBeginning(random);
  if (level === "blending") return buildBlending(random);
  if (level === "word-families") return buildRhymes(random);
  if (level === "digraphs") return buildDigraphs(random);
  if (level === "sight-words") return buildSight(random);
  if (level === "sl-blends") return buildBlendLevel(level, slBlendWords, random);
  if (level === "r-ending-blends") return buildBlendLevel(level, rEndBlendWords, random);
  if (level === "silent-e") return buildSilentE(random);
  if (level === "heart-words") return buildHeart(random);
  if (level === "vowel-teams") return buildVowelTeams(random);
  if (level === "r-controlled") return buildRControlled(random);
  if (level === "diphthongs") return buildDiphthongs(random);
  if (level === "two-syllable") return buildTwoSyllable(random);
  return buildWordEndings(random);
}
