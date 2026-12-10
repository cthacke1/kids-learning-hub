# Roadmap

## Connect the games that already exist

Case Cracker, Sparkle Keys, and Crunchleaf are separate sites. They are not connected to Playroom progress yet. Connect them one at a time with [INTEGRATION.md](INTEGRATION.md), in this order:

1. Case Cracker
2. Sparkle Keys
3. Crunchleaf

## Reading practice, in Playroom

Proof Picker and Twin Texts are built. They run inside this site for a reader around age 9, use the kid who is playing, and save level, stars, badges, and review items through Playroom. Passages are original and live in `src/games/`.

- Proof Picker: answer a question, then tap the line that proves it. Nearby lines that do not prove the answer are the trap.
- Twin Texts: sort ideas into Passage 1, Passage 2, Both, or Neither, then compare the passages and pick one supporting detail from each.

## State Scout

[State Scout](https://state-scout-l3c1.netlify.app) is on the shelf. Playroom launches that site. The game loads `kids-hub.js` and uses game id `state-scout`. Tap a state, answer the capital, or the other way around. Progress is a level, a score, and badges for regions the child has finished.

## Not built yet

These games are not built. Playroom only lists them, as grey "Coming soon" tiles. Each one will be its own site. When a game exists, add it to `games.config.ts` and connect it with [INTEGRATION.md](INTEGRATION.md).

## Story Sounds

A reading and phonics game for younger kids, around age 6. Short sounds, letters, and tiny stories. It should work without an account of its own: the grown-up is already signed in on Playroom, and the child is the one who tapped their picture.

## Key Quest

A typing game. Big keys, short words, no timer pressure to start. Progress is a level and a score the game reports back to Playroom.

## Already on the shelf

- [Case Cracker](https://case-cracker.netlify.app) — detective math, around age 9
- [Crunchleaf](https://crunchleaf.netlify.app) — number-munching grid math
- [Sparkle Keys](https://sparkle-keys.netlify.app) — piano practice, uses the microphone on its own site
- [State Scout](https://state-scout-l3c1.netlify.app) — states and capitals
