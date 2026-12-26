# Roadmap

## Connect the games that already exist

Case Cracker, Sparkle Keys, and Crunchleaf are separate sites. They are not connected to Playroom progress yet. Connect them one at a time with [INTEGRATION.md](INTEGRATION.md), in this order:

1. Case Cracker
2. Sparkle Keys
3. Crunchleaf

## In Playroom

Proof Picker, Twin Texts, Story Sounds, Key Quest, and Ten Racer are built. They run inside this site, use the kid who is playing, and save level, stars, badges, and a state object through Playroom. Passages and word lists live in `src/games/`.

- Proof Picker: answer a question, then tap the line that proves it. Nearby lines that do not prove the answer are the trap. For a reader around age 9.
- Twin Texts: sort ideas into Passage 1, Passage 2, Both, or Neither, then compare the passages and pick one supporting detail from each. For a reader around age 9.
- Story Sounds: listen, then tap. Letter sounds, beginning sounds, short-vowel blending, rhymes, sh/ch/th, and common sight words. Harder Grade 1 levels cover s- and l-blends, r-blends and ending blends, silent-e words, heart words, vowel teams, r-controlled vowels, diphthongs and vowel pairs, two-syllable words, and word endings and prefixes, and those levels are open from the start. For a child around age 6. After each set of 8 questions, a claw machine gives 20 seconds to steer and drop. Prizes are original critters, hockey gear, game tokens, and treasure, saved on that child's shelf. Rare chests and a collectible set of American Silver Eagle coins show up in the cabinet, with the rarest editions appearing less often. Read aloud uses the device's own voice. The grown-ups page shows the current level, tricky sounds or words, and prizes won.
- Key Quest: touch-typing lessons for a reader around age 9. Lessons unlock in order, a round passes at 90% accuracy, and there is no countdown. A phone taps the on-screen keys, and a keyboard still works. Words and sentences live in `src/games/key-quest-words.ts`.
- Ten Racer: a racing game for adding and subtracting within 20, for a child around age 6. Each track is one fact-fluency idea. A race is 8 questions with no timer. Correct answers earn coins to spend on a car in the garage. Seven or more first-try answers on two races earns that track's trophy and opens the next track. Read aloud uses the device's own voice. The horn is generated on the device.

## State Scout

[State Scout](https://state-scout-l3c1.netlify.app) is on the shelf. Playroom launches that site. The game loads `kids-hub.js` and uses game id `state-scout`. Tap a state, answer the capital, or the other way around. Progress is a level, a score, and badges for regions the child has finished.

## Not built yet

Nothing right now. Every planned game is built. When a new game is planned, list it here, then add it to `games.config.ts` and connect it with [INTEGRATION.md](INTEGRATION.md).


## Already on the shelf

- [Case Cracker](https://case-cracker.netlify.app) — detective math, around age 9
- [Crunchleaf](https://crunchleaf.netlify.app) — number-munching grid math
- [Sparkle Keys](https://sparkle-keys.netlify.app) — piano practice, uses the microphone on its own site
- [State Scout](https://state-scout-l3c1.netlify.app) — states and capitals
