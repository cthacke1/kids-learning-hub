import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PropertySymbol, Window } from "happy-dom";
import { games, isHere } from "../games.config";
import { keyQuestPage } from "../src/games/key-quest";
import { proofPickerPage } from "../src/games/proof-picker";
import { storySoundsPage } from "../src/games/story-sounds";
import { tenRacerPage } from "../src/games/ten-racer";
import { twinTextsPage } from "../src/games/twin-texts";

const source = readFileSync(new URL("../public/kids-hub.js", import.meta.url), "utf8");

type Hub = {
  active: () => Promise<boolean>;
  load: () => Promise<unknown>;
  save: (progress: unknown) => Promise<unknown>;
  session: () => Promise<unknown>;
  backButton: (options?: { position?: string; hidden?: boolean }) => HTMLElement | null;
};

type FetchResult = { ok: boolean; status: number; json: () => Promise<unknown> };

function exchangeOk(): FetchResult {
  return { ok: true, status: 200, json: async () => ({ token: "tok-1" }) };
}

function boot(options: {
  search?: string;
  back?: string;
  ready?: "loading" | "interactive";
  fetch?: (url: string, init: { method?: string; body?: string }) => Promise<FetchResult>;
}) {
  let win!: Window;
  win = new Window({
    url: `https://game.example/play${options.search ?? ""}`,
    settings: {
      enableJavaScriptEvaluation: true,
      suppressInsecureJavaScriptEnvironmentWarning: true,
      fetch: {
        interceptor: {
          beforeSyncRequest({ request }) {
            if (!String(request.url).includes("/kids-hub.js")) return undefined;
            return {
              status: 200,
              statusText: "OK",
              ok: true,
              url: String(request.url),
              redirected: false,
              headers: new win.Headers([["content-type", "text/javascript"]]),
              body: Buffer.from(source),
            };
          },
        },
      },
    },
  });
  const calls: { url: string; method?: string; body?: string }[] = [];
  win.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method;
    const body = typeof init?.body === "string" ? init.body : undefined;
    calls.push({ url, method, body });
    const fetchImpl = options.fetch ?? (async () => {
      throw new Error(`unexpected fetch ${url}`);
    });
    return fetchImpl(url, { method, body });
  }) as typeof win.fetch;

  if (options.ready === "loading") {
    (win.document as unknown as Record<symbol, string>)[PropertySymbol.readyState] = "loading";
  }
  const script = win.document.createElement("script");
  script.src = "https://playroom-kids.netlify.app/kids-hub.js";
  if (options.back) script.setAttribute("data-playroom-back", options.back);
  win.document.head.appendChild(script);
  const hub = (win as unknown as { KidsHub: Hub }).KidsHub;
  return { win, hub, calls };
}

type BackLink = {
  getAttribute: (name: string) => string | null;
  tabIndex: number;
  textContent: string | null;
  focus: () => void;
};

type BackHost = {
  className: string;
  style: { zIndex: string; position: string; width: string; top: string; bottom: string; getPropertyPriority: (name: string) => string };
  shadowRoot: { activeElement: unknown; querySelector: (selector: string) => { textContent: string | null } | null } | null;
  getAttribute: (name: string) => string | null;
};

function backParts(win: Window): { host: BackHost; link: BackLink; css: string } | null {
  const host = win.document.getElementById("playroom-back");
  const link = host?.shadowRoot?.querySelector("a");
  if (!host || !link) return null;
  const css = host.shadowRoot?.querySelector("style")?.textContent ?? "";
  return {
    host: host as unknown as BackHost,
    link: link as unknown as BackLink,
    css,
  };
}

