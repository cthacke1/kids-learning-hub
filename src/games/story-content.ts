/**
 * Story Sounds word lists. Add a line to teach another word.
 * Pictures are emoji, so the game does not fetch images.
 * Keep every word concrete and kind: no scares, brands, or real people.
 */

export type LetterSound = {
  letter: string;
  /** A sound the device voice can say. Approximations, not recorded phonemes. */
  sound: string;
  /** A familiar word that starts with this letter, spoken with the sound. */
  like: string;
};

export type BeginningWord = {
  id: string;
  word: string;
  emoji: string;
  letter: string;
};

export type PictureWord = {
  id: string;
  word: string;
  emoji: string;
};

export type WordFamily = "-at" | "-an" | "-ig" | "-op" | "-ug";

export type FamilyWord = {
  id: string;
  word: string;
  emoji: string;
  family: WordFamily;
};

export type Digraph = "sh" | "ch" | "th";

export type DigraphWord = {
  id: string;
  word: string;
  emoji: string;
  digraph: Digraph;
  where: "start" | "end";
};

export type BlendGroup = "sl" | "r-end";

export type BlendWord = {
  id: string;
  word: string;
  emoji: string;
  blend: string;
  where: "start" | "end";
  group: BlendGroup;
  /** Close blend words used as tap-the-word distractors. */
  near: string[];
};

export type SilentEPair = {
  id: string;
  short: PictureWord;
  long: PictureWord;
  vowel: "a" | "i" | "o" | "u";
  /** Close silent-e and short-vowel words for the four choices. */
  near: string[];
  sentence: string;
};

export type HeartWord = {
  word: string;
  near: string[];
  sentence: string;
};

export type VowelTeam = "ai" | "ay" | "ee" | "ea" | "oa" | "ow" | "igh" | "ie";

export type VowelTeamWord = {
  id: string;
  word: string;
  emoji: string;
  team: VowelTeam;
  /** Close phonics spellings used as tap-the-word distractors. */
  near: string[];
};

export type RControlled = "ar" | "or" | "er" | "ir" | "ur";

export type RControlledWord = {
  id: string;
  word: string;
  emoji: string;
  pattern: RControlled;
  /** Close phonics spellings used as tap-the-word distractors. */
  near: string[];
};

export const letterSounds: LetterSound[] = [
  { letter: "a", sound: "ah", like: "apple" },
  { letter: "b", sound: "buh", like: "bear" },
  { letter: "c", sound: "kuh", like: "cat" },
  { letter: "d", sound: "duh", like: "dog" },
  { letter: "e", sound: "eh", like: "egg" },
  { letter: "f", sound: "fff", like: "fish" },
  { letter: "g", sound: "guh", like: "goat" },
  { letter: "h", sound: "huh", like: "hat" },
  { letter: "i", sound: "ih", like: "ice" },
  { letter: "j", sound: "juh", like: "juice" },
  { letter: "k", sound: "kuh", like: "kite" },
  { letter: "l", sound: "lll", like: "lion" },
  { letter: "m", sound: "mmm", like: "moon" },
  { letter: "n", sound: "nnn", like: "nest" },
  { letter: "o", sound: "aw", like: "octopus" },
  { letter: "p", sound: "puh", like: "pig" },
  { letter: "q", sound: "kwuh", like: "queen" },
  { letter: "r", sound: "rrr", like: "ring" },
  { letter: "s", sound: "sss", like: "sun" },
  { letter: "t", sound: "tuh", like: "tiger" },
  { letter: "u", sound: "uh", like: "umbrella" },
  { letter: "v", sound: "vvv", like: "van" },
  { letter: "w", sound: "wuh", like: "wolf" },
  { letter: "x", sound: "ks", like: "x-ray" },
  { letter: "y", sound: "yuh", like: "yarn" },
  { letter: "z", sound: "zzz", like: "zebra" },
];

export const beginningWords: BeginningWord[] = [
  { id: "apple", word: "apple", emoji: "🍎", letter: "a" },
  { id: "bear", word: "bear", emoji: "🐻", letter: "b" },
  { id: "cat", word: "cat", emoji: "🐱", letter: "c" },
  { id: "dog", word: "dog", emoji: "🐶", letter: "d" },
  { id: "egg", word: "egg", emoji: "🥚", letter: "e" },
  { id: "fish", word: "fish", emoji: "🐟", letter: "f" },
  { id: "goat", word: "goat", emoji: "🐐", letter: "g" },
  { id: "hat", word: "hat", emoji: "🎩", letter: "h" },
  { id: "ice", word: "ice", emoji: "🧊", letter: "i" },
  { id: "juice", word: "juice", emoji: "🧃", letter: "j" },
  { id: "kite", word: "kite", emoji: "🪁", letter: "k" },
  { id: "lion", word: "lion", emoji: "🦁", letter: "l" },
  { id: "moon", word: "moon", emoji: "🌙", letter: "m" },
  { id: "nest", word: "nest", emoji: "🪺", letter: "n" },
  { id: "octopus", word: "octopus", emoji: "🐙", letter: "o" },
  { id: "pig", word: "pig", emoji: "🐷", letter: "p" },
  { id: "queen", word: "queen", emoji: "👑", letter: "q" },
  { id: "ring", word: "ring", emoji: "💍", letter: "r" },
  { id: "sun", word: "sun", emoji: "☀️", letter: "s" },
  { id: "tiger", word: "tiger", emoji: "🐯", letter: "t" },
  { id: "umbrella", word: "umbrella", emoji: "☂️", letter: "u" },
  { id: "van", word: "van", emoji: "🚐", letter: "v" },
  { id: "wolf", word: "wolf", emoji: "🐺", letter: "w" },
  { id: "x-ray", word: "x-ray", emoji: "🩻", letter: "x" },
  { id: "yarn", word: "yarn", emoji: "🧶", letter: "y" },
  { id: "zebra", word: "zebra", emoji: "🦓", letter: "z" },
];

