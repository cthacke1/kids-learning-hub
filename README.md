# Playroom

A shareable shelf of learning games for families. One grown-up login, a picture and a name for each kid, and progress that follows that kid to any device where the grown-up is signed in.

There are no ads and no third-party analytics. Most games live on their own sites. Playroom launches them and, when a game opts in, stores that child's progress. A game opened on its own keeps using its own `localStorage`. See [INTEGRATION.md](INTEGRATION.md).

Proof Picker, Twin Texts, Story Sounds, Key Quest, and Ten Racer are part of this site. A kid opens them from the shelf, and progress is saved for the kid who is playing.

Games on the shelf today:

- [Case Cracker](https://case-cracker.netlify.app) — detective math, around age 9
- [Crunchleaf](https://crunchleaf.netlify.app) — number-munching grid math
- [Sparkle Keys](https://sparkle-keys.netlify.app) — piano practice (the microphone stays on Sparkle Keys' site)
- [State Scout](https://state-scout-l3c1.netlify.app) — states and capitals
- Proof Picker — find the line that proves an answer, around age 9. Plays in Playroom.
- Twin Texts — compare two short passages, around age 9. Plays in Playroom.
- Story Sounds — reading and phonics, around age 6. Listen, then tap. Starter levels cover letter sounds through sight words. Harder Grade 1 levels for blends, silent-e, heart words, vowel teams, r-controlled vowels, diphthongs, two-syllable words, and word endings are open from the start. Every 8 questions, a claw machine bonus can win a prize for that child's shelf, including American Silver Eagle coins. Plays in Playroom.
- Key Quest — typing practice for a reader around age 9. Plays in Playroom. A phone can tap the on-screen keys. A keyboard still works.
- Ten Racer — addition and subtraction within 20, around age 6. Correct answers earn coins for a garage. Plays in Playroom. Read aloud uses the device's own voice. There is no timer.

## Roadmap

Case Cracker, Sparkle Keys, and Crunchleaf are on the shelf and still play on their own sites. Connecting them to saved progress is later work, one game at a time, using [INTEGRATION.md](INTEGRATION.md). Do that in this order:

1. Case Cracker
2. Sparkle Keys
3. Crunchleaf

State Scout is already connected. Its site loads `kids-hub.js` and uses game id `state-scout`.

All of the planned games are built. Details are in [ROADMAP.md](ROADMAP.md).

## How a family uses it

1. A grown-up creates an account with email and password, or with Continue with Google when that is turned on.
2. They add a player: nickname, a built-in picture, optional age or grade, optional 4-digit PIN.
3. On the tablet, the child taps their picture, enters the PIN if there is one, and picks a game.
4. The grown-ups page shows each child's level, score, badges, and when they last played.

Kids do not get emails or passwords. The PIN is stored scrambled. It is a lock on a shared tablet, not a full account.

## Privacy

The short version is on the site's Privacy page. Playroom stores the grown-up's email (through Netlify Identity), and for each child a nickname, avatar id, optional age or grade, optional PIN hash, and game progress. A Google login is the same kind of account: the email. Playroom does not copy a Google name, photo, or anything about a kid. Families are stored apart: one account cannot read another's players. Production data is in its own blob store, separate from local development.

If two devices save the same game at the same moment, the last save wins. That matches one child playing one game.

## Project layout

| Path | What it is |
| --- | --- |
| `games.config.ts` | The shelf. Add a tile here. |
| `src/` | The static site. |
| `src/games/` | Proof Picker, Twin Texts, Story Sounds, Key Quest, and Ten Racer. |
| `public/kids-hub.js` | The one script an outside game includes. |
| `netlify/functions/` | The API and the Identity delete hook. |
| `shared/` | Token, PIN, and storage rules. Tests call these directly. |
| `INTEGRATION.md` | How an existing game connects, one at a time. |

## Requirements

- Node.js 20 or newer
- A free [Netlify](https://www.netlify.com/) account, when you deploy

There are no API keys in the repo. The only secret is one you create, below.

## Run it locally

```bash
npm install
cp .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Put that string in `.env` as `HUB_TOKEN_SECRET`. `.env` stays untracked.

```bash
npx netlify dev
```

Open http://localhost:8888. Use **Local preview** on the grown-up sign-in page and any email you like. That sign-in exists only while `netlify dev` is running (`CONTEXT=dev`). It is not available on the deployed site.

Netlify Identity does not complete signup or login under `netlify dev`. Email sign-in, Continue with Google, confirmation links, and password reset need the production site after Identity is turned on.

`npm run dev` starts Vite alone. Use `npx netlify dev` when you want the API and saved progress.

To try Proof Picker, Twin Texts, Story Sounds, Key Quest, or Ten Racer, use `npx netlify dev`, open http://localhost:8888, choose **Local preview**, add a player, and open the game from the shelf. Read aloud uses the browser's own voice. Nothing is recorded. Story Sounds does not use a microphone. Key Quest can be tapped on the screen or typed on a keyboard. Ten Racer has no timer.

## Tests

```bash
npm test
```

The tests cover token signing, expiry, and tampering, PIN lockout, the launch-code exchange, CORS limited to registered game origins, and two families that cannot read or delete each other's players or progress. They also check the reading games: original passages, proof lines versus nearby traps, Story Sounds rounds and word lists, spoken prompts, the claw machine bonus, and progress saved per kid. Key Quest tests cover accuracy, words per minute, stars, lesson unlocks, and tricky keys. Ten Racer tests cover question generators, coins, garage purchases, and saved progress. They do not need a Netlify account.

## Build

```bash
npm run build
```

The static site is written to `dist/`. Netlify also deploys `netlify/functions` from the repo. Uploading only the `dist/` folder, for example by drag-and-drop, leaves the API behind. Deploy from Git, or from the project root with a build:

```bash
npx netlify deploy --build
```

That publishes a draft URL. It does not update production unless you add `--prod`. This repository does not deploy itself.

`netlify.toml` sets the build command to `npm run build`, the publish directory to `dist`, and Node 22. It does not enable Deploy Previews or branch deploys. Keep those off in the Netlify site settings. Linking a site writes `.netlify/`, which is gitignored.

## Deploy on Netlify

1. Push this repo to the Git host you use with Netlify.
2. In Netlify, add a site from that repo. The settings in `netlify.toml` are the ones to keep: build command `npm run build`, publish directory `dist`.
3. Turn on Identity. Open `https://app.netlify.com/projects/YOUR_SITE_NAME/identity` and choose **Enable Identity**.
   - Registration: **Open**, so any family can create a grown-up account. Choose **Invite only** if you want to approve each grown-up yourself.
   - Email confirmation stays on unless you check autoconfirm. Confirmation mail comes from `no-reply@netlify.com` on the free plan. A custom sender is a paid add-on, not required.
   - External providers are optional. To offer Continue with Google, open that same Identity tab, go to Registration → External providers, and turn Google on. Registration stays Open. Google sign-ups are already confirmed by Google, so they skip the email confirmation step and land on Who's playing. The sign-in page asks Identity which providers are enabled and shows Continue with Google only when Google is on. A client id and secret, if you register your own Google app so the consent screen uses your name, go in that dashboard screen. Don't put them in this repo. Turning the provider on does not require a code change. The button reads the live setting.
4. Create the signing secret and give it to Functions. In the site's environment variables, add `HUB_TOKEN_SECRET`, mark it secret, and include the **Functions** scope. Or from the linked project:

   ```bash
   npx netlify env:set HUB_TOKEN_SECRET "the-same-kind-of-long-random-string" --secret
   ```

   Do not name it `VITE_…`. A `VITE_` variable is copied into the browser bundle. Redeploy after setting it. A deploy freezes the value it was built with.
5. Open the site, create a grown-up account, and confirm the email if confirmation is on. Then add a player.

Identity's settings have no API. If signup links 404 or `/.netlify/identity` does not answer, check the Identity tab at the URL above: registration, and whether confirmation or an external provider is half-configured. Then stop. Don't invent a second login.

Deleting a user in that Identity tab also deletes that family's saved players and progress.

## Add a game

Edit `games.config.ts`. A ready outside game needs a stable `id`, an `https` `url`, and an `origin` that is exactly that URL's origin. A game that runs inside Playroom uses `placement: "here"` and a `/play/…` path instead of a url. A not-yet-built game uses `status: "soon"` and shows as a tile that can't be opened.

Deploy the hub after the edit. Then connect the game with [INTEGRATION.md](INTEGRATION.md), following the order in the roadmap above. Until a game includes `kids-hub.js`, it still runs; Playroom just won't receive its progress.
