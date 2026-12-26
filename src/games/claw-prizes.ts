/**
 * Original claw-machine prizes. Critters, hockey gear, game tokens, and
 * treasure are drawn here. Team prizes are not based on any real team,
 * athlete, or franchise.
 */

export type PrizeKind = "critter" | "hockey" | "item" | "treasure";
export type PrizeRarity = "common" | "uncommon" | "rare" | "shiny";

export type PrizeDef = {
  id: string;
  name: string;
  kind: PrizeKind;
  rarity: PrizeRarity;
  blurb: string;
  /** How often this prize is loaded into the machine. */
  weight: number;
};

export const PRIZES: readonly PrizeDef[] = [
  { id: "zippit", name: "Zippit", kind: "critter", rarity: "common", weight: 8, blurb: "A round electric critter with a zigzag tail." },
  { id: "stick", name: "Hockey stick", kind: "hockey", rarity: "common", weight: 8, blurb: "A stick wrapped in red, black, and white tape." },
  { id: "star", name: "Gold star", kind: "item", rarity: "common", weight: 8, blurb: "A bright star for your shelf." },
  { id: "emberkit", name: "Emberkit", kind: "critter", rarity: "common", weight: 8, blurb: "A little fire lizard with a flame tuft." },
  { id: "puck", name: "Gold puck", kind: "hockey", rarity: "uncommon", weight: 4, blurb: "A heavy gold puck." },
  { id: "coins", name: "Coin bag", kind: "item", rarity: "common", weight: 8, blurb: "A sack of play coins." },
  { id: "gusty", name: "Gusty", kind: "hockey", rarity: "uncommon", weight: 4, blurb: "A soft storm plush with a swirly smile." },
  { id: "bubblo", name: "Bubblo", kind: "critter", rarity: "common", weight: 8, blurb: "A bubbly water pal." },
  { id: "fernbit", name: "Fernbit", kind: "critter", rarity: "common", weight: 8, blurb: "A sprout with tiny feet." },
  { id: "dusklet", name: "Dusklet", kind: "critter", rarity: "uncommon", weight: 4, blurb: "A night moth with moon spots." },
  { id: "craggle", name: "Craggle", kind: "critter", rarity: "common", weight: 8, blurb: "A pebble cub with a mossy cap." },
  { id: "mistwick", name: "Mistwick", kind: "critter", rarity: "uncommon", weight: 4, blurb: "A fog fox with a cloud tail." },
  { id: "pipkin", name: "Pipkin", kind: "critter", rarity: "common", weight: 8, blurb: "A seed-shaped little bird." },
  { id: "jersey", name: "Jersey", kind: "hockey", rarity: "common", weight: 8, blurb: "A red, black, and white jersey with a star." },
  { id: "mask", name: "Goalie mask", kind: "hockey", rarity: "uncommon", weight: 4, blurb: "A cage mask painted red, black, and white." },
  { id: "trophy", name: "Trophy cup", kind: "hockey", rarity: "rare", weight: 2, blurb: "A gold cup with red and black ribbons." },
  { id: "points", name: "Point token", kind: "item", rarity: "common", weight: 8, blurb: "A token worth ten bonus points." },
  { id: "megastar", name: "Mega star", kind: "item", rarity: "rare", weight: 2, blurb: "A stacked star that glows." },
  { id: "gem", name: "Gem coin", kind: "item", rarity: "uncommon", weight: 4, blurb: "A six-sided gem coin." },
  { id: "sundrop", name: "Sundrop", kind: "critter", rarity: "shiny", weight: 1, blurb: "A shiny sun critter. Very rare!" },
  { id: "prism", name: "Prism star", kind: "item", rarity: "shiny", weight: 1, blurb: "A shiny star that flashes every color." },
  { id: "glint", name: "Glint puck", kind: "hockey", rarity: "shiny", weight: 1, blurb: "A shiny puck with sparkles in the gold." },
  { id: "ruby", name: "Ruby", kind: "treasure", rarity: "uncommon", weight: 3, blurb: "A bright red gem with a sharp sparkle." },
  { id: "emerald", name: "Emerald", kind: "treasure", rarity: "uncommon", weight: 3, blurb: "A green gem cut like a little window." },
  { id: "sapphire", name: "Sapphire", kind: "treasure", rarity: "uncommon", weight: 3, blurb: "A deep blue gem that catches the light." },
  { id: "amethyst", name: "Amethyst", kind: "treasure", rarity: "uncommon", weight: 3, blurb: "A purple gem with a pointed crown." },
  { id: "diamond", name: "Diamond", kind: "treasure", rarity: "rare", weight: 2, blurb: "A clear gem that flashes white and blue." },
  { id: "gold-bar", name: "Gold bar", kind: "treasure", rarity: "uncommon", weight: 3, blurb: "A shiny gold bar from the treasure pile." },
  { id: "royal-crown", name: "Royal crown", kind: "treasure", rarity: "rare", weight: 2, blurb: "A gold crown with red and blue jewels." },
  { id: "crystal-star", name: "Crystal star", kind: "treasure", rarity: "rare", weight: 2, blurb: "A clear star that glows from the inside." },
  { id: "pirate-chest", name: "Pirate treasure chest", kind: "treasure", rarity: "rare", weight: 1, blurb: "A wooden chest with gold bands. Rare!" },
  { id: "golden-chest", name: "Golden treasure chest", kind: "treasure", rarity: "shiny", weight: 1, blurb: "A golden chest that shines. Very rare!" },
  { id: "silver-eagle", name: "American Silver Eagle coin", kind: "treasure", rarity: "shiny", weight: 1, blurb: "A shiny silver coin with an eagle. Very rare!" },
  { id: "proof-eagle", name: "Proof American Silver Eagle", kind: "treasure", rarity: "uncommon", weight: 3, blurb: "A mirror-shine silver eagle coin." },
  { id: "mint-tube-eagle", name: "Silver Eagle Mint Tube", kind: "treasure", rarity: "uncommon", weight: 3, blurb: "A green-capped mint roll of Silver Eagles." },
  { id: "morgan-dollar", name: "Morgan Silver Dollar", kind: "treasure", rarity: "uncommon", weight: 3, blurb: "A classic silver dollar with a lady on the front." },
  { id: "rainbow-eagle", name: "Rainbow Toned Silver Eagle", kind: "treasure", rarity: "rare", weight: 2, blurb: "A shimmering iridescent silver eagle coin." },
  { id: "gold-eagle", name: "American Gold Eagle coin", kind: "treasure", rarity: "rare", weight: 2, blurb: "A bright gold coin with an eagle." },
  { id: "reverse-proof-eagle", name: "Reverse Proof Silver Eagle", kind: "treasure", rarity: "shiny", weight: 1, blurb: "A frosted silver coin with a bright eagle. Very rare!" },
  { id: "gold-gilded-eagle", name: "Gold-Gilded Silver Eagle", kind: "treasure", rarity: "shiny", weight: 1, blurb: "A silver coin with a gold-highlighted eagle. Very rare!" },
  { id: "ms70-eagle", name: "Graded MS-70 Silver Eagle", kind: "treasure", rarity: "shiny", weight: 1, blurb: "A silver eagle in a clear slab with a 70 grade. Very rare!" },
];