/** Short-vowel consonant-vowel-consonant words with a picture of that word. */
export const cvcWords: PictureWord[] = [
  { id: "cat", word: "cat", emoji: "🐱" },
  { id: "hat", word: "hat", emoji: "🎩" },
  { id: "map", word: "map", emoji: "🗺️" },
  { id: "pan", word: "pan", emoji: "🍳" },
  { id: "can", word: "can", emoji: "🥫" },
  { id: "bag", word: "bag", emoji: "👜" },
  { id: "bed", word: "bed", emoji: "🛏️" },
  { id: "pen", word: "pen", emoji: "🖊️" },
  { id: "hen", word: "hen", emoji: "🐔" },
  { id: "net", word: "net", emoji: "🥅" },
  { id: "pig", word: "pig", emoji: "🐷" },
  { id: "pin", word: "pin", emoji: "📌" },
  { id: "wig", word: "wig", emoji: "💇" },
  { id: "dog", word: "dog", emoji: "🐶" },
  { id: "log", word: "log", emoji: "🪵" },
  { id: "pot", word: "pot", emoji: "🍲" },
  { id: "sun", word: "sun", emoji: "☀️" },
  { id: "cup", word: "cup", emoji: "🥤" },
  { id: "bus", word: "bus", emoji: "🚌" },
  { id: "bug", word: "bug", emoji: "🐞" },
  { id: "nut", word: "nut", emoji: "🥜" },
  { id: "bat", word: "bat", emoji: "🦇" },
  { id: "rat", word: "rat", emoji: "🐀" },
  { id: "van", word: "van", emoji: "🚐" },
  { id: "cap", word: "cap", emoji: "🧢" },
  { id: "man", word: "man", emoji: "👨" },
  { id: "fan", word: "fan", emoji: "🪭" },
  { id: "red", word: "red", emoji: "🔴" },
  { id: "ten", word: "ten", emoji: "🔟" },
  { id: "mom", word: "mom", emoji: "👩" },
  { id: "dad", word: "dad", emoji: "🧔" },
  { id: "hug", word: "hug", emoji: "🤗" },
  { id: "web", word: "web", emoji: "🕸️" },
  { id: "mug", word: "mug", emoji: "☕" },
  { id: "kid", word: "kid", emoji: "🧒" },
];

export const familyWords: FamilyWord[] = [
  { id: "cat", word: "cat", emoji: "🐱", family: "-at" },
  { id: "hat", word: "hat", emoji: "🎩", family: "-at" },
  { id: "bat", word: "bat", emoji: "🦇", family: "-at" },
  { id: "rat", word: "rat", emoji: "🐀", family: "-at" },
  { id: "can", word: "can", emoji: "🥫", family: "-an" },
  { id: "fan", word: "fan", emoji: "🪭", family: "-an" },
  { id: "man", word: "man", emoji: "👨", family: "-an" },
  { id: "pan", word: "pan", emoji: "🍳", family: "-an" },
  { id: "van", word: "van", emoji: "🚐", family: "-an" },
  { id: "pig", word: "pig", emoji: "🐷", family: "-ig" },
  { id: "wig", word: "wig", emoji: "💇", family: "-ig" },
  { id: "twig", word: "twig", emoji: "🌿", family: "-ig" },
  { id: "hop", word: "hop", emoji: "🐰", family: "-op" },
  { id: "pop", word: "pop", emoji: "🍿", family: "-op" },
  { id: "shop", word: "shop", emoji: "🏪", family: "-op" },
  { id: "stop", word: "stop", emoji: "🛑", family: "-op" },
  { id: "bug", word: "bug", emoji: "🐞", family: "-ug" },
  { id: "mug", word: "mug", emoji: "☕", family: "-ug" },
  { id: "hug", word: "hug", emoji: "🤗", family: "-ug" },
  { id: "jug", word: "jug", emoji: "🥛", family: "-ug" },
];

export const digraphWords: DigraphWord[] = [
  { id: "ship", word: "ship", emoji: "🚢", digraph: "sh", where: "start" },
  { id: "shoe", word: "shoe", emoji: "👟", digraph: "sh", where: "start" },
  { id: "sheep", word: "sheep", emoji: "🐑", digraph: "sh", where: "start" },
  { id: "shell", word: "shell", emoji: "🐚", digraph: "sh", where: "start" },
  { id: "shop", word: "shop", emoji: "🏪", digraph: "sh", where: "start" },
  { id: "shower", word: "shower", emoji: "🚿", digraph: "sh", where: "start" },
  { id: "fish", word: "fish", emoji: "🐟", digraph: "sh", where: "end" },
  { id: "brush", word: "brush", emoji: "🪥", digraph: "sh", where: "end" },
  { id: "dish", word: "dish", emoji: "🍽️", digraph: "sh", where: "end" },
  { id: "trash", word: "trash", emoji: "🗑️", digraph: "sh", where: "end" },
  { id: "chair", word: "chair", emoji: "🪑", digraph: "ch", where: "start" },
  { id: "cheese", word: "cheese", emoji: "🧀", digraph: "ch", where: "start" },
  { id: "chick", word: "chick", emoji: "🐤", digraph: "ch", where: "start" },
  { id: "cherry", word: "cherry", emoji: "🍒", digraph: "ch", where: "start" },
  { id: "chocolate", word: "chocolate", emoji: "🍫", digraph: "ch", where: "start" },
  { id: "lunch", word: "lunch", emoji: "🥪", digraph: "ch", where: "end" },
  { id: "peach", word: "peach", emoji: "🍑", digraph: "ch", where: "end" },
  { id: "beach", word: "beach", emoji: "🏖️", digraph: "ch", where: "end" },
  { id: "thumb", word: "thumb", emoji: "👍", digraph: "th", where: "start" },
  { id: "three", word: "three", emoji: "3️⃣", digraph: "th", where: "start" },
  { id: "thunder", word: "thunder", emoji: "⛈️", digraph: "th", where: "start" },
  { id: "bath", word: "bath", emoji: "🛁", digraph: "th", where: "end" },
  { id: "tooth", word: "tooth", emoji: "🦷", digraph: "th", where: "end" },
  { id: "mouth", word: "mouth", emoji: "👄", digraph: "th", where: "end" },
];