test("a Playroom launch injects one Back to Playroom link", async () => {
  const { win, hub } = boot({
    search: "?hub_code=abc123&keep=1#stage",
    fetch: async () => exchangeOk(),
  });
  try {
    assert.equal(await hub.active(), true);
    const parts = backParts(win);
    assert.ok(parts);
    assert.equal(win.document.querySelectorAll("#playroom-back").length, 1);
    assert.equal(parts.host.className, "playroom-back");
    assert.equal(parts.host.getAttribute("data-position"), "top-left");
    assert.equal(parts.host.style.zIndex, "2147483000");
    assert.equal(parts.host.style.getPropertyPriority("position"), "important");
    assert.equal(parts.link.getAttribute("href"), "https://playroom-kids.netlify.app/");
    assert.equal(parts.link.getAttribute("target"), null);
    assert.equal(parts.link.getAttribute("aria-label"), "Back to Playroom");
    assert.equal(parts.link.tabIndex, 0);
    assert.match(parts.link.textContent ?? "", /🏠/);
    assert.match(parts.link.textContent ?? "", /Back to Playroom/);
    assert.match(parts.css, /min-width:\s*44px/);
    assert.match(parts.css, /min-height:\s*44px/);
    assert.match(parts.css, /background:\s*#241c16/);
    assert.match(parts.css, /color:\s*#fffdf8/);
    assert.match(parts.css, /env\(safe-area-inset-left/);
    assert.match(parts.css, /env\(safe-area-inset-top/);
    assert.match(parts.css, /env\(safe-area-inset-bottom/);
    assert.match(parts.css, /data-position="bottom-left"/);
    assert.equal(parts.host.style.position, "fixed");
    assert.equal(parts.host.style.width, "max-content");
    parts.link.focus();
    assert.equal(parts.host.shadowRoot?.activeElement, parts.link);
    hub.backButton({ position: "top-left" });
    hub.backButton();
    assert.equal(win.document.querySelectorAll("#playroom-back").length, 1);
  } finally {
    await win.happyDOM.close();
  }
});

test("the back link waits for DOMContentLoaded and is not duplicated", async () => {
  const { win, hub } = boot({
    search: "?hub_code=abc123",
    ready: "loading",
    fetch: async () => exchangeOk(),
  });
  try {
    assert.equal(await hub.active(), true);
    assert.equal(win.document.getElementById("playroom-back"), null);
    win.document.dispatchEvent(new win.Event("DOMContentLoaded"));
    win.document.dispatchEvent(new win.Event("DOMContentLoaded"));
    await Promise.resolve();
    assert.equal(win.document.querySelectorAll("#playroom-back").length, 1);
    const again = win.document.createElement("script");
    again.src = "https://playroom-kids.netlify.app/kids-hub.js";
    win.document.head.appendChild(again);
    assert.equal(win.document.querySelectorAll("#playroom-back").length, 1);
    assert.equal((win as unknown as { KidsHub: Hub }).KidsHub, hub);
  } finally {
    await win.happyDOM.close();
  }
});

test("a standalone game does not show Back to Playroom", async () => {
  const { win, hub, calls } = boot({
    search: "",
    fetch: async () => {
      throw new Error("standalone should not call the hub");
    },
  });
  try {
    assert.equal(await hub.active(), false);
    assert.equal(await hub.load(), null);
    assert.equal(win.document.getElementById("playroom-back"), null);
    assert.equal(hub.backButton({ position: "bottom-left" }), null);
    assert.equal(win.document.getElementById("playroom-back"), null);
    assert.equal(calls.length, 0);
  } finally {
    await win.happyDOM.close();
  }
});

test("data-playroom-back hidden opts out, and backButton can move or hide the link", async () => {
  const hidden = boot({
    search: "?hub_code=abc123",
    back: "hidden",
    fetch: async () => exchangeOk(),
  });
  try {
    assert.equal(await hidden.hub.active(), true);
    assert.equal(hidden.win.document.getElementById("playroom-back"), null);
    const shown = hidden.hub.backButton({ position: "bottom-left" });
    assert.ok(shown);
    assert.equal(shown?.getAttribute("data-position"), "bottom-left");
    assert.match(backParts(hidden.win)?.css ?? "", /safe-area-inset-bottom/);
    assert.equal(hidden.hub.backButton({ hidden: true }), null);
    assert.equal(hidden.win.document.getElementById("playroom-back"), null);
  } finally {
    await hidden.win.happyDOM.close();
  }

  let release: (result: FetchResult) => void = () => undefined;
  const deferred = boot({
    search: "?hub_code=abc123",
    fetch: () => new Promise((resolve) => {
      release = resolve;
    }),
  });
  try {
    deferred.hub.backButton({ position: "hidden" });
    release(exchangeOk());
    assert.equal(await deferred.hub.active(), true);
    assert.equal(deferred.win.document.getElementById("playroom-back"), null);
    deferred.hub.backButton({ position: "top-left" });
    assert.equal(deferred.win.document.querySelectorAll("#playroom-back").length, 1);
    assert.equal(deferred.win.document.getElementById("playroom-back")?.getAttribute("data-position"), "top-left");
  } finally {
    await deferred.win.happyDOM.close();
  }
});

test("each in-Playroom game shows Back to Playroom and it leaves the game", async () => {
  const here = games.filter(isHere);
  assert.ok(here.length >= 4);
  const win = new Window({ url: "http://localhost/play" });
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    Node: globalThis.Node,
    HTMLElement: globalThis.HTMLElement,
    fetch: globalThis.fetch,
  };
  globalThis.window = win as unknown as Window & typeof globalThis.window;
  globalThis.document = win.document as unknown as Document;
  globalThis.Node = win.Node as unknown as typeof Node;
  globalThis.HTMLElement = win.HTMLElement as unknown as typeof HTMLElement;
  globalThis.fetch = (async () => new Response(JSON.stringify({ progress: null }), {
    status: 200,
    headers: { "content-type": "application/json" },
  })) as typeof fetch;

  const openers: Record<string, (onExit: () => void) => HTMLElement> = {
    "proof-picker": (onExit) => proofPickerPage({ nickname: "Player", onExit }),
    "twin-texts": (onExit) => twinTextsPage({ nickname: "Player", onExit }),
    "story-sounds": (onExit) => storySoundsPage({ onExit }),
    "key-quest": (onExit) => keyQuestPage({ nickname: "Player", onExit }),
    "ten-racer": (onExit) => tenRacerPage({ onExit }),
  };

  try {
    for (const game of here) {
      const open = openers[game.id];
      assert.ok(open, game.id);
      let left = false;
      const page = open(() => {
        left = true;
      });
      const link = page.querySelector("a.back-playroom");
      assert.ok(link, game.id);
      assert.equal(link?.getAttribute("aria-label"), "Back to Playroom");
      assert.equal(link?.getAttribute("href"), "/play");
      assert.match(link?.textContent ?? "", /Back to Playroom/);
      assert.match(link?.textContent ?? "", /🏠/);
      (link as HTMLAnchorElement).click();
      assert.equal(left, true, game.id);
    }
  } finally {
    await win.happyDOM.close();
    globalThis.window = previous.window;
    globalThis.document = previous.document;
    globalThis.Node = previous.Node;
    globalThis.HTMLElement = previous.HTMLElement;
    globalThis.fetch = previous.fetch;
  }
});