const GLOW_IDS = new Set([
  "pirate-chest",
  "golden-chest",
  "silver-eagle",
  "rainbow-eagle",
  "reverse-proof-eagle",
  "gold-gilded-eagle",
  "ms70-eagle",
]);

const BY_ID = new Map(PRIZES.map((prize) => [prize.id, prize]));

export function isPrizeId(id: string): boolean {
  return BY_ID.has(id);
}

export function prizeById(id: string): PrizeDef | undefined {
  return BY_ID.get(id);
}

export function rarityLabel(rarity: PrizeRarity): string {
  if (rarity === "shiny") return "Shiny!";
  if (rarity === "rare") return "Rare";
  if (rarity === "uncommon") return "Uncommon";
  return "Common";
}

/** Rare treasure chests and special Silver Eagle coins glow so they stand out in the cabinet. */
export function prizeGlows(prize: PrizeDef): boolean {
  return prize.rarity === "shiny" || GLOW_IDS.has(prize.id);
}

export const SILVER_EAGLE_IDS = [
  "silver-eagle",
  "proof-eagle",
  "mint-tube-eagle",
  "rainbow-eagle",
  "reverse-proof-eagle",
  "gold-gilded-eagle",
  "ms70-eagle",
] as const;

export const RAREST_EAGLE_IDS = ["reverse-proof-eagle", "gold-gilded-eagle", "ms70-eagle"] as const;

const NS = "http://www.w3.org/2000/svg";

function svg(tag: string, attrs: Record<string, string>, kids: Node[] = []): SVGElement {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  for (const kid of kids) node.append(kid);
  return node;
}

function eyes(cy: string, left = "30", right = "50", r = "3.4"): SVGElement[] {
  return [
    svg("circle", { cx: left, cy, r, fill: "#241c16" }),
    svg("circle", { cx: right, cy, r, fill: "#241c16" }),
    svg("circle", { cx: String(Number(left) + 1.1), cy: String(Number(cy) - 1), r: "1.1", fill: "#fff" }),
    svg("circle", { cx: String(Number(right) + 1.1), cy: String(Number(cy) - 1), r: "1.1", fill: "#fff" }),
  ];
}

function smile(d: string): SVGElement {
  return svg("path", { d, fill: "none", stroke: "#241c16", "stroke-width": "2", "stroke-linecap": "round" });
}

function sparkles(): SVGElement[] {
  const star = (x: string, y: string) => svg("path", {
    d: `M${x} ${Number(y) - 4} L${Number(x) + 1.1} ${Number(y) - 1} L${Number(x) + 4} ${y} L${Number(x) + 1.1} ${Number(y) + 1} L${x} ${Number(y) + 4} L${Number(x) - 1.1} ${Number(y) + 1} L${Number(x) - 4} ${y} L${Number(x) - 1.1} ${Number(y) - 1} Z`,
    fill: "#fff6c2",
    stroke: "#e2b23a",
    "stroke-width": "0.6",
  });
  return [star("14", "16"), star("66", "18"), star("68", "62")];
}