/**
 * Dolch pre-primer and primer words. "I" stays a capital letter.
 * The rest are lowercase, the way they look in a book.
 */
export const sightWords: string[] = [
  "a", "and", "away", "big", "blue", "can", "come", "down", "find", "for",
  "funny", "go", "help", "here", "I", "in", "is", "it", "jump", "little",
  "look", "make", "me", "my", "not", "one", "play", "red", "run", "said",
  "see", "the", "three", "to", "two", "up", "we", "where", "yellow", "you",
  "all", "am", "are", "at", "ate", "be", "black", "brown", "but", "came",
  "did", "do", "eat", "four", "get", "good", "have", "he", "into", "like",
  "must", "new", "no", "now", "on", "our", "out", "please", "pretty", "ran",
  "ride", "saw", "say", "she", "so", "soon", "that", "there", "they", "this",
  "too", "under", "want", "was", "well", "went", "what", "white", "who", "will",
  "with", "yes",
];

/** Grade 1 s-blends, l-blends, and ending s-blends. */
export const slBlendWords: BlendWord[] = [
  { id: "stop", word: "stop", emoji: "🛑", blend: "st", where: "start", group: "sl", near: ["spot", "step", "shop"] },
  { id: "spin", word: "spin", emoji: "🌀", blend: "sp", where: "start", group: "sl", near: ["spot", "snap", "skip"] },
  { id: "sled", word: "sled", emoji: "🛷", blend: "sl", where: "start", group: "sl", near: ["slip", "slide", "slim"] },
  { id: "swim", word: "swim", emoji: "🏊", blend: "sw", where: "start", group: "sl", near: ["swing", "slim", "stem"] },
  { id: "skip", word: "skip", emoji: "🦘", blend: "sk", where: "start", group: "sl", near: ["skin", "slip", "snip"] },
  { id: "snap", word: "snap", emoji: "🫰", blend: "sn", where: "start", group: "sl", near: ["snack", "spin", "slap"] },
  { id: "smell", word: "smell", emoji: "👃", blend: "sm", where: "start", group: "sl", near: ["smile", "small", "spell"] },
  { id: "star", word: "star", emoji: "⭐", blend: "st", where: "start", group: "sl", near: ["scar", "stir", "stop"] },
  { id: "spot", word: "spot", emoji: "🔴", blend: "sp", where: "start", group: "sl", near: ["stop", "slot", "spat"] },
  { id: "snack", word: "snack", emoji: "🍿", blend: "sn", where: "start", group: "sl", near: ["snap", "stack", "slack"] },
  { id: "smile", word: "smile", emoji: "😊", blend: "sm", where: "start", group: "sl", near: ["smell", "slide", "small"] },
  { id: "snail", word: "snail", emoji: "🐌", blend: "sn", where: "start", group: "sl", near: ["snack", "trail", "small"] },
  { id: "clap", word: "clap", emoji: "👏", blend: "cl", where: "start", group: "sl", near: ["clip", "club", "slap"] },
  { id: "flag", word: "flag", emoji: "🚩", blend: "fl", where: "start", group: "sl", near: ["flat", "flop", "glad"] },
  { id: "glad", word: "glad", emoji: "😄", blend: "gl", where: "start", group: "sl", near: ["flag", "glass", "clap"] },
  { id: "plum", word: "plum", emoji: "🍑", blend: "pl", where: "start", group: "sl", near: ["plus", "plug", "glum"] },
  { id: "block", word: "block", emoji: "🧱", blend: "bl", where: "start", group: "sl", near: ["clock", "flock", "black"] },
  { id: "clock", word: "clock", emoji: "🕐", blend: "cl", where: "start", group: "sl", near: ["block", "flock", "click"] },
  { id: "flip", word: "flip", emoji: "🤸", blend: "fl", where: "start", group: "sl", near: ["clip", "slip", "flop"] },
  { id: "slip", word: "slip", emoji: "🧊", blend: "sl", where: "start", group: "sl", near: ["flip", "clip", "skip"] },
  { id: "plan", word: "plan", emoji: "📝", blend: "pl", where: "start", group: "sl", near: ["clan", "plant", "plus"] },
  { id: "glue", word: "glue", emoji: "🧴", blend: "gl", where: "start", group: "sl", near: ["blue", "clue", "glow"] },
  { id: "cast", word: "cast", emoji: "🎣", blend: "st", where: "end", group: "sl", near: ["fast", "last", "cost"] },
  { id: "fast", word: "fast", emoji: "💨", blend: "st", where: "end", group: "sl", near: ["cast", "last", "fist"] },
  { id: "desk", word: "desk", emoji: "🗄️", blend: "sk", where: "end", group: "sl", near: ["disk", "dusk", "mask"] },
  { id: "nest", word: "nest", emoji: "🪺", blend: "st", where: "end", group: "sl", near: ["best", "rest", "west"] },
  { id: "mask", word: "mask", emoji: "😷", blend: "sk", where: "end", group: "sl", near: ["desk", "task", "dusk"] },
  { id: "list", word: "list", emoji: "📋", blend: "st", where: "end", group: "sl", near: ["last", "lost", "fist"] },
];

