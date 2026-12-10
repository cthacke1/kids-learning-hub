export type GameStatus = "ready" | "soon";

/** "remote" opens another site. "here" runs inside Playroom at `path`. */
export type GamePlacement = "remote" | "here";

export type Game = {
  /** Stable id. Games save progress under this id. Don't rename it later. */
  id: string;
  title: string;
  tagline: string;
  /** Absolute URL of a remote game. Empty for "here" games and while status is "soon". */
  url: string;
  /**
   * Browser origin allowed to call the progress API.
   * For a ready remote game this must be exactly `new URL(url).origin`.
   * Empty for games that run inside Playroom.
   */
  origin: string;
  /** Short line on the tile, such as an age or subject. */
  audience: string;
  /** Optional extra line, such as a microphone note. */
  note?: string;
  /** Tile color, 0–360. */
  hue: number;
  emoji: string;
  status: GameStatus;
  /**
   * Where the game runs. Omitted means "remote".
   * "here" games are part of this site and do not use a launch code.
   */
  placement?: GamePlacement;
  /** In-Playroom path, such as `/play/proof-picker`. Required when placement is "here". */
  path?: string;
  /**
   * Extra origins accepted only while the hub runs with CONTEXT=dev
   * (`netlify dev`). Use this to connect a game running on localhost.
   * Ignored on production, branch deploys, and Deploy Previews.
   */
  devOrigins?: string[];
};

export const games: Game[] = [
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
  },
  {
    id: "crunchleaf",
    title: "Crunchleaf",
    tagline: "Number-munching grid math",
    url: "https://crunchleaf.netlify.app",
    origin: "https://crunchleaf.netlify.app",
    audience: "Grid math",
    hue: 146,
    emoji: "🍃",
    status: "ready",
  },
  {
    id: "sparkle-keys",
    title: "Sparkle Keys",
    tagline: "Piano practice",
    url: "https://sparkle-keys.netlify.app",
    origin: "https://sparkle-keys.netlify.app",
    audience: "Music",
    note: "Uses the microphone",
    hue: 198,
    emoji: "🎹",
    status: "ready",
  },
  {
    id: "state-scout",
    title: "State Scout",
    tagline: "States and capitals",
    url: "https://state-scout-l3c1.netlify.app",
    origin: "https://state-scout-l3c1.netlify.app",
    audience: "Maps",
    hue: 210,
    emoji: "🗺️",
    status: "ready",
  },
  {
    id: "proof-picker",
    title: "Proof Picker",
    tagline: "Find the line that proves it",
    url: "",
    origin: "",
    audience: "Around age 9",
    note: "Plays in Playroom",
    hue: 274,
    emoji: "🎯",
    status: "ready",
    placement: "here",
    path: "/play/proof-picker",
  },
  {
    id: "twin-texts",
    title: "Twin Texts",
    tagline: "Compare two short texts",
    url: "",
    origin: "",
    audience: "Around age 9",
    note: "Plays in Playroom",
    hue: 168,
    emoji: "📚",
    status: "ready",
    placement: "here",
    path: "/play/twin-texts",
  },
  {
    id: "story-sounds",
    title: "Story Sounds",
    tagline: "Reading and phonics",
    url: "",
    origin: "",
    audience: "Around age 6",
    note: "Plays in Playroom",
    hue: 330,
    emoji: "📖",
    status: "ready",
    placement: "here",
    path: "/play/story-sounds",
  },
  {
    id: "key-quest",
    title: "Key Quest",
    tagline: "Typing practice",
    url: "",
    origin: "",
    audience: "Keyboard skills",
    note: "Needs a keyboard",
    hue: 28,
    emoji: "⌨️",
    status: "ready",
    placement: "here",
    path: "/play/key-quest",
  },
  {
    id: "ten-racer",
    title: "Ten Racer",
    tagline: "Race and add within 20",
    url: "",
    origin: "",
    audience: "Around age 6",
    note: "Plays in Playroom",
    hue: 16,
    emoji: "🏎️",
    status: "ready",
    placement: "here",
    path: "/play/ten-racer",
  },
];

function assertGames(list: Game[]) {
  const ids = new Set<string>();
  const paths = new Set<string>();
  for (const game of list) {
    if (!/^[a-z0-9-]{1,40}$/.test(game.id)) {
      throw new Error(`Game id "${game.id}" must be lowercase letters, numbers, and dashes.`);
    }
    if (ids.has(game.id)) throw new Error(`Duplicate game id "${game.id}".`);
    ids.add(game.id);
    if (game.placement === "here") {
      if (game.status !== "ready") throw new Error(`Game "${game.id}" in Playroom must be ready.`);
      if (!game.path || !/^\/play\/[a-z0-9-]{1,40}$/.test(game.path)) {
        throw new Error(`Game "${game.id}" needs a /play/ path.`);
      }
      if (paths.has(game.path)) throw new Error(`Duplicate game path "${game.path}".`);
      paths.add(game.path);
      if (game.url !== "" || game.origin !== "") {
        throw new Error(`Game "${game.id}" runs inside Playroom and does not use an outside url.`);
      }
      continue;
    }
    if (game.placement !== undefined && game.placement !== "remote") {
      throw new Error(`Game "${game.id}" has an unknown placement.`);
    }
    if (game.status === "soon") continue;
    let url: URL;
    try {
      url = new URL(game.url);
    } catch {
      throw new Error(`Game "${game.id}" has an invalid url.`);
    }
    if (url.protocol !== "https:") throw new Error(`Game "${game.id}" must use https.`);
    if (url.origin !== game.origin) {
      throw new Error(`Game "${game.id}" origin must be exactly ${url.origin}.`);
    }
  }
}

export function isHere(game: Game): boolean {
  return game.placement === "here" && game.status === "ready";
}

assertGames(games);

export function findGame(id: string): Game | undefined {
  return games.find((game) => game.id === id);
}

export function originAllowed(game: Game, origin: string, isDev: boolean): boolean {
  if (game.status !== "ready" || !origin) return false;
  if (origin === game.origin) return true;
  return isDev && (game.devOrigins ?? []).includes(origin);
}

export function gameForOrigin(origin: string, isDev: boolean): Game | undefined {
  return games.find((game) => originAllowed(game, origin, isDev));
}

export function withLaunchCode(gameUrl: string, code: string): string {
  const url = new URL(gameUrl);
  url.searchParams.set("hub_code", code);
  return url.toString();
}
