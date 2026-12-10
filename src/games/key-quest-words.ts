/**
 * Key Quest curriculum. Add words or sentences to a lesson's lists to lengthen that round.
 * Each line may use only letters and marks from this lesson and earlier ones.
 * Lessons before the letter A use short letter patterns. Real words start at home-a.
 */

export type StageName = "keys" | "groups" | "words" | "sentences";

export const STAGE_NAMES: StageName[] = ["keys", "groups", "words", "sentences"];

export const STAGE_LABEL: Record<StageName, string> = {
  keys: "Single keys",
  groups: "Letter groups",
  words: "Words",
  sentences: "Short sentences",
};

export type LessonScript = {
  id: string;
  title: string;
  tease: string;
  /** Keys this lesson introduces. "shift" means capitals, not a new letter. */
  fresh: string[];
  keys: string[];
  groups: string[];
  words: string[];
  sentences: string[];
  /** More words for the optional tricky-key drill. Safe to extend. */
  extra: string[];
};

export const HOME_ROW_IDS = ["home-fj", "home-dk", "home-sl", "home-a"] as const;

export const lessons: LessonScript[] = [
  {
    id: "home-fj",
    title: "Home bumps",
    tease: "F and J have the little bumps on the home row.",
    fresh: ["f", "j"],
    keys: ["f j f j", "j f j f", "f f j j", "f j j f"],
    groups: ["fj jf fj", "ff jj fj", "jfj fjf", "fj fj jj"],
    words: ["fj", "jf", "ff", "jj"],
    sentences: ["fj jf fj", "ff jj fj", "fj fj jf"],
    extra: ["fjf", "jfj"],
  },
  {
    id: "home-dk",
    title: "Home pair",
    tease: "D and K sit right beside those bumps.",
    fresh: ["d", "k"],
    keys: ["d k d k", "k d k d", "f d j k", "d f k j"],
    groups: ["dk kd fd", "jk kf dj", "fdk jkd", "kj df"],
    words: ["dk", "kd", "fd", "jk"],
    sentences: ["dk fd jk", "fd jk dk", "jk dk fd"],
    extra: ["fdk", "jkd"],
  },
  {
    id: "home-sl",
    title: "Home stretch",
    tease: "S and L are the next fingers out.",
    fresh: ["s", "l"],
    keys: ["s l s l", "l s l s", "f s j l", "s d l k"],
    groups: ["sl ls fl", "sk ld js", "slf ldk", "ls sl fl"],
    words: ["sl", "ls", "fl", "sk"],
    sentences: ["sl fl sk", "fl ls sk", "ls fl sl"],
    extra: ["fls", "skl"],
  },
  {
    id: "home-a",
    title: "Home row",
    tease: "A and the semicolon finish the home row.",
    fresh: ["a", ";"],
    keys: ["a ; a ;", "; a ; a", "a s a l", "f a j ;"],
    groups: ["a; ;a as", "al ad fa", "a;a ;a;", "ja la sa"],
    words: ["sad", "dad", "ask", "salad"],
    sentences: ["a sad lad", "dad asks a lass", "a salad falls"],
    extra: ["fall", "lass", "flask", "add", "all", "lad", "fad", "asks"],
  },
  {
    id: "reach-gh",
    title: "Middle reach",
    tease: "G and H are a small reach in from F and J.",
    fresh: ["g", "h"],
    keys: ["g h g h", "h g h g", "f g j h", "g a h a"],
    groups: ["gh hg ga", "ha ag la", "ghg hgh", "lag had"],
    words: ["had", "flag", "glad", "half"],
    sentences: ["dad had a flag", "a glad lass", "half a glass"],
    extra: ["glass", "dash", "flash", "hall", "gal", "lag", "hash", "gas", "flags"],
  },
  {
    id: "top-row",
    title: "Top row",
    tease: "Reach up for the top row, then come back home.",
    fresh: ["q", "w", "e", "r", "t", "y", "u", "i", "o", "p"],
    keys: ["q w e r", "t y u i", "o p o p", "q u i t"],
    groups: ["qw er ty", "ui op qu", "we yo pi", "re to up"],
    words: ["the", "kite", "water", "quiet"],
    sentences: ["the red kite", "a quiet owl", "they saw the water", "put the toy here"],
    extra: ["owl", "they", "toy", "here", "pretty", "yellow", "ride", "tree", "said", "play", "like", "good", "food", "where", "power", "type"],
  },
  {
    id: "bottom-row",
    title: "Bottom row",
    tease: "Reach down for the bottom row, then come back home.",
    fresh: ["z", "x", "c", "v", "b", "n", "m"],
    keys: ["z x c v", "b n m m", "z a x a", "c v b n"],
    groups: ["zx cv bn", "mm zz bb", "cat van", "zip box"],
    words: ["cat", "fox", "box", "zip"],
    sentences: ["the cat can nap", "a fox sat in a box", "mom had a map", "zip the van"],
    extra: ["map", "van", "mom", "jump", "next", "back", "cave", "mix", "nap", "can"],
  },
  {
    id: "capitals",
    title: "Capitals",
    tease: "Hold Shift with the other hand, then press the letter.",
    fresh: ["shift"],
    keys: ["F f J j", "D d K k", "S s L l", "A a G g"],
    groups: ["Ff Jj Dd", "Kk Ss Ll", "Aa Gg Hh", "Qq Ww Ee"],
    words: ["Pip", "Kit", "Dad", "Dot"],
    sentences: ["Pip had a flag", "Kit saw the kite", "Dad had a salad", "Jo put the toy here"],
    extra: ["Max", "Ben", "The", "Fox"],
  },
  {
    id: "marks",
    title: "Punctuation",
    tease: "Periods, commas, apostrophes, questions, and exclamations.",
    fresh: [".", ",", "'", "?", "!"],
    keys: [". , . ,", "' ? ' ?", "! ! . .", "a. a, a?"],
    groups: ["Hi,", "Wow!", "Kit's", "fox?"],
    words: ["cat.", "box,", "mom's", "zip?"],
    sentences: ["Wow, a red kite!", "Is that a fox?", "Kit's salad.", "Pip had a map."],
    extra: ["Yes!", "Hi,", "Dad's", "Why?"],
  },
];

export function stageLines(lesson: LessonScript, stage: StageName): string[] {
  return lesson[stage];
}