/** Grade 1 r-blends and ending blends such as nd, mp, nk, and nt. */
export const rEndBlendWords: BlendWord[] = [
  { id: "frog", word: "frog", emoji: "🐸", blend: "fr", where: "start", group: "r-end", near: ["from", "fog", "trim"] },
  { id: "trip", word: "trip", emoji: "🧳", blend: "tr", where: "start", group: "r-end", near: ["trap", "drip", "grip"] },
  { id: "crab", word: "crab", emoji: "🦀", blend: "cr", where: "start", group: "r-end", near: ["crib", "grab", "drab"] },
  { id: "drum", word: "drum", emoji: "🥁", blend: "dr", where: "start", group: "r-end", near: ["drop", "tram", "grim"] },
  { id: "grin", word: "grin", emoji: "😁", blend: "gr", where: "start", group: "r-end", near: ["grip", "trim", "brim"] },
  { id: "brick", word: "brick", emoji: "🧱", blend: "br", where: "start", group: "r-end", near: ["trick", "crick", "prick"] },
  { id: "train", word: "train", emoji: "🚂", blend: "tr", where: "start", group: "r-end", near: ["trail", "drain", "brain"] },
  { id: "grass", word: "grass", emoji: "🌱", blend: "gr", where: "start", group: "r-end", near: ["glass", "brass", "dress"] },
  { id: "dress", word: "dress", emoji: "👗", blend: "dr", where: "start", group: "r-end", near: ["press", "grass", "tress"] },
  { id: "truck", word: "truck", emoji: "🚚", blend: "tr", where: "start", group: "r-end", near: ["track", "trick", "trunk"] },
  { id: "band", word: "band", emoji: "🎸", blend: "nd", where: "end", group: "r-end", near: ["hand", "sand", "bend"] },
  { id: "jump", word: "jump", emoji: "🦘", blend: "mp", where: "end", group: "r-end", near: ["bump", "lamp", "dump"] },
  { id: "lamp", word: "lamp", emoji: "💡", blend: "mp", where: "end", group: "r-end", near: ["camp", "lump", "limp"] },
  { id: "pink", word: "pink", emoji: "💗", blend: "nk", where: "end", group: "r-end", near: ["sink", "bank", "rink"] },
  { id: "tent", word: "tent", emoji: "⛺", blend: "nt", where: "end", group: "r-end", near: ["bent", "hunt", "tint"] },
  { id: "hand", word: "hand", emoji: "✋", blend: "nd", where: "end", group: "r-end", near: ["band", "sand", "land"] },
  { id: "sand", word: "sand", emoji: "🏖️", blend: "nd", where: "end", group: "r-end", near: ["hand", "band", "send"] },
  { id: "camp", word: "camp", emoji: "🏕️", blend: "mp", where: "end", group: "r-end", near: ["lamp", "bump", "damp"] },
  { id: "sink", word: "sink", emoji: "🚰", blend: "nk", where: "end", group: "r-end", near: ["pink", "bank", "wink"] },
  { id: "bank", word: "bank", emoji: "🏦", blend: "nk", where: "end", group: "r-end", near: ["pink", "sink", "tank"] },
  { id: "hunt", word: "hunt", emoji: "🏹", blend: "nt", where: "end", group: "r-end", near: ["tent", "punt", "hint"] },
  { id: "gift", word: "gift", emoji: "🎁", blend: "ft", where: "end", group: "r-end", near: ["lift", "left", "soft"] },
  { id: "belt", word: "belt", emoji: "👔", blend: "lt", where: "end", group: "r-end", near: ["melt", "felt", "bolt"] },
  { id: "plant", word: "plant", emoji: "🪴", blend: "nt", where: "end", group: "r-end", near: ["print", "slant", "grant"] },
];

/** Short-vowel words paired with the silent-e long-vowel form. */
export const silentEPairs: SilentEPair[] = [
  {
    id: "cape",
    short: { id: "cap", word: "cap", emoji: "🧢" },
    long: { id: "cape", word: "cape", emoji: "🦸" },
    vowel: "a",
    near: ["cap", "cane", "tape"],
    sentence: "The pup wore a cape.",
  },
  {
    id: "kite",
    short: { id: "kit", word: "kit", emoji: "🧰" },
    long: { id: "kite", word: "kite", emoji: "🪁" },
    vowel: "i",
    near: ["kit", "bite", "pine"],
    sentence: "The kite is up high.",
  },
  {
    id: "hope",
    short: { id: "hop", word: "hop", emoji: "🐰" },
    long: { id: "hope", word: "hope", emoji: "🤞" },
    vowel: "o",
    near: ["hop", "rope", "note"],
    sentence: "I hope we can hop.",
  },
  {
    id: "cube",
    short: { id: "cub", word: "cub", emoji: "🐻" },
    long: { id: "cube", word: "cube", emoji: "🧊" },
    vowel: "u",
    near: ["cub", "tube", "cute"],
    sentence: "The ice cube is cold.",
  },
  {
    id: "tape",
    short: { id: "tap", word: "tap", emoji: "🚰" },
    long: { id: "tape", word: "tape", emoji: "📼" },
    vowel: "a",
    near: ["tap", "cape", "cane"],
    sentence: "Use tape on the box.",
  },
  {
    id: "bite",
    short: { id: "bit", word: "bit", emoji: "🍪" },
    long: { id: "bite", word: "bite", emoji: "😬" },
    vowel: "i",
    near: ["bit", "kite", "pine"],
    sentence: "Take a bite of the bun.",
  },
  {
    id: "note",
    short: { id: "not", word: "not", emoji: "🚫" },
    long: { id: "note", word: "note", emoji: "📝" },
    vowel: "o",
    near: ["not", "hope", "rope"],
    sentence: "Write a note to a pal.",
  },
  {
    id: "tube",
    short: { id: "tub", word: "tub", emoji: "🛁" },
    long: { id: "tube", word: "tube", emoji: "🧪" },
    vowel: "u",
    near: ["tub", "cube", "cute"],
    sentence: "The tube is on the tub.",
  },
  {
    id: "cane",
    short: { id: "can", word: "can", emoji: "🥫" },
    long: { id: "cane", word: "cane", emoji: "🦯" },
    vowel: "a",
    near: ["can", "cape", "tape"],
    sentence: "The candy cane is sweet.",
  },
  {
    id: "pine",
    short: { id: "pin", word: "pin", emoji: "📌" },
    long: { id: "pine", word: "pine", emoji: "🌲" },
    vowel: "i",
    near: ["pin", "kite", "bite"],
    sentence: "The pine tree is tall.",
  },
  {
    id: "ride",
    short: { id: "rid", word: "rid", emoji: "🧹" },
    long: { id: "ride", word: "ride", emoji: "🚲" },
    vowel: "i",
    near: ["rid", "hide", "kite"],
    sentence: "We ride to the park.",
  },
  {
    id: "rode",
    short: { id: "rod", word: "rod", emoji: "🎣" },
    long: { id: "rode", word: "rode", emoji: "🐴" },
    vowel: "o",
    near: ["rod", "rope", "hope"],
    sentence: "We rode the pony.",
  },
];

