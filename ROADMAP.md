# Roadmap

## Connect the games that already exist

Case Cracker, Sparkle Keys, and Crunchleaf are separate sites. They are not connected to Playroom progress yet. Connect them one at a time with [INTEGRATION.md](INTEGRATION.md), in this order:

1. Case Cracker
2. Sparkle Keys
3. Crunchleaf

## Reading practice, in Playroom

Proof Picker, Twin Texts, and Story Sounds are built. They run inside this site, use the kid who is playing, and save level, stars, badges, and a state object through Playroom. Passages and word lists live in `src/games/`.

- Proof Picker: answer a question, then tap the line that proves it. Nearby lines that do not prove the answer are the trap. For a reader around age 9.
- Twin Texts: sort ideas into Passage 1, Passage 2, Both, or Neither, then compare the passages and pick one supporting detail from each. For a reader around age 9.
- Story Sounds: listen, then tap. Letter sounds, beginning sounds, short-vowel blending, rhymes, sh/ch/th, and common sight words. For a child around age 6. Read aloud uses the device's own voice. The grown-ups page shows the current level and tricky sounds or words.

## State Scout

[State Scout](https://state-scout-l3c1.netlify.app) is on the shelf. Playroom launches that site. The game loads `kids-hub.js` and uses game id `state-scout`. Tap a state, answer the capital, or the other way around. Progress is a level, a score, and badges for regions the child has finished.

## Not built yet

These games are not built. Playroom only lists them, as grey "Coming soon" tiles. Each one will be its own site. When a game exists, add it to `games.config.ts` and connect it with [INTEGRATION.md](INTEGRATION.md).

## Key Quest

A typing game. Big keys, short words, no timer pressure to start. Progress is a level and a score the game reports back to Playroom.

## Already on the shelf

- [Case Cracker](https://case-cracker.netlify.app) — detective math, around age 9
- [Crunchleaf](https://crunchleaf.netlify.app) — number-munching grid math
- [Sparkle Keys](https://sparkle-keys.netlify.app) — piano practice, uses the microphone on its own site
- [State Scout](https://state-scout-l3c1.netlify.app) — states and capitals