function canvas(kids: Node[], glow: boolean): SVGSVGElement {
  const root = svg("svg", { viewBox: "0 0 80 80", class: glow ? "prize-art shiny" : "prize-art" }, glow ? [...kids, ...sparkles()] : kids);
  root.setAttribute("aria-hidden", "true");
  return root as SVGSVGElement;
}

function eagleMark(body: string, wing: string, beak = "#f2c14e"): Node[] {
  return [
    svg("path", { d: "M40 24 l4 8 h10 l-8 6 l3 10 l-9 -6 l-9 6 l3 -10 l-8 -6 h10 z", fill: body }),
    svg("path", { d: "M22 46 q8 -10 18 -4 q-8 2 -10 10 z", fill: wing }),
    svg("path", { d: "M58 46 q-8 -10 -18 -4 q8 2 10 10 z", fill: wing }),
    svg("circle", { cx: "40", cy: "30", r: "3.2", fill: body }),
    svg("path", { d: "M40 33 l3 2 h-6 z", fill: beak }),
  ];
}

function coinBase(fill: string, rim: string, shine: string, shineOpacity = "0.7"): Node[] {
  return [
    svg("circle", { cx: "40", cy: "40", r: "26", fill, stroke: "#241c16", "stroke-width": "2.4" }),
    svg("circle", { cx: "40", cy: "40", r: "21", fill: "none", stroke: rim, "stroke-width": "1.6" }),
    svg("ellipse", { cx: "32", cy: "30", rx: "7", ry: "4", fill: shine, opacity: shineOpacity }),
  ];
}

function gemCut(fill: string, light: string, dark: string): Node[] {
  return [
    svg("polygon", { points: "40,10 62,28 52,68 28,68 18,28", fill, stroke: "#241c16", "stroke-width": "2" }),
    svg("polygon", { points: "40,10 62,28 40,34 18,28", fill: light }),
    svg("polygon", { points: "28,68 40,34 52,68", fill: dark, opacity: "0.55" }),
    svg("path", { d: "M18 28 l22 6 l-12 34 M62 28 l-22 6 l12 34 M40 34 v34", fill: "none", stroke: "#241c16", "stroke-width": "1.3" }),
  ];
}