/**
 * Grade 1 Dolch and heart words. Each line has close look-alike choices
 * and a short sentence a first grader can hear.
 */
export const heartWords: HeartWord[] = [
  { word: "could", near: ["would", "should", "cold"], sentence: "I could hop to the rug." },
  { word: "would", near: ["could", "should", "wood"], sentence: "I would like a snack." },
  { word: "should", near: ["could", "would", "shout"], sentence: "You should wash your hands." },
  { word: "every", near: ["very", "even", "ever"], sentence: "I play every day." },
  { word: "after", near: ["again", "asked", "alter"], sentence: "Wash up after play." },
  { word: "again", near: ["after", "against", "ago"], sentence: "Read the book again." },
  { word: "walk", near: ["talk", "wall", "wake"], sentence: "We walk to the park." },
  { word: "think", near: ["thank", "thin", "thing"], sentence: "I think this is fun." },
  { word: "thank", near: ["think", "than", "tank"], sentence: "Thank you for helping." },
  { word: "round", near: ["found", "sound", "around"], sentence: "The ball is round." },
  { word: "from", near: ["form", "frog", "for"], sentence: "A card from a friend." },
  { word: "were", near: ["where", "when", "went"], sentence: "We were happy." },
  { word: "their", near: ["there", "they", "them"], sentence: "Their dog is little." },
  { word: "because", near: ["become", "before", "began"], sentence: "I smiled because it was fun." },
  { word: "before", near: ["because", "began", "behind"], sentence: "Wash before lunch." },
  { word: "where", near: ["were", "when", "there"], sentence: "Where is the cat?" },
  { word: "when", near: ["then", "went", "where"], sentence: "When can we play?" },
  { word: "once", near: ["one", "only", "ounce"], sentence: "Once I found a shell." },
  { word: "know", near: ["now", "knew", "no"], sentence: "I know this song." },
  { word: "does", near: ["goes", "done", "dose"], sentence: "Does the dog sit?" },
];

/** Close blends a child might mix up with the target blend. */
export const blendNeighbors: Record<string, string[]> = {
  st: ["sp", "sk", "sl"],
  sp: ["st", "sk", "sn"],
  sl: ["st", "fl", "cl"],
  sw: ["st", "sn", "sm"],
  sk: ["st", "sp", "sn"],
  sn: ["sm", "sp", "st"],
  sm: ["sn", "sp", "sl"],
  bl: ["cl", "fl", "pl"],
  cl: ["bl", "fl", "pl"],
  fl: ["cl", "bl", "gl"],
  gl: ["cl", "fl", "bl"],
  pl: ["bl", "cl", "fl"],
  tr: ["dr", "cr", "fr"],
  dr: ["tr", "cr", "br"],
  cr: ["tr", "fr", "gr"],
  fr: ["tr", "cr", "gr"],
  gr: ["cr", "fr", "br"],
  br: ["cr", "dr", "gr"],
  pr: ["tr", "br", "cr"],
  nd: ["nt", "nk", "mp"],
  mp: ["nd", "nt", "nk"],
  nk: ["nd", "nt", "mp"],
  nt: ["nd", "nk", "mp"],
  ft: ["lt", "st", "nt"],
  lt: ["ft", "nt", "st"],
};

/**
 * Grade 1 vowel teams. Long-a ai/ay, long-e ee/ea, long-o oa/ow,
 * and long-i igh/ie. Each line has close phonics spellings.
 */
