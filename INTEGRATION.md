# Connecting a game to Playroom

Proof Picker, Twin Texts, Story Sounds, Key Quest, and Ten Racer are part of this site. They are not separate sites, and they do not use the script below. A kid opens them from the shelf. Progress is saved for the kid who is playing, with the same level, score, badges, and state the grown-ups page already shows.

Every other game stays on its own site. A game keeps working when someone opens it directly: it uses whatever `localStorage` it already uses. When a child opens it from Playroom, the game can also load and save that child's progress on Playroom.

You add one script tag. You do not add a secret, a cookie, or a copy of the family's login.

## 1. Add the script first in `<head>`

Use a classic script. Do not add `async`, `defer`, or `type="module"`. Those can run too late, or hide `document.currentScript`, and the one-time code in the URL would expire or leak for longer than it needs to.

```html
<script src="https://YOUR-PLAYROOM-SITE.netlify.app/kids-hub.js"></script>
```

The script learns the hub address from its own `src`. Replace the host with your Playroom site. Put this tag before the game's own scripts.

If the game has a Content-Security-Policy, allow this origin in `script-src` and `connect-src`.

## 2. Keep the standalone path

`KidsHub.active()` is a promise. It is `false` when the page was not opened from Playroom. In that case `load()` and `save()` resolve to `null` and do not touch `localStorage`. Leave the game's current storage code in place.

```html
<script src="https://YOUR-PLAYROOM-SITE.netlify.app/kids-hub.js"></script>
<script>
  async function boot() {
    var onHub = await window.KidsHub.active();
    var progress;

    if (onHub) {
      var saved = await window.KidsHub.load();
      progress = (saved && saved.progress) || emptyProgress();
    } else {
      progress = JSON.parse(localStorage.getItem("my-game-progress") || "null") || emptyProgress();
    }

    function persist() {
      if (onHub) return window.KidsHub.save(toHub(progress));
      localStorage.setItem("my-game-progress", JSON.stringify(progress));
    }
  }

  function emptyProgress() {
    return { level: 1, score: 0, badges: [] };
  }

  function toHub(progress) {
    return {
      level: progress.level,
      score: progress.score,
      badges: progress.badges,
      state: progress.state || null,
    };
  }
</script>
```

Call `KidsHub.active()` when the game starts. The script also starts the exchange itself as soon as it loads, so a short intro is fine. Don't wait several minutes before the first call.

If `load()` or `save()` throws with `error.code === "expired"`, the play link ran out. Ask the child to open the game from Playroom again. Don't copy that failure into `localStorage`, or a different child on a shared device could pick up the wrong save.

## 3. What the launch looks like

Playroom sends the child to:

```text
https://your-game.example/?hub_code=ONE_TIME_CODE
```

`hub_code` is single-use and lasts **2 minutes**. The script removes it from the address bar immediately and trades it for a token kept in `sessionStorage` for this tab. The game should not read `hub_code` itself.

The token lasts **8 hours**. It can only read and write progress for the one child and the one game it was issued for.

## 4. What the game can save

`KidsHub.save(progress)` sends JSON. Unknown fields are rejected. Omitted fields are left as they were. Send `null` to clear a field.

| Field | Type | Notes |
| --- | --- | --- |
| `level` | number, string, or null | Number from 0 to 1,000,000, or a label up to 40 characters |
| `score` | number or null | From 0 to 1,000,000,000 |
| `badges` | array of strings | Up to 24 badges, each up to 40 characters. Replaces the previous list |
| `state` | object or null | Optional game save. Max about 24 KB of JSON. Not shown on the grown-ups page |

The response from `load()` and `save()` looks like:

```json
{
  "progress": {
    "level": 2,
    "score": 40,
    "badges": ["detective"],
    "lastPlayed": "2026-06-01T15:04:00.000Z",
    "updatedAt": "2026-06-01T15:04:00.000Z",
    "state": { "clue": 1 }
  }
}
```

`progress` is `null` when this child has not saved this game yet. `lastPlayed` is set by Playroom.

`KidsHub.session()` returns the child and the game, not the grown-up's email:

```json
{
  "kid": { "id": "…", "nickname": "Sam", "avatar": "fox" },
  "game": { "id": "case-cracker", "title": "Case Cracker" },
  "expiresAt": "2026-06-01T23:00:00.000Z"
}
```

`avatar` is an id from Playroom's built-in set (`fox`, `owl`, `bear`, `frog`, `cat`, `panda`, `lion`, `penguin`, `bunny`, `turtle`, `star`, `rocket`). The game can ignore it.

## 5. Register the game's origin

In `games.config.ts`, a playable game needs:

```ts
{
  id: "case-cracker",
  title: "Case Cracker",
  tagline: "Detective math",
  url: "https://case-cracker.netlify.app",
  origin: "https://case-cracker.netlify.app",
  audience: "Around age 9",
  hue: 262,
  emoji: "🔎",
  status: "ready",
}
```

`origin` must be exactly `new URL(url).origin`: scheme, host, and port, with no path and no trailing slash. The browser's `Origin` header has to match. `https://www.example.com` and `https://example.com` are different.

Playroom answers game requests only when that origin is in the list. Other sites get no CORS header, so their pages cannot read the response. The token is still required. A stolen token for one game cannot be used from another game's origin.

To try a local game against `netlify dev`, add its origin under `devOrigins`. Those origins are ignored unless the hub is running with Netlify's `CONTEXT=dev`.

```ts
devOrigins: ["http://localhost:5173"]
```

## 6. Requests the script makes

All of these are on the Playroom origin. The browser sends `Origin`. The script sends `credentials: "omit"`, so the grown-up's login cookie is not included.

| Request | Body | Result |
| --- | --- | --- |
| `POST /api/game/exchange` | `{ "code": "…" }` | `{ token, expiresAt, kid, game }` |
| `GET /api/game/session` | `Authorization: Bearer …` | `{ kid, game, expiresAt }` |
| `GET /api/game/progress` | same | `{ progress }` |
| `PUT /api/game/progress` | the progress object | `{ progress }` |

`OPTIONS` is answered for registered origins only.

## 7. What not to do

- Don't put the Playroom signing secret in the game. The game never verifies the token. Playroom does.
- Don't log `hub_code` or the bearer token.
- Don't send the grown-up's email, a photo, or anything other than level, score, badges, and game state.
- Don't require Playroom for the game to open. If `KidsHub` is missing, or `active()` is false, use `localStorage` as you do today.

## 8. Back to Playroom

When the game was opened from Playroom (`KidsHub.active()` is true), the script adds a **Back to Playroom** link after the page is ready. It sits in the top-left corner, clears the phone's safe area, and opens `https://playroom-kids.netlify.app/` in the same tab. It stays off when someone opens the game on its own.

Move it or turn it off on the script tag:

```html
<script src="https://playroom-kids.netlify.app/kids-hub.js" data-playroom-back="bottom-left"></script>
```

`data-playroom-back` is `top-left` (the default), `bottom-left`, or `hidden`.

Or call this from the game. A call with `top-left` or `bottom-left` shows the button again while the Playroom session is still active:

```js
KidsHub.backButton({ position: "bottom-left" });
KidsHub.backButton({ position: "hidden" });
KidsHub.backButton({ hidden: true });
```