function drawPrize(id: string): Node[] {
  switch (id) {
    case "zippit":
      return [
        svg("ellipse", { cx: "40", cy: "48", rx: "22", ry: "20", fill: "#ffd84a" }),
        svg("ellipse", { cx: "22", cy: "28", rx: "8", ry: "10", fill: "#ffd84a", stroke: "#241c16", "stroke-width": "2" }),
        svg("ellipse", { cx: "58", cy: "28", rx: "8", ry: "10", fill: "#ffd84a", stroke: "#241c16", "stroke-width": "2" }),
        svg("path", { d: "M20 24 h6 M56 24 h6", stroke: "#1d4e89", "stroke-width": "2" }),
        svg("circle", { cx: "27", cy: "54", r: "4", fill: "#2eb8b0" }),
        svg("circle", { cx: "53", cy: "54", r: "4", fill: "#2eb8b0" }),
        ...eyes("44", "32", "48"),
        svg("path", { d: "M36 54 h8", stroke: "#241c16", "stroke-width": "2", "stroke-linecap": "round" }),
        svg("rect", { x: "37", y: "54", width: "3", height: "4", rx: "1", fill: "#fff" }),
        svg("rect", { x: "41", y: "54", width: "3", height: "4", rx: "1", fill: "#fff" }),
        svg("path", { d: "M58 58 l10 8 l-2 -10 l8 -2 l-10 2 z", fill: "#f2a202", stroke: "#241c16", "stroke-width": "1.5" }),
      ];
    case "emberkit":
      return [
        svg("ellipse", { cx: "40", cy: "50", rx: "24", ry: "16", fill: "#ff7a32" }),
        svg("ellipse", { cx: "40", cy: "54", rx: "14", ry: "8", fill: "#ffe3c4" }),
        svg("circle", { cx: "22", cy: "40", r: "10", fill: "#ff7a32" }),
        svg("path", { d: "M16 28 q6 -14 12 0 q-8 2 -12 0 z", fill: "#ffb703" }),
        svg("path", { d: "M18 30 q4 -8 8 0", fill: "#fff3c4" }),
        svg("circle", { cx: "30", cy: "44", r: "3", fill: "#6b3a8c" }),
        svg("circle", { cx: "48", cy: "46", r: "3", fill: "#6b3a8c" }),
        ...eyes("38", "18", "26", "2.2"),
        smile("M16 44 Q22 48 26 43"),
        svg("path", { d: "M60 48 q14 2 12 10 q-8 -2 -12 -10 z", fill: "#ff7a32" }),
        svg("ellipse", { cx: "24", cy: "62", rx: "5", ry: "3", fill: "#ff7a32" }),
        svg("ellipse", { cx: "36", cy: "64", rx: "5", ry: "3", fill: "#ff7a32" }),
        svg("ellipse", { cx: "50", cy: "64", rx: "5", ry: "3", fill: "#ff7a32" }),
      ];
    case "bubblo":
      return [
        svg("ellipse", { cx: "40", cy: "46", rx: "20", ry: "22", fill: "#4aa3ff" }),
        svg("ellipse", { cx: "32", cy: "36", rx: "6", ry: "8", fill: "#d7efff", opacity: "0.8" }),
        ...eyes("44"),
        smile("M32 54 Q40 60 48 54"),
        svg("circle", { cx: "18", cy: "28", r: "5", fill: "none", stroke: "#d7efff", "stroke-width": "2" }),
        svg("circle", { cx: "62", cy: "24", r: "4", fill: "none", stroke: "#d7efff", "stroke-width": "2" }),
        svg("path", { d: "M22 62 q6 8 4 0 M54 62 q6 8 4 0", fill: "#2b7de0" }),
      ];
    case "fernbit":
      return [
        svg("circle", { cx: "40", cy: "48", r: "18", fill: "#67b85c" }),
        svg("path", { d: "M40 30 q-14 -16 -4 -22 q8 8 4 22 z", fill: "#2f8f4e" }),
        svg("path", { d: "M40 30 q14 -16 4 -22 q-8 8 -4 22 z", fill: "#3eaf62" }),
        ...eyes("48"),
        smile("M33 56 Q40 62 47 56"),
        svg("ellipse", { cx: "28", cy: "66", rx: "5", ry: "3", fill: "#8a5a34" }),
        svg("ellipse", { cx: "52", cy: "66", rx: "5", ry: "3", fill: "#8a5a34" }),
      ];
    case "dusklet":
      return [
        svg("ellipse", { cx: "24", cy: "44", rx: "16", ry: "12", fill: "#6c4ab6", transform: "rotate(-20 24 44)" }),
        svg("ellipse", { cx: "56", cy: "44", rx: "16", ry: "12", fill: "#6c4ab6", transform: "rotate(20 56 44)" }),
        svg("ellipse", { cx: "40", cy: "46", rx: "10", ry: "14", fill: "#b9a2e8" }),
        svg("circle", { cx: "24", cy: "42", r: "4", fill: "#f4e7a1" }),
        svg("circle", { cx: "56", cy: "42", r: "4", fill: "#f4e7a1" }),
        ...eyes("44", "36", "44", "2.4"),
        svg("path", { d: "M36 22 q4 -10 0 -2 M44 22 q-4 -10 0 -2", stroke: "#241c16", fill: "none", "stroke-width": "1.6" }),
      ];
    case "craggle":
      return [
        svg("ellipse", { cx: "40", cy: "48", rx: "22", ry: "18", fill: "#8d8f99" }),
        svg("path", { d: "M26 36 q14 -16 28 0 q-8 -6 -28 0 z", fill: "#3eaf62" }),
        ...eyes("48"),
        smile("M32 56 Q40 62 48 56"),
        svg("ellipse", { cx: "24", cy: "64", rx: "6", ry: "4", fill: "#6e707a" }),
        svg("ellipse", { cx: "56", cy: "64", rx: "6", ry: "4", fill: "#6e707a" }),
      ];
    case "mistwick":
      return [
        svg("ellipse", { cx: "36", cy: "48", rx: "16", ry: "14", fill: "#d5e4f2" }),
        svg("path", { d: "M24 36 l6 -12 l6 12 M36 34 l5 -10 l6 10", fill: "#d5e4f2", stroke: "#241c16", "stroke-width": "1.4" }),
        svg("path", { d: "M48 50 q16 0 18 10 q-10 2 -18 -4 z", fill: "#eef6fb" }),
        ...eyes("46", "30", "42", "2.6"),
        smile("M30 54 Q36 58 42 54"),
        svg("ellipse", { cx: "58", cy: "58", rx: "8", ry: "6", fill: "#fff", opacity: "0.85" }),
      ];
    case "pipkin":
      return [
        svg("ellipse", { cx: "40", cy: "46", rx: "16", ry: "20", fill: "#f3e2b8" }),
        svg("path", { d: "M52 46 l14 4 l-14 6 z", fill: "#f2a202" }),
        svg("path", { d: "M30 22 q10 -12 14 4", fill: "#e25b32" }),
        ...eyes("42", "34", "46", "2.8"),
        svg("ellipse", { cx: "32", cy: "66", rx: "5", ry: "3", fill: "#f2a202" }),
        svg("ellipse", { cx: "48", cy: "66", rx: "5", ry: "3", fill: "#f2a202" }),
      ];
    case "sundrop":
      return [
        svg("circle", { cx: "40", cy: "42", r: "16", fill: "#ffd23a" }),
        svg("path", { d: "M40 8 v10 M40 66 v8 M14 42 h10 M56 42 h12 M22 20 l7 7 M51 51 l7 7 M58 20 l-7 7 M29 51 l-7 7", stroke: "#f2a202", "stroke-width": "3", "stroke-linecap": "round" }),
        ...eyes("40", "34", "46", "2.6"),
        smile("M34 48 Q40 54 46 48"),
      ];
    case "stick":
      return [
        svg("rect", { x: "46", y: "8", width: "8", height: "48", rx: "3", fill: "#1a1a1a", transform: "rotate(18 50 32)" }),
        svg("path", { d: "M18 58 q8 -16 28 -8 q6 4 4 10 q-16 6 -32 -2 z", fill: "#d0122d" }),
        svg("path", { d: "M22 56 h16", stroke: "#fff", "stroke-width": "3" }),
        svg("path", { d: "M24 60 h10", stroke: "#1a1a1a", "stroke-width": "2" }),
      ];
    case "puck":
      return [
        svg("ellipse", { cx: "40", cy: "36", rx: "22", ry: "10", fill: "#f2c14e" }),
        svg("path", { d: "M18 36 v12 q0 12 22 12 q22 0 22 -12 v-12 q-22 12 -44 0 z", fill: "#d9a441" }),
        svg("ellipse", { cx: "40", cy: "36", rx: "22", ry: "10", fill: "none", stroke: "#241c16", "stroke-width": "2" }),
        svg("ellipse", { cx: "34", cy: "34", rx: "6", ry: "3", fill: "#fff6d0", opacity: "0.8" }),
      ];
    case "gusty":
      return [
        svg("ellipse", { cx: "40", cy: "46", rx: "22", ry: "16", fill: "#f7f7f7" }),
        svg("circle", { cx: "24", cy: "44", r: "10", fill: "#f7f7f7" }),
        svg("circle", { cx: "40", cy: "36", r: "12", fill: "#f7f7f7" }),
        svg("circle", { cx: "56", cy: "44", r: "10", fill: "#f7f7f7" }),
        svg("path", { d: "M18 54 q22 10 44 0", fill: "none", stroke: "#d0122d", "stroke-width": "6", "stroke-linecap": "round" }),
        ...eyes("44"),
        smile("M34 52 Q40 58 46 52"),
        svg("path", { d: "M58 28 q8 4 0 10 q6 -2 4 -8 z", fill: "#1a1a1a" }),
      ];
    case "jersey":
      return [
        svg("path", { d: "M24 28 l8 -8 h16 l8 8 l8 6 v36 h-48 v-36 z", fill: "#d0122d" }),
        svg("path", { d: "M24 28 l-8 8 l6 6 l10 -8 z M56 28 l8 8 l-6 6 l-10 -8 z", fill: "#1a1a1a" }),
        svg("path", { d: "M28 46 h24 M28 54 h24 M28 62 h24", stroke: "#fff", "stroke-width": "4" }),
        svg("path", { d: "M40 22 l4 8 l-8 0 z", fill: "#fff", stroke: "#241c16", "stroke-width": "1" }),
      ];
    case "mask":
      return [
        svg("path", { d: "M40 12 q22 0 24 22 q2 24 -24 34 q-26 -10 -24 -34 q2 -22 24 -22 z", fill: "#f4f4f4", stroke: "#241c16", "stroke-width": "2" }),
        svg("path", { d: "M18 30 h44 M20 40 h40 M24 50 h32", stroke: "#1a1a1a", "stroke-width": "2" }),
        svg("path", { d: "M40 12 v18", stroke: "#d0122d", "stroke-width": "6" }),
        svg("path", { d: "M22 24 q18 6 36 0", fill: "none", stroke: "#1a1a1a", "stroke-width": "4" }),
      ];
    case "trophy":
      return [
        svg("path", { d: "M28 18 h24 v16 q0 12 -12 16 q-12 -4 -12 -16 z", fill: "#f2c14e", stroke: "#241c16", "stroke-width": "2" }),
        svg("path", { d: "M28 24 q-12 2 -10 12 q10 0 10 -8 z M52 24 q12 2 10 12 q-10 0 -10 -8 z", fill: "#f2c14e", stroke: "#241c16", "stroke-width": "2" }),
        svg("rect", { x: "36", y: "50", width: "8", height: "10", fill: "#d9a441" }),
        svg("rect", { x: "26", y: "60", width: "28", height: "8", rx: "2", fill: "#1a1a1a" }),
        svg("path", { d: "M26 68 h28", stroke: "#d0122d", "stroke-width": "3" }),
      ];
    case "glint":
      return [
        ...drawPrize("puck"),
        svg("path", { d: "M40 28 l2 5 l5 1 l-4 3 l1 5 l-4 -3 l-4 3 l1 -5 l-4 -3 l5 -1 z", fill: "#fff6c2", stroke: "#e2b23a", "stroke-width": "0.6" }),
      ];
    case "star":
      return [
        svg("path", { d: "M40 10 l7 16 l18 2 l-13 12 l4 18 l-16 -9 l-16 9 l4 -18 l-13 -12 l18 -2 z", fill: "#f2c14e", stroke: "#241c16", "stroke-width": "2" }),
      ];
    case "megastar":
      return [
        svg("path", { d: "M40 8 l8 16 l18 2 l-14 12 l4 18 l-16 -10 l-16 10 l4 -18 l-14 -12 l18 -2 z", fill: "#f2c14e", stroke: "#241c16", "stroke-width": "2" }),
        svg("path", { d: "M40 22 l4 8 l9 1 l-7 6 l2 9 l-8 -5 l-8 5 l2 -9 l-7 -6 l9 -1 z", fill: "#fff6c2" }),
      ];
    case "prism":
      return [
        svg("path", { d: "M40 10 l7 16 l18 2 l-13 12 l4 18 l-16 -9 l-16 9 l4 -18 l-13 -12 l18 -2 z", fill: "#ff8bd2", stroke: "#241c16", "stroke-width": "2" }),
        svg("path", { d: "M40 18 l5 10 h10 l-8 7 l3 10 l-10 -6 l-10 6 l3 -10 l-8 -7 h10 z", fill: "#7ad0ff" }),
        svg("path", { d: "M40 28 l3 6 l6 1 l-5 4 l2 6 l-6 -4 l-6 4 l2 -6 l-5 -4 l6 -1 z", fill: "#ffe56a" }),
      ];
    case "coins":
      return [
        svg("path", { d: "M30 34 h20 l4 26 q-14 10 -28 0 z", fill: "#e7b15a", stroke: "#241c16", "stroke-width": "2" }),
        svg("path", { d: "M32 34 q8 -12 16 0", fill: "none", stroke: "#241c16", "stroke-width": "2" }),
        svg("ellipse", { cx: "40", cy: "34", rx: "10", ry: "5", fill: "#f6d98a", stroke: "#241c16", "stroke-width": "2" }),
        svg("circle", { cx: "28", cy: "46", r: "8", fill: "#f2c14e", stroke: "#241c16", "stroke-width": "2" }),
        svg("circle", { cx: "48", cy: "50", r: "8", fill: "#f2c14e", stroke: "#241c16", "stroke-width": "2" }),
        svg("circle", { cx: "36", cy: "62", r: "8", fill: "#f2c14e", stroke: "#241c16", "stroke-width": "2" }),
        svg("text", { x: "28", y: "49", "text-anchor": "middle", "font-size": "9", "font-weight": "800", fill: "#8a5a12" }, [document.createTextNode("$")]),
        svg("text", { x: "48", y: "53", "text-anchor": "middle", "font-size": "9", "font-weight": "800", fill: "#8a5a12" }, [document.createTextNode("$")]),
      ];
    case "points":
      return [
        svg("circle", { cx: "40", cy: "40", r: "24", fill: "#215f86", stroke: "#241c16", "stroke-width": "3" }),
        svg("circle", { cx: "40", cy: "40", r: "18", fill: "none", stroke: "#fff", "stroke-width": "2" }),
        svg("text", { x: "40", y: "46", "text-anchor": "middle", "font-size": "16", "font-family": "Nunito, sans-serif", "font-weight": "800", fill: "#fff" }, [document.createTextNode("+10")]),
      ];
    case "gem":
      return [
        svg("polygon", { points: "40,8 64,28 52,70 28,70 16,28", fill: "#3ec6c2", stroke: "#241c16", "stroke-width": "2" }),
        svg("polygon", { points: "40,8 64,28 40,36 16,28", fill: "#8ff0ea" }),
        svg("path", { d: "M16 28 l24 8 l-12 34 M64 28 l-24 8 l12 34 M40 36 v34", fill: "none", stroke: "#241c16", "stroke-width": "1.4" }),
      ];
    case "ruby":
      return gemCut("#d0122d", "#ff8a9a", "#8a1020");
    case "emerald":
      return gemCut("#1f9d57", "#8eefb4", "#146b3a");
    case "sapphire":
      return gemCut("#215f86", "#7ec4ef", "#163e5c");
    case "amethyst":
      return gemCut("#7a4ad6", "#d2b6ff", "#4d2a96");
    case "diamond":
      return gemCut("#d7f3ff", "#ffffff", "#8ec8e6");
    case "gold-bar":
      return [
        svg("path", { d: "M16 46 l10 -18 h28 l10 18 v16 h-48 z", fill: "#f2c14e", stroke: "#241c16", "stroke-width": "2" }),
        svg("path", { d: "M26 28 h28 l6 12 h-40 z", fill: "#ffe08a" }),
        svg("path", { d: "M22 50 h36", stroke: "#c4922a", "stroke-width": "2" }),
        svg("text", { x: "40", y: "58", "text-anchor": "middle", "font-size": "9", "font-weight": "800", fill: "#8a5a12" }, [document.createTextNode("GOLD")]),
      ];
    case "royal-crown":
      return [
        svg("path", { d: "M16 50 l6 -26 l12 14 l6 -20 l6 20 l12 -14 l6 26 z", fill: "#f2c14e", stroke: "#241c16", "stroke-width": "2" }),
        svg("rect", { x: "16", y: "50", width: "48", height: "10", rx: "2", fill: "#d9a441", stroke: "#241c16", "stroke-width": "2" }),
        svg("circle", { cx: "28", cy: "54", r: "3", fill: "#d0122d" }),
        svg("circle", { cx: "40", cy: "54", r: "3", fill: "#215f86" }),
        svg("circle", { cx: "52", cy: "54", r: "3", fill: "#d0122d" }),
        svg("circle", { cx: "22", cy: "24", r: "3", fill: "#fff6c2", stroke: "#241c16", "stroke-width": "1" }),
        svg("circle", { cx: "40", cy: "16", r: "3.2", fill: "#fff6c2", stroke: "#241c16", "stroke-width": "1" }),
        svg("circle", { cx: "58", cy: "24", r: "3", fill: "#fff6c2", stroke: "#241c16", "stroke-width": "1" }),
      ];
    case "crystal-star":
      return [
        svg("path", { d: "M40 8 l8 18 l20 2 l-15 13 l5 19 l-18 -10 l-18 10 l5 -19 l-15 -13 l20 -2 z", fill: "#b9f0ff", stroke: "#241c16", "stroke-width": "2" }),
        svg("path", { d: "M40 20 l4 10 h10 l-8 7 l3 10 l-9 -6 l-9 6 l3 -10 l-8 -7 h10 z", fill: "#ffffff" }),
      ];
    case "pirate-chest":
      return [
        svg("path", { d: "M16 36 h48 v28 h-48 z", fill: "#8a5a34", stroke: "#241c16", "stroke-width": "2" }),
        svg("path", { d: "M16 36 q24 -20 48 0", fill: "#a56b3c", stroke: "#241c16", "stroke-width": "2" }),
        svg("rect", { x: "16", y: "44", width: "48", height: "6", fill: "#f2c14e", stroke: "#241c16", "stroke-width": "1.4" }),
        svg("rect", { x: "36", y: "40", width: "8", height: "14", rx: "1", fill: "#d9a441", stroke: "#241c16", "stroke-width": "1.4" }),
        svg("circle", { cx: "40", cy: "47", r: "1.8", fill: "#241c16" }),
        svg("path", { d: "M22 58 h10 M48 58 h10", stroke: "#f2c14e", "stroke-width": "2" }),
      ];
    case "golden-chest":
      return [
        svg("path", { d: "M16 36 h48 v28 h-48 z", fill: "#f2c14e", stroke: "#241c16", "stroke-width": "2" }),
        svg("path", { d: "M16 36 q24 -20 48 0", fill: "#ffe08a", stroke: "#241c16", "stroke-width": "2" }),
        svg("rect", { x: "16", y: "44", width: "48", height: "6", fill: "#fff6c2", stroke: "#241c16", "stroke-width": "1.4" }),
        svg("rect", { x: "36", y: "40", width: "8", height: "14", rx: "1", fill: "#d9a441", stroke: "#241c16", "stroke-width": "1.4" }),
        svg("circle", { cx: "40", cy: "47", r: "1.8", fill: "#241c16" }),
        svg("path", { d: "M24 30 l3 6 M56 30 l-3 6", stroke: "#fff6c2", "stroke-width": "2" }),
      ];
    case "silver-eagle":
      return [
        ...coinBase("#d9dee6", "#8e97a6", "#fff"),
        ...eagleMark("#6d7684", "#8e97a6"),
      ];
    case "proof-eagle":
      return [
        ...coinBase("#f7fbff", "#4d5968", "#ffffff", "1"),
        svg("ellipse", { cx: "50", cy: "52", rx: "12", ry: "6", fill: "#ffffff", opacity: "0.7" }),
        svg("path", { d: "M22 26 q12 -10 22 -2", fill: "none", stroke: "#ffffff", "stroke-width": "3", "stroke-linecap": "round" }),
        svg("path", { d: "M26 54 q8 6 16 2", fill: "none", stroke: "#d7e6f5", "stroke-width": "2", "stroke-linecap": "round" }),
        ...eagleMark("#2c3440", "#4a5563"),
      ];
    case "reverse-proof-eagle":
      return [
        ...coinBase("#7f8896", "#4f5866", "#aeb6c2", "0.25"),
        svg("circle", { cx: "40", cy: "40", r: "19", fill: "#6f7886" }),
        svg("circle", { cx: "40", cy: "40", r: "19", fill: "none", stroke: "#5c6572", "stroke-width": "1.2" }),
        ...eagleMark("#ffffff", "#f4f7fb", "#ffe08a"),
      ];
    case "gold-gilded-eagle":
      return [
        ...coinBase("#e4e9f0", "#c9a227", "#fff"),
        svg("circle", { cx: "40", cy: "40", r: "21", fill: "none", stroke: "#f2c14e", "stroke-width": "2" }),
        ...eagleMark("#f2c14e", "#ffe08a", "#fff6c2"),
        svg("path", { d: "M40 24 l4 8 h10 l-8 6 l3 10 l-9 -6 l-9 6 l3 -10 l-8 -6 h10 z", fill: "none", stroke: "#a56b00", "stroke-width": "0.8" }),
      ];
    case "ms70-eagle":
      return [
        svg("rect", { x: "14", y: "8", width: "52", height: "64", rx: "6", fill: "#d7f3ff", stroke: "#241c16", "stroke-width": "2" }),
        svg("rect", { x: "18", y: "12", width: "44", height: "56", rx: "4", fill: "#eef9ff", stroke: "#8ec8e6", "stroke-width": "1.2" }),
        svg("circle", { cx: "40", cy: "38", r: "18", fill: "#d9dee6", stroke: "#241c16", "stroke-width": "1.8" }),
        svg("circle", { cx: "40", cy: "38", r: "14", fill: "none", stroke: "#8e97a6", "stroke-width": "1.2" }),
        svg("path", { d: "M40 26 l3 6 h7 l-6 4 l2 7 l-6 -4 l-6 4 l2 -7 l-6 -4 h7 z", fill: "#6d7684" }),
        svg("rect", { x: "24", y: "58", width: "32", height: "10", rx: "2", fill: "#1d4e89", stroke: "#241c16", "stroke-width": "1.2" }),
        svg("text", { x: "40", y: "66", "text-anchor": "middle", "font-size": "8", "font-weight": "800", fill: "#fff6c2" }, [document.createTextNode("70")]),
      ];
    case "mint-tube-eagle":
      return [
        svg("rect", { x: "26", y: "18", width: "28", height: "48", rx: "8", fill: "#d9dee6", stroke: "#241c16", "stroke-width": "2" }),
        svg("ellipse", { cx: "40", cy: "18", rx: "14", ry: "6", fill: "#2f8f4e", stroke: "#241c16", "stroke-width": "2" }),
        svg("ellipse", { cx: "40", cy: "66", rx: "14", ry: "6", fill: "#c5ccd6", stroke: "#241c16", "stroke-width": "2" }),
        svg("path", { d: "M28 30 h24 M28 40 h24 M28 50 h24", stroke: "#8e97a6", "stroke-width": "1.4" }),
        svg("circle", { cx: "40", cy: "40", r: "8", fill: "#eef3f8", stroke: "#241c16", "stroke-width": "1.4" }),
        svg("path", { d: "M40 35 l2 4 h5 l-4 3 l1 5 l-4 -3 l-4 3 l1 -5 l-4 -3 h5 z", fill: "#6d7684" }),
      ];
    case "rainbow-eagle":
      return [
        svg("defs", {}, [
          svg("linearGradient", { id: "rainbow-tone", x1: "0", y1: "0", x2: "1", y2: "1" }, [
            svg("stop", { offset: "0%", "stop-color": "#ff8bd2" }),
            svg("stop", { offset: "28%", "stop-color": "#ffe56a" }),
            svg("stop", { offset: "52%", "stop-color": "#7ad0ff" }),
            svg("stop", { offset: "76%", "stop-color": "#8eefb4" }),
            svg("stop", { offset: "100%", "stop-color": "#d2b6ff" }),
          ]),
        ]),
        svg("circle", { cx: "40", cy: "40", r: "26", fill: "url(#rainbow-tone)", stroke: "#241c16", "stroke-width": "2.4" }),
        svg("circle", { cx: "40", cy: "40", r: "21", fill: "none", stroke: "#fff6c2", "stroke-width": "1.6" }),
        svg("ellipse", { cx: "32", cy: "30", rx: "7", ry: "4", fill: "#fff", opacity: "0.75" }),
        ...eagleMark("#4d5a78", "#6b7aa0"),
      ];
    case "gold-eagle":
      return [
        ...coinBase("#f2c14e", "#c4922a", "#fff6c2", "0.85"),
        ...eagleMark("#8a5a12", "#a56b00", "#fff6c2"),
      ];
    case "morgan-dollar":
      return [
        ...coinBase("#d5dbe3", "#7d8794", "#fff", "0.65"),
        svg("ellipse", { cx: "36", cy: "38", rx: "10", ry: "12", fill: "#8e97a6" }),
        svg("path", { d: "M28 34 q6 -14 16 -4 q2 4 -1 8 q-8 2 -12 -1 z", fill: "#5c6572" }),
        svg("circle", { cx: "40", cy: "36", r: "2.2", fill: "#d5dbe3" }),
        svg("path", { d: "M30 50 q10 8 22 1", fill: "none", stroke: "#5c6572", "stroke-width": "2.2", "stroke-linecap": "round" }),
        svg("path", { d: "M22 26 l4 1 M56 24 l-3 3 M58 50 l-4 2 M24 54 l4 -1", stroke: "#6d7684", "stroke-width": "1.5", "stroke-linecap": "round" }),
      ];
    default:
      return drawPrize("star");
  }
}

export function prizeArt(id: string): SVGSVGElement {
  const prize = prizeById(id);
  return canvas(drawPrize(id), prize ? prizeGlows(prize) : false);
}