export const vowelTeamWords: VowelTeamWord[] = [
  { id: "rain", word: "rain", emoji: "🌧️", team: "ai", near: ["ran", "rane", "ray"] },
  { id: "train", word: "train", emoji: "🚂", team: "ai", near: ["tran", "tray", "trail"] },
  { id: "snail", word: "snail", emoji: "🐌", team: "ai", near: ["snal", "snack", "sail"] },
  { id: "tail", word: "tail", emoji: "🦊", team: "ai", near: ["tal", "tale", "tall"] },
  { id: "paint", word: "paint", emoji: "🎨", team: "ai", near: ["pant", "pint", "point"] },
  { id: "play", word: "play", emoji: "⚽", team: "ay", near: ["pla", "plan", "pay"] },
  { id: "tray", word: "tray", emoji: "🍽️", team: "ay", near: ["tra", "train", "try"] },
  { id: "hay", word: "hay", emoji: "🌾", team: "ay", near: ["ha", "hat", "hey"] },
  { id: "clay", word: "clay", emoji: "🏺", team: "ay", near: ["cla", "clap", "play"] },
  { id: "tree", word: "tree", emoji: "🌳", team: "ee", near: ["tre", "tray", "three"] },
  { id: "sleep", word: "sleep", emoji: "😴", team: "ee", near: ["slep", "slip", "sheep"] },
  { id: "feet", word: "feet", emoji: "🦶", team: "ee", near: ["fet", "feat", "fit"] },
  { id: "queen", word: "queen", emoji: "👑", team: "ee", near: ["quen", "quiet", "green"] },
  { id: "leaf", word: "leaf", emoji: "🍃", team: "ea", near: ["lef", "loaf", "leave"] },
  { id: "peach", word: "peach", emoji: "🍑", team: "ea", near: ["pech", "pitch", "beach"] },
  { id: "beach", word: "beach", emoji: "🏖️", team: "ea", near: ["bech", "batch", "peach"] },
  { id: "tea", word: "tea", emoji: "🍵", team: "ea", near: ["te", "tee", "ten"] },
  { id: "boat", word: "boat", emoji: "⛵", team: "oa", near: ["bot", "boot", "coat"] },
  { id: "coat", word: "coat", emoji: "🧥", team: "oa", near: ["cot", "cost", "boat"] },
  { id: "soap", word: "soap", emoji: "🧼", team: "oa", near: ["sop", "soup", "soak"] },
  { id: "road", word: "road", emoji: "🛣️", team: "oa", near: ["rod", "rode", "toad"] },
  { id: "snow", word: "snow", emoji: "❄️", team: "ow", near: ["sno", "snob", "slow"] },
  { id: "glow", word: "glow", emoji: "✨", team: "ow", near: ["glo", "glue", "grow"] },
  { id: "grow", word: "grow", emoji: "🌱", team: "ow", near: ["gro", "grew", "glow"] },
  { id: "slow", word: "slow", emoji: "🐢", team: "ow", near: ["slo", "slot", "snow"] },
  { id: "light", word: "light", emoji: "💡", team: "igh", near: ["lit", "late", "night"] },
  { id: "night", word: "night", emoji: "🌙", team: "igh", near: ["nit", "not", "light"] },
  { id: "high", word: "high", emoji: "⬆️", team: "igh", near: ["hig", "hug", "sigh"] },
  { id: "right", word: "right", emoji: "➡️", team: "igh", near: ["rit", "rat", "night"] },
  { id: "pie", word: "pie", emoji: "🥧", team: "ie", near: ["pi", "pit", "tie"] },
  { id: "tie", word: "tie", emoji: "👔", team: "ie", near: ["ti", "tip", "pie"] },
];

/** Close vowel teams a child might mix up with the target team. */
export const vowelTeamNeighbors: Record<VowelTeam, string[]> = {
  ai: ["ay", "ea", "oa"],
  ay: ["ai", "ee", "oa"],
  ee: ["ea", "ie", "ai"],
  ea: ["ee", "ai", "oa"],
  oa: ["ow", "ai", "ea"],
  ow: ["oa", "ou", "aw"],
  igh: ["ie", "ai", "ee"],
  ie: ["igh", "ee", "ea"],
};

/**
 * Grade 1 r-controlled vowels. Bossy-r ar, or, er, ir, and ur.
 * Each line has close phonics spellings.
 */
export const rControlledWords: RControlledWord[] = [
  { id: "star", word: "star", emoji: "⭐", pattern: "ar", near: ["stir", "store", "stare"] },
  { id: "shark", word: "shark", emoji: "🦈", pattern: "ar", near: ["shirk", "short", "share"] },
  { id: "park", word: "park", emoji: "🏞️", pattern: "ar", near: ["perk", "pork", "part"] },
  { id: "farm", word: "farm", emoji: "🚜", pattern: "ar", near: ["firm", "form", "fern"] },
  { id: "barn", word: "barn", emoji: "🏠", pattern: "ar", near: ["burn", "born", "bird"] },
  { id: "fork", word: "fork", emoji: "🍴", pattern: "or", near: ["farm", "fern", "fort"] },
  { id: "storm", word: "storm", emoji: "⛈️", pattern: "or", near: ["stem", "steam", "stork"] },
  { id: "horn", word: "horn", emoji: "📯", pattern: "or", near: ["hern", "hen", "horse"] },
  { id: "corn", word: "corn", emoji: "🌽", pattern: "or", near: ["carn", "core", "horn"] },
  { id: "fern", word: "fern", emoji: "🌿", pattern: "er", near: ["farm", "firn", "fur"] },
  { id: "herd", word: "herd", emoji: "🐄", pattern: "er", near: ["hard", "heard", "bird"] },
  { id: "perch", word: "perch", emoji: "🐦", pattern: "er", near: ["parch", "porch", "peach"] },
  { id: "bird", word: "bird", emoji: "🐤", pattern: "ir", near: ["barn", "burn", "born"] },
  { id: "shirt", word: "shirt", emoji: "👕", pattern: "ir", near: ["short", "sheet", "skirt"] },
  { id: "girl", word: "girl", emoji: "👧", pattern: "ir", near: ["garl", "grill", "curl"] },
  { id: "dirt", word: "dirt", emoji: "🟤", pattern: "ir", near: ["dart", "dort", "shirt"] },
  { id: "surf", word: "surf", emoji: "🏄", pattern: "ur", near: ["sarf", "self", "turf"] },
  { id: "curl", word: "curl", emoji: "💇", pattern: "ur", near: ["carl", "coral", "girl"] },
  { id: "turn", word: "turn", emoji: "🔄", pattern: "ur", near: ["tarn", "torn", "burn"] },
  { id: "burn", word: "burn", emoji: "🔥", pattern: "ur", near: ["barn", "born", "bird"] },
];

/** Close r-controlled vowels a child might mix up with the target pattern. */
export const rControlledNeighbors: Record<RControlled, string[]> = {
  ar: ["or", "er", "ir"],
  or: ["ar", "er", "ur"],
  er: ["ir", "ur", "ar"],
  ir: ["er", "ur", "ar"],
  ur: ["er", "ir", "or"],
};

export type Diphthong = "oi" | "oy" | "ou" | "ow" | "oo" | "aw" | "au";

export type DiphthongWord = {
  id: string;
  word: string;
  emoji: string;
  pair: Diphthong;
  /** Close phonics spellings used as tap-the-word distractors. */
  near: string[];
};

export type SyllableKind = "closed" | "open" | "silent-e" | "compound";

