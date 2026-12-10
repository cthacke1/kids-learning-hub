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