export type TwoSyllableWord = {
  id: string;
  word: string;
  emoji: string;
  kind: SyllableKind;
  sentence: string;
  /** Close two-syllable spellings used as tap-the-word distractors. */
  near: string[];
};

export type Affix = "-ed" | "-ing" | "-es" | "-er" | "un-" | "re-";

export type AffixWord = {
  id: string;
  word: string;
  emoji: string;
  affix: Affix;
  meaning: string;
  /** Close form and spelling distractors. */
  near: string[];
};

/**
 * Late Grade 1 diphthongs and vowel pairs: oi/oy, ou/ow, oo, aw/au.
 * Each line has close phonics spellings.
 */
export const diphthongWords: DiphthongWord[] = [
  { id: "coin", word: "coin", emoji: "🪙", pair: "oi", near: ["cone", "corn", "can"] },
  { id: "boil", word: "boil", emoji: "♨️", pair: "oi", near: ["ball", "bowl", "bill"] },
  { id: "soil", word: "soil", emoji: "🪴", pair: "oi", near: ["sail", "seal", "soul"] },
  { id: "point", word: "point", emoji: "👉", pair: "oi", near: ["paint", "pint", "pant"] },
  { id: "oil", word: "oil", emoji: "🛢️", pair: "oi", near: ["owl", "all", "ill"] },
  { id: "toy", word: "toy", emoji: "🧸", pair: "oy", near: ["toe", "tow", "tea"] },
  { id: "boy", word: "boy", emoji: "👦", pair: "oy", near: ["bay", "bow", "buy"] },
  { id: "joy", word: "joy", emoji: "😄", pair: "oy", near: ["jay", "jaw", "jog"] },
  { id: "cloud", word: "cloud", emoji: "☁️", pair: "ou", near: ["clown", "clod", "claw"] },
  { id: "house", word: "house", emoji: "🏠", pair: "ou", near: ["hose", "horse", "huss"] },
  { id: "mouse", word: "mouse", emoji: "🐭", pair: "ou", near: ["moose", "moss", "muse"] },
  { id: "shout", word: "shout", emoji: "📣", pair: "ou", near: ["shot", "short", "shut"] },
  { id: "cow", word: "cow", emoji: "🐮", pair: "ow", near: ["coat", "caw", "coe"] },
  { id: "owl", word: "owl", emoji: "🦉", pair: "ow", near: ["oil", "all", "awl"] },
  { id: "crown", word: "crown", emoji: "👑", pair: "ow", near: ["cron", "crane", "clown"] },
  { id: "brown", word: "brown", emoji: "🟤", pair: "ow", near: ["bran", "brawn", "blown"] },
  { id: "moon", word: "moon", emoji: "🌙", pair: "oo", near: ["moan", "mane", "man"] },
  { id: "spoon", word: "spoon", emoji: "🥄", pair: "oo", near: ["spon", "spawn", "spun"] },
  { id: "book", word: "book", emoji: "📖", pair: "oo", near: ["bake", "buck", "beak"] },
  { id: "look", word: "look", emoji: "👀", pair: "oo", near: ["lake", "luck", "leak"] },
  { id: "hawk", word: "hawk", emoji: "🦅", pair: "aw", near: ["hook", "hark", "hack"] },
  { id: "straw", word: "straw", emoji: "🥤", pair: "aw", near: ["strow", "stray", "stew"] },
  { id: "lawn", word: "lawn", emoji: "🌱", pair: "aw", near: ["loan", "lain", "loin"] },
  { id: "claw", word: "claw", emoji: "🦞", pair: "aw", near: ["clay", "clue", "clow"] },
  { id: "launch", word: "launch", emoji: "🚀", pair: "au", near: ["lanch", "lunch", "lounch"] },
  { id: "sauce", word: "sauce", emoji: "🥫", pair: "au", near: ["sause", "sace", "source"] },
  { id: "haul", word: "haul", emoji: "🚚", pair: "au", near: ["hall", "hail", "hole"] },
];

/** Close vowel pairs a child might mix up with the target pair. */
export const diphthongNeighbors: Record<Diphthong, string[]> = {
  oi: ["oy", "ou", "aw"],
  oy: ["oi", "ow", "ay"],
  ou: ["ow", "oo", "oi"],
  ow: ["ou", "oa", "aw"],
  oo: ["ou", "oa", "aw"],
  aw: ["au", "ow", "ou"],
  au: ["aw", "ou", "oa"],
};

/**
 * Late Grade 1 two-syllable words: closed, open, silent-e, and compound.
 * Each line has close spellings that change one syllable, vowel, or consonant.
 */
export const twoSyllableWords: TwoSyllableWord[] = [
  { id: "sunset", word: "sunset", emoji: "🌅", kind: "compound", sentence: "The sunset is pink.", near: ["sunsit", "sunsat", "sunsett"] },
  { id: "rabbit", word: "rabbit", emoji: "🐰", kind: "closed", sentence: "The rabbit can hop.", near: ["rabit", "rabbitt", "rabbot"] },
  { id: "napkin", word: "napkin", emoji: "🧻", kind: "closed", sentence: "The napkin is on the table.", near: ["napkit", "nakpin", "napking"] },
  { id: "basket", word: "basket", emoji: "🧺", kind: "closed", sentence: "The basket is full.", near: ["baskit", "bashet", "backset"] },
  { id: "magnet", word: "magnet", emoji: "🧲", kind: "closed", sentence: "The magnet can stick.", near: ["magnit", "magnot", "magent"] },
  { id: "picnic", word: "picnic", emoji: "🧺", kind: "closed", sentence: "We had a picnic.", near: ["picnik", "picknic", "picnac"] },
  { id: "cupcake", word: "cupcake", emoji: "🧁", kind: "compound", sentence: "The cupcake is sweet.", near: ["cupbake", "capcake", "cubcake"] },
  { id: "pancake", word: "pancake", emoji: "🥞", kind: "compound", sentence: "The pancake is warm.", near: ["pancack", "pancike", "panbake"] },
  { id: "robot", word: "robot", emoji: "🤖", kind: "open", sentence: "The robot can wave.", near: ["robit", "rabot", "robote"] },
  { id: "tiger", word: "tiger", emoji: "🐯", kind: "open", sentence: "The tiger is big.", near: ["tigar", "teger", "tyger"] },
  { id: "planet", word: "planet", emoji: "🪐", kind: "open", sentence: "Earth is a planet.", near: ["planit", "planat", "planete"] },
  { id: "muffin", word: "muffin", emoji: "🧁", kind: "closed", sentence: "The muffin is warm.", near: ["mufin", "muffen", "muffon"] },
  { id: "cactus", word: "cactus", emoji: "🌵", kind: "closed", sentence: "The cactus is green.", near: ["cactis", "cactos", "caktus"] },
  { id: "velvet", word: "velvet", emoji: "🎀", kind: "closed", sentence: "The velvet is soft.", near: ["velvit", "velvot", "velvat"] },
  { id: "kitten", word: "kitten", emoji: "🐱", kind: "closed", sentence: "The kitten is little.", near: ["kittin", "keten", "citten"] },
  { id: "lemon", word: "lemon", emoji: "🍋", kind: "closed", sentence: "The lemon is sour.", near: ["lemin", "lamon", "lemmon"] },
  { id: "rocket", word: "rocket", emoji: "🚀", kind: "closed", sentence: "The rocket is fast.", near: ["rockit", "roket", "racket"] },
  { id: "backpack", word: "backpack", emoji: "🎒", kind: "compound", sentence: "The backpack is red.", near: ["backpak", "bakpack", "packback"] },
  { id: "music", word: "music", emoji: "🎵", kind: "open", sentence: "The music is happy.", near: ["musac", "musec", "muzic"] },
  { id: "cabin", word: "cabin", emoji: "🏡", kind: "closed", sentence: "The cabin is cozy.", near: ["caben", "cabbin", "kabin"] },
  { id: "reptile", word: "reptile", emoji: "🦎", kind: "silent-e", sentence: "The reptile is quiet.", near: ["reptil", "riptile", "reptyle"] },
  { id: "invite", word: "invite", emoji: "💌", kind: "silent-e", sentence: "Please invite a pal.", near: ["invit", "invyte", "envite"] },
  { id: "escape", word: "escape", emoji: "🚪", kind: "silent-e", sentence: "The pup can escape.", near: ["escap", "eskip", "ascape"] },
];

/**
 * Late Grade 1 endings and prefixes: -ed, -ing, -es, -er, un-, and re-.
 * Each line has close form and spelling distractors, plus a short meaning.
 */
export const affixWords: AffixWord[] = [
  { id: "jumped", word: "jumped", emoji: "🦘", affix: "-ed", meaning: "This word means a jump that already happened.", near: ["jumpt", "jumping", "jumper"] },
  { id: "jumping", word: "jumping", emoji: "🤸", affix: "-ing", meaning: "This word means a jump that is happening now.", near: ["jumped", "jumper", "jumpin"] },
  { id: "played", word: "played", emoji: "⚽", affix: "-ed", meaning: "This word means did play.", near: ["playd", "playing", "player"] },
  { id: "wishes", word: "wishes", emoji: "⭐", affix: "-es", meaning: "This word means more than one wish.", near: ["wishs", "wished", "wishing"] },
  { id: "boxes", word: "boxes", emoji: "📦", affix: "-es", meaning: "This word means more than one box.", near: ["boxs", "boxed", "boxing"] },
  { id: "helper", word: "helper", emoji: "🤝", affix: "-er", meaning: "This word means someone who helps.", near: ["helped", "helping", "helpper"] },
  { id: "faster", word: "faster", emoji: "💨", affix: "-er", meaning: "This word means more fast.", near: ["fasted", "fasting", "fastter"] },
  { id: "unpack", word: "unpack", emoji: "📤", affix: "un-", meaning: "This word means to take things out of a bag.", near: ["repack", "unpick", "unback"] },
  { id: "unlock", word: "unlock", emoji: "🔓", affix: "un-", meaning: "This word means to open a lock.", near: ["relock", "unlok", "unluck"] },
  { id: "reread", word: "reread", emoji: "📖", affix: "re-", meaning: "This word means to read again.", near: ["unread", "rered", "reading"] },
  { id: "replay", word: "replay", emoji: "🔁", affix: "re-", meaning: "This word means to play again.", near: ["unplay", "repley", "playing"] },
  { id: "unhappy", word: "unhappy", emoji: "🙁", affix: "un-", meaning: "This word means not happy.", near: ["rehappy", "unhappi", "unhapy"] },
  { id: "packed", word: "packed", emoji: "🧳", affix: "-ed", meaning: "This word means did pack.", near: ["packt", "packing", "packer"] },
  { id: "fishes", word: "fishes", emoji: "🐟", affix: "-es", meaning: "This word means more than one fish.", near: ["fishs", "fished", "fishing"] },
  { id: "unzip", word: "unzip", emoji: "🤐", affix: "un-", meaning: "This word means to open a zipper.", near: ["rezip", "unzap", "unsip"] },
  { id: "rewrite", word: "rewrite", emoji: "✏️", affix: "re-", meaning: "This word means to write again.", near: ["unwrite", "rewite", "writing"] },
];

/** Close endings a child might mix up with the target ending. */
export const endingNeighbors: Record<"-ed" | "-ing" | "-es" | "-er", string[]> = {
  "-ed": ["-ing", "-es", "-er"],
  "-ing": ["-ed", "-es", "-er"],
  "-es": ["-ed", "-ing", "-er"],
  "-er": ["-ed", "-ing", "-es"],
};

/** Close prefixes a child might mix up with the target prefix. */
export const prefixNeighbors: Record<"un-" | "re-", string[]> = {
  "un-": ["re-", "dis-", "mis-"],
  "re-": ["un-", "dis-", "mis-"],
};
