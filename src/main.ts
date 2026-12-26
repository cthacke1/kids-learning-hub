import "@fontsource/fraunces/latin-700.css";
import "@fontsource/fraunces/latin-ext-700.css";
import "@fontsource/nunito/latin-400.css";
import "@fontsource/nunito/latin-700.css";
import "@fontsource/nunito/latin-800.css";
import "@fontsource/nunito/latin-ext-400.css";
import "@fontsource/nunito/latin-ext-700.css";
import "@fontsource/nunito/latin-ext-800.css";
import "./styles.css";

import {
  acceptInvite,
  AuthError,
  getSettings,
  getUser,
  handleAuthCallback,
  login,
  logout,
  oauthLogin,
  requestPasswordRecovery,
  signup,
  updateUser,
  type AuthProvider,
  type CallbackResult,
  type Settings,
} from "@netlify/identity";
import { games, isHere, type Game } from "../games.config";
import { grownupFacts, parseKeyState } from "./games/key-quest-logic";
import { lessons as keyQuestLessons } from "./games/key-quest-words";
import { keyQuestPage } from "./games/key-quest";
import { proofPickerPage } from "./games/proof-picker";
import { grownupFacts as tenRacerFacts, parseRacerState } from "./games/ten-racer-logic";
import { tenRacerPage } from "./games/ten-racer";
import { prepareSpeech, stopSpeaking } from "./games/speech";
import { storyPrizeText, storyTrickyText } from "./games/story-logic";
import { storySoundsPage } from "./games/story-sounds";
import { twinTextsPage } from "./games/twin-texts";
import { enabledExternalProviders } from "../shared/providers";
import { AVATARS } from "../shared/avatars";
import { avatarMarkup } from "../shared/avatar-art";
import type { ParentGameProgress, ParentReport, PublicKid, SessionBody } from "../shared/types";

const root = document.querySelector("#app");
if (!root) throw new Error("Missing #app");

type SignMode = "signin" | "signup" | "forgot" | "invite" | "recovery";

type State = {
  session: SessionBody;
  dev: boolean;
  settings: Settings | null;
  callback: CallbackResult | null;
  bootError: string;
};

const state: State = {
  session: { parent: null, kid: null },
  dev: false,
  settings: null,
  callback: null,
  bootError: "",
};

let signMode: SignMode = "signin";
let notice = "";

class ApiError extends Error {
  status: number;
  code?: string;
  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

type Attrs = Record<string, string | boolean | undefined | ((event: Event) => void)>;

function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  children: Array<Node | string | null | undefined | false> = [],
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;
    if (key === "class") node.className = String(value);
    else if (key === "click" || key === "submit" || key === "input") node.addEventListener(key, value as EventListener);
    else if (key === "disabled") (node as HTMLButtonElement).disabled = true;
    else if (key === "checked") (node as HTMLInputElement).checked = true;
    else if (value === true) node.setAttribute(key, "");
    else node.setAttribute(key, String(value));
  }
  for (const child of children) {
    if (child == null || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(child));
  }
  return node;
}

function avatar(id: string): HTMLElement {
  const span = h("span", { class: "avatar", "aria-hidden": "true" });
  span.innerHTML = avatarMarkup(id);
  return span;
}

function alertBox(text: string): HTMLElement {
  return h("p", { class: "note error", role: "alert" }, [text]);
}

function friendly(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof AuthError) {
    if (error.status === 404 || error.message === "Not Found") {
      return "Email sign-in isn't available in this preview. Use it on the live site after Identity is turned on.";
    }
    if (error.message && error.message.length < 180) return error.message;
  }
  return fallback;
}

async function api<T>(path: string, opts?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(path, {
    method: opts?.method ?? "GET",
    credentials: "same-origin",
    headers: { "content-type": "application/json", "x-playroom": "1" },
    body: opts?.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string; code?: string };
  if (!res.ok) throw new ApiError(res.status, data.error || "Something went wrong.", data.code);
  return data as T;
}

function formatWhen(iso: string): string {
  const then = Date.parse(iso);
  if (Number.isNaN(then)) return "Not yet";
  const delta = Date.now() - then;
  if (delta < 60_000) return "just now";
  if (delta < 3_600_000) return `${Math.floor(delta / 60_000)} min ago`;
  if (delta < 86_400_000) return `${Math.floor(delta / 3_600_000)} hr ago`;
  return new Date(then).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function logo(): HTMLElement {
  const span = h("span", { class: "logo", "aria-hidden": "true" });
  span.innerHTML =
    '<svg viewBox="0 0 64 64" width="36" height="36"><rect x="8" y="12" width="48" height="40" rx="8" fill="#fffdf8" stroke="#241c16" stroke-width="3"/><path d="M8 24h48" stroke="#241c16" stroke-width="3"/><circle cx="24" cy="38" r="3" fill="#e25b32"/><circle cx="40" cy="38" r="3" fill="#215f86"/></svg>';
  return span;
}

function go(path: string, replace = false): void {
  const current = location.pathname.replace(/\/+$/, "") || "/";
  if (current !== path) {
    if (replace) history.replaceState(null, "", path);
    else history.pushState(null, "", path);
  }
  render();
}

function pathNow(): string {
  return location.pathname.replace(/\/+$/, "") || "/";
}

function guardedPath(): string {
  const path = pathNow();
  const parent = state.session.parent;
  const kid = state.session.kid;
  const finishing = signMode === "invite" || signMode === "recovery";
  const playing = path === "/play" || path.startsWith("/play/");
  if (!parent && (path === "/who" || playing || path.startsWith("/parents"))) return "/signin";
  if (parent && playing && !kid) return "/who";
  if (parent && path === "/signin" && !finishing) return kid ? "/play" : "/who";
  return path;
}

async function refresh(): Promise<void> {
  const [devResult, sessionResult] = await Promise.allSettled([
    api<{ dev: boolean }>("/api/dev/status"),
    api<SessionBody>("/api/session"),
  ]);
  state.dev = devResult.status === "fulfilled" ? devResult.value.dev : false;
  state.session = sessionResult.status === "fulfilled" ? sessionResult.value : { parent: null, kid: null };
  state.bootError =
    sessionResult.status === "rejected" &&
    sessionResult.reason instanceof ApiError &&
    sessionResult.reason.status >= 500
      ? "Playroom couldn't reach its saved data. Try again in a moment."
      : "";
  if (state.dev) {
    state.settings = null;
    return;
  }
  try {
    state.settings = await getSettings();
  } catch {
    state.settings = null;
  }
}

function navLinks(): HTMLElement[] {
  const links: HTMLElement[] = [];
  const link = (path: string, label: string) =>
    h("a", { href: path, click: (event) => { event.preventDefault(); go(path); } }, [label]);
  if (state.session.parent) {
    if (state.session.kid) links.push(link("/play", "Games"));
    links.push(link("/who", "Who's playing?"));
    links.push(link("/parents", "Grown-ups"));
  } else {
    links.push(link("/signin", "Grown-up sign in"));
  }
  return links;
}

function frame(page: HTMLElement): HTMLElement {
  return h("div", {}, [
    h("a", { class: "skip", href: "#main" }, ["Skip to content"]),
    h("header", { class: "top" }, [
      h("div", { class: "wrap top-row" }, [
        h("a", { class: "brand", href: "/", click: (event) => { event.preventDefault(); go("/"); } }, [logo(), "Playroom"]),
        h("nav", { class: "nav", "aria-label": "Sections" }, navLinks()),
      ]),
    ]),
    h("main", { id: "main", class: "wrap stack" }, [state.bootError ? alertBox(state.bootError) : null, page]),
    h("footer", { class: "foot" }, [
      h("div", { class: "wrap" }, [
        h("a", { href: "/privacy", click: (event) => { event.preventDefault(); go("/privacy"); } }, ["Privacy"]),
        " · No ads. No trackers.",
      ]),
    ]),
  ]);
}

function tile(game: Game, onClick?: () => void): HTMLButtonElement {
  const button = h("button", {
    type: "button",
    class: game.status === "soon" ? "tile soon" : "tile",
    disabled: game.status === "soon",
    click: game.status === "ready" && onClick ? () => onClick() : undefined,
  });
  const banner = h("span", { class: "tile-banner" }, [game.emoji]);
  banner.style.setProperty("--hue", String(game.hue));
  button.append(
    banner,
    h("span", { class: "tile-body" }, [
      h("span", { class: "tile-title" }, [game.title]),
      h("span", { class: "tile-tag" }, [game.tagline]),
      h("span", { class: "tile-meta" }, [game.audience]),
      game.note ? h("span", { class: "tile-note" }, [game.note]) : null,
      game.status === "soon" ? h("span", { class: "soon-label" }, ["Coming soon"]) : null,
    ]),
  );
  return button;
}

function tileGrid(onReady: (game: Game) => void): HTMLElement {
  const grid = h("div", { class: "tiles" });
  for (const game of games) {
    grid.append(tile(game, game.status === "ready" ? () => onReady(game) : undefined));
  }
  return grid;
}

function enterFlow(): void {
  if (!state.session.parent) go("/signin");
  else if (!state.session.kid) go("/who");
  else go("/play");
}

function welcomePage(): HTMLElement {
  const kid = state.session.kid;
  const label = !state.session.parent ? "Grown-up sign in" : kid ? `Continue as ${kid.nickname}` : "Who's playing?";
  return h("section", { class: "stack" }, [
    h("div", { class: "hero" }, [
      h("h1", {}, ["A shelf of games for your family"]),
      h("p", { class: "lede" }, [
        "One grown-up login. Each kid gets a picture and a name. Progress stays with that kid, on any device where the grown-up is signed in.",
      ]),
      h("div", { class: "row" }, [
        h("button", { class: "primary", type: "button", click: enterFlow }, [label]),
        h("a", { href: "/privacy", click: (event) => { event.preventDefault(); go("/privacy"); } }, ["Privacy, in plain words"]),
      ]),
    ]),
    tileGrid(() => enterFlow()),
  ]);
}

function signinPage(): HTMLElement {
  const page = h("section", { class: "stack" }, [
    h("h1", {}, ["Grown-ups"]),
    h("p", { class: "lede" }, ["Kids don't need an email. You sign in, then they pick their picture."]),
  ]);
  if (notice) page.append(h("p", { class: "note", role: "status" }, [notice]));
  if (state.dev) {
    page.append(
      h("p", { class: "note" }, [
        "Email sign-in is for the live site, after Netlify Identity is turned on. It does not run in this local preview.",
      ]),
      devForm(),
    );
    return page;
  }
  if (state.settings) page.append(identityForm());
  else {
    page.append(
      h("p", { class: "note" }, [
        "Email sign-in isn't turned on for this site yet. A grown-up turns on Netlify Identity, then this form appears.",
      ]),
    );
  }
  return page;
}

const providerLabels: Partial<Record<AuthProvider, string>> = {
  google: "Google",
  github: "GitHub",
  gitlab: "GitLab",
  bitbucket: "Bitbucket",
  facebook: "Facebook",
};

function identityForm(): HTMLElement {
  const settings = state.settings;
  if (!settings) return h("div");
  if (signMode === "invite") return passwordFinish("Choose a password to finish the invite", "Create account", invite);
  if (signMode === "recovery") return passwordFinish("Choose a new password", "Save password", recover);
  if (signMode === "forgot") return forgotForm();

  const creating = signMode === "signup";
  const form = h("form", {
    class: "card stack",
    submit: (event) => {
      event.preventDefault();
      const data = new FormData(form);
      void (creating ? createAccount(data) : signIn(data));
    },
  });
  const providers = enabledExternalProviders(settings.providers);
  form.append(h("h2", {}, [creating ? "Create a grown-up account" : "Sign in"]));
  if (providers.length) form.append(providerButtons(providers), h("p", { class: "quiet" }, ["or use email"]));
  form.append(
    field("Email", "email", "email", "email", true),
    field("Password", "password", "password", creating ? "new-password" : "current-password", true, "8"),
    h("button", { class: "primary", type: "submit" }, [creating ? "Create account" : "Sign in"]),
  );
  const switches = h("div", { class: "row" });
  if (!settings.disableSignup) {
    switches.append(
      h("button", {
        type: "button",
        class: "text",
        click: () => { signMode = creating ? "signin" : "signup"; notice = ""; render(); },
      }, [creating ? "I already have an account" : "Create an account"]),
    );
  }
  switches.append(
    h("button", { type: "button", class: "text", click: () => { signMode = "forgot"; notice = ""; render(); } }, [
      "Forgot password",
    ]),
  );
  form.append(switches);
  return form;
}

function providerButtons(providers: string[]): HTMLElement {
  const block = h("div", { class: "stack" });
  for (const name of providers) {
    const provider = name as AuthProvider;
    block.append(
      h("button", { type: "button", class: "provider", click: () => startExternalSignIn(provider) }, [
        `Continue with ${providerLabels[provider] ?? name}`,
      ]),
    );
  }
  block.append(
    h("p", { class: "quiet" }, [
      "That button uses your email for this grown-up login. Playroom keeps the email and does not keep a name, a photo, or anything about a kid.",
    ]),
  );
  return block;
}

function startExternalSignIn(name: AuthProvider): void {
  try {
    oauthLogin(name);
  } catch (error) {
    if (error instanceof AuthError && error.message.startsWith("Redirecting")) return;
    notice = friendly(error, "Couldn't open that sign-in.");
    render();
  }
}

function field(
  label: string,
  name: string,
  type: string,
  autocomplete: string,
  required: boolean,
  minlength?: string,
): HTMLElement {
  return h("label", { class: "field" }, [
    label,
    h("input", { name, type, autocomplete, required, minlength, maxlength: type === "password" ? "200" : "120" }),
  ]);
}

function passwordFinish(title: string, button: string, action: (password: string) => Promise<void>): HTMLElement {
  const form = h("form", {
    class: "card stack",
    submit: (event) => {
      event.preventDefault();
      const password = String(new FormData(form).get("password") || "");
      if (password.length < 8) {
        notice = "Use at least 8 characters.";
        render();
        return;
      }
      void action(password);
    },
  });
  form.append(
    h("h2", {}, [title]),
    field("Password", "password", "password", "new-password", true, "8"),
    h("button", { class: "primary", type: "submit" }, [button]),
  );
  return form;
}

function forgotForm(): HTMLElement {
  const form = h("form", {
    class: "card stack",
    submit: (event) => {
      event.preventDefault();
      void sendReset(String(new FormData(form).get("email") || ""));
    },
  });
  form.append(
    h("h2", {}, ["Reset password"]),
    field("Email", "email", "email", "email", true),
    h("button", { class: "primary", type: "submit" }, ["Email me a link"]),
    h("button", { type: "button", class: "text", click: () => { signMode = "signin"; render(); } }, ["Back"]),
  );
  return form;
}

function devForm(): HTMLElement {
  const form = h("form", {
    class: "card stack",
    submit: (event) => {
      event.preventDefault();
      void localSignIn(String(new FormData(form).get("email") || ""));
    },
  });
  form.append(
    h("h2", {}, ["Local preview"]),
    h("p", {}, ["Use any email. It only signs you in on this computer, and only while netlify dev is running."]),
    field("Email", "email", "email", "email", true),
    h("button", { class: "primary", type: "submit" }, ["Continue locally"]),
  );
  return form;
}

async function signIn(data: FormData): Promise<void> {
  try {
    await login(String(data.get("email") || ""), String(data.get("password") || ""));
    notice = "";
    await refresh();
    go("/who");
  } catch (error) {
    notice = friendly(error, "That email or password didn't work.");
    render();
  }
}

async function createAccount(data: FormData): Promise<void> {
  const password = String(data.get("password") || "");
  if (password.length < 8) {
    notice = "Use at least 8 characters.";
    render();
    return;
  }
  try {
    await signup(String(data.get("email") || ""), password);
    const user = await getUser();
    if (user) {
      notice = "";
      await refresh();
      go("/who");
      return;
    }
    signMode = "signin";
    notice = "Check your email to confirm the account, then sign in.";
    render();
  } catch (error) {
    notice = friendly(error, "Couldn't create that account.");
    render();
  }
}

async function invite(password: string): Promise<void> {
  const token = state.callback?.token;
  if (!token) {
    notice = "That invite link is missing its token. Ask for a new one.";
    render();
    return;
  }
  try {
    await acceptInvite(token, password);
    signMode = "signin";
    notice = "";
    await refresh();
    go("/who");
  } catch (error) {
    notice = friendly(error, "Couldn't finish the invite.");
    render();
  }
}

async function recover(password: string): Promise<void> {
  try {
    await updateUser({ password });
    signMode = "signin";
    notice = "Password updated.";
    await refresh();
    go(state.session.kid ? "/play" : "/who");
  } catch (error) {
    notice = friendly(error, "Couldn't update the password.");
    render();
  }
}

async function sendReset(email: string): Promise<void> {
  try {
    await requestPasswordRecovery(email);
    signMode = "signin";
    notice = "If that email has an account, a reset link is on its way.";
    render();
  } catch (error) {
    notice = friendly(error, "Couldn't send the reset email.");
    render();
  }
}

async function localSignIn(email: string): Promise<void> {
  try {
    await api("/api/dev/login", { method: "POST", body: { email } });
    notice = "";
    await refresh();
    go("/who");
  } catch (error) {
    notice = friendly(error, "Local sign-in didn't work.");
    render();
  }
}

async function signOut(): Promise<void> {
  await api("/api/play/stop", { method: "POST" }).catch(() => undefined);
  if (state.dev) await api("/api/dev/logout", { method: "POST" }).catch(() => undefined);
  try {
    if (await getUser()) await logout();
  } catch {
    /* Identity is not available in local preview. */
  }
  notice = "";
  signMode = "signin";
  await refresh();
  go("/");
}

function whoPage(): HTMLElement {
  const page = h("section", { class: "stack" }, [
    h("h1", {}, ["Who's playing?"]),
    h("p", { class: "lede" }, ["Tap your picture."]),
  ]);
  const body = h("div", { class: "stack" });
  page.append(body);
  void load();
  return page;

  async function load(): Promise<void> {
    try {
      const data = await api<{ kids: PublicKid[] }>("/api/kids");
      draw(data.kids, null, "");
    } catch (error) {
      body.replaceChildren(alertBox(friendly(error, "Couldn't load players.")));
    }
  }

  function draw(kids: PublicKid[], pinFor: PublicKid | null, pinError: string): void {
    if (kids.length === 0) {
      body.replaceChildren(
        h("p", {}, ["No players yet. A grown-up can add the first one."]),
        h("button", { class: "primary", type: "button", click: () => go("/parents/kids/new") }, ["Add a player"]),
      );
      return;
    }
    if (pinFor) {
      body.replaceChildren(pinPad(pinFor, pinError, (pin) => void submit(pinFor, pin, kids), () => draw(kids, null, "")));
      return;
    }
    const grid = h("div", { class: "faces" });
    for (const kid of kids) {
      grid.append(
        h("button", {
          type: "button",
          class: "face",
          "aria-label": kid.hasPin ? `${kid.nickname}, PIN needed` : kid.nickname,
          click: () => {
            if (kid.hasPin) draw(kids, kid, "");
            else void submit(kid, undefined, kids);
          },
        }, [avatar(kid.avatar), h("span", { class: "face-name" }, [kid.nickname])]),
      );
    }
    body.replaceChildren(
      grid,
      h("button", { class: "text", type: "button", click: () => go("/parents/kids/new") }, ["Add a player"]),
    );
  }

  async function submit(kid: PublicKid, pin: string | undefined, kids: PublicKid[]): Promise<void> {
    body.replaceChildren(h("p", { class: "lede" }, ["One moment…"]));
    try {
      await api("/api/play", { method: "POST", body: { kidId: kid.id, pin } });
      await refresh();
      go("/play");
    } catch (error) {
      const message = friendly(error, "Couldn't start playing.");
      if (kid.hasPin) draw(kids, kid, message);
      else body.replaceChildren(alertBox(message));
    }
  }
}

function pinPad(kid: PublicKid, error: string, onDone: (pin: string) => void, onCancel: () => void): HTMLElement {
  let digits = "";
  const dots = h("p", { class: "dots", "aria-live": "polite" });
  const err = h("p", { class: "note error", role: "alert" }, [error]);
  err.hidden = !error;
  const grid = h("div", { class: "pad" });
  const paint = () => {
    dots.textContent = `${"●".repeat(digits.length)}${"○".repeat(4 - digits.length)}`;
  };
  paint();
  for (const key of ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"]) {
    if (!key) {
      grid.append(h("span", { "aria-hidden": "true" }));
      continue;
    }
    grid.append(
      h("button", {
        type: "button",
        class: "key",
        "aria-label": key === "⌫" ? "Delete" : key,
        click: () => {
          err.hidden = true;
          if (key === "⌫") digits = digits.slice(0, -1);
          else if (digits.length < 4) digits += key;
          paint();
          if (digits.length === 4) onDone(digits);
        },
      }, [key]),
    );
  }
  const wrap = h("div", { class: "pin" }, [
    avatar(kid.avatar),
    h("h2", {}, [kid.nickname]),
    h("p", {}, ["Enter the 4-number PIN."]),
    dots,
    err,
    grid,
    h("p", { class: "quiet" }, ["Ask a grown-up if you forgot it."]),
    h("button", { class: "text", type: "button", click: onCancel }, ["Not now"]),
  ]);
  queueMicrotask(() => grid.querySelector("button")?.focus());
  return wrap;
}

function playPage(): HTMLElement {
  const kid = state.session.kid;
  if (!kid) return h("section");
  const status = h("p", { class: "note error", role: "alert" });
  status.hidden = true;
  const grid = h("div", { class: "tiles" });
  for (const game of games) {
    const button = tile(game);
    if (isHere(game) && game.path) {
      const path = game.path;
      button.addEventListener("click", () => go(path));
    } else if (game.status === "ready") {
      button.addEventListener("click", () => void launch(game, button, status));
    }
    grid.append(button);
  }
  return h("section", { class: "stack" }, [
    h("div", { class: "hello" }, [
      avatar(kid.avatar),
      h("div", {}, [h("h1", {}, [`Hi, ${kid.nickname}`]), h("p", { class: "lede" }, ["Pick a game."])]),
    ]),
    status,
    grid,
    h("button", { class: "text", type: "button", click: () => void switchPlayer() }, ["Switch player"]),
  ]);
}

async function launch(game: Game, button: HTMLButtonElement, status: HTMLElement): Promise<void> {
  const title = button.querySelector(".tile-title");
  const original = title?.textContent ?? game.title;
  button.disabled = true;
  if (title) title.textContent = "Opening…";
  status.hidden = true;
  try {
    const result = await api<{ url: string }>("/api/launch", { method: "POST", body: { gameId: game.id } });
    location.assign(result.url);
  } catch (error) {
    button.disabled = false;
    if (title) title.textContent = original;
    status.hidden = false;
    status.textContent = friendly(error, "Couldn't open that game.");
  }
}

async function switchPlayer(): Promise<void> {
  await api("/api/play/stop", { method: "POST" });
  await refresh();
  go("/who");
}

function parentsPage(): HTMLElement {
  const email = state.session.parent?.email ?? "";
  const list = h("div", { class: "stack" }, [h("p", {}, ["Loading progress…"])]);
  void api<ParentReport>("/api/parent/progress")
    .then((report) => {
      if (report.kids.length === 0) {
        list.replaceChildren(h("p", {}, ["No players yet."]));
        return;
      }
      list.replaceChildren(
        ...report.kids.map((kid) =>
          h("article", { class: "card stack" }, [
            h("div", { class: "hello" }, [
              avatar(kid.avatar),
              h("div", {}, [
                h("h2", {}, [kid.nickname]),
                h("p", { class: "quiet" }, [
                  `${kid.ageOrGrade ? `Age or grade: ${kid.ageOrGrade}` : "No age or grade yet"}${kid.hasPin ? " · PIN on" : " · No PIN"}`,
                ]),
              ]),
            ]),
            h("button", { class: "text", type: "button", click: () => go(`/parents/kids/${kid.id}`) }, ["Edit"]),
            ...kid.games.map(progressLine),
          ]),
        ),
      );
    })
    .catch((error: unknown) => {
      list.replaceChildren(alertBox(friendly(error, "Couldn't load progress.")));
    });

  return h("section", { class: "stack" }, [
    h("h1", {}, ["Grown-ups"]),
    email ? h("p", { class: "lede" }, [`Signed in as ${email}`]) : null,
    h("div", { class: "row" }, [
      h("button", { class: "primary", type: "button", click: () => go("/parents/kids/new") }, ["Add a player"]),
      h("button", { class: "text", type: "button", click: () => void signOut() }, ["Sign out"]),
    ]),
    list,
    eraseBox(email),
  ]);
}

function progressLine(game: ParentGameProgress): HTMLElement {
  const progress = game.progress;
  const bits: string[] = [];
  if (!progress) bits.push("Not yet");
  else {
    if (progress.level !== null && progress.level !== "") bits.push(`Level ${progress.level}`);
    if (progress.score !== null) bits.push(`Score ${progress.score}`);
    bits.push(progress.lastPlayed ? `Last played ${formatWhen(progress.lastPlayed)}` : "Not yet");
  }
  const row = h("div", { class: "progress" }, [h("h3", {}, [game.title]), h("p", {}, [bits.join(" · ")])]);
  if (progress && progress.badges.length) {
    row.append(h("ul", { class: "badges" }, progress.badges.map((badge) => h("li", {}, [badge]))));
  }
  const tricky = game.id === "story-sounds" ? storyTrickyText(progress?.state) : "";
  if (tricky) row.append(h("p", {}, [tricky]));
  const prizes = game.id === "story-sounds" ? storyPrizeText(progress?.state) : "";
  if (prizes) row.append(h("p", {}, [prizes]));
  if (game.id === "key-quest" && progress?.state) {
    const facts = grownupFacts(parseKeyState(progress.state), keyQuestLessons);
    row.append(h("ul", { class: "skill-list" }, facts.map((fact) => h("li", {}, [fact]))));
  }
  if (game.id === "ten-racer" && progress?.state) {
    const facts = tenRacerFacts(parseRacerState(progress.state));
    row.append(h("ul", { class: "skill-list" }, facts.map((fact) => h("li", {}, [fact]))));
  }
  return row;
}

function eraseBox(email: string): HTMLElement {
  const message = h("p", { class: "note error", role: "alert" });
  message.hidden = true;
  const form = h("form", {
    class: "stack",
    submit: (event) => {
      event.preventDefault();
      void erase(String(new FormData(form).get("confirm") || ""), message);
    },
  });
  form.append(
    h("p", {}, [
      "This removes every player, PIN, and saved game progress for this login. It does not delete the email login. To remove the login too, delete that user in the site's Netlify Identity tab.",
    ]),
    h("label", { class: "field" }, [
      email ? "Type your email to confirm" : "Type ERASE to confirm",
      h("input", { name: "confirm", type: "text", autocomplete: "off", required: true }),
    ]),
    h("button", { class: "primary danger", type: "submit" }, ["Erase saved data"]),
    message,
  );
  return h("details", { class: "card" }, [h("summary", {}, ["Erase saved family data"]), form]);
}

async function erase(confirm: string, message: HTMLElement): Promise<void> {
  message.hidden = true;
  try {
    await api("/api/account", { method: "DELETE", body: { confirm: confirm.trim() } });
    await refresh();
    go("/who");
  } catch (error) {
    message.hidden = false;
    message.textContent = friendly(error, "Couldn't erase the data.");
  }
}

function kidPage(id: string | null): HTMLElement {
  if (!id) return kidForm(null);
  const holder = h("div", {}, [h("p", {}, ["Loading…"])]);
  void api<{ kids: PublicKid[] }>("/api/kids")
    .then((data) => {
      const kid = data.kids.find((item) => item.id === id);
      holder.replaceChildren(kid ? kidForm(kid) : missing());
    })
    .catch((error: unknown) => holder.replaceChildren(alertBox(friendly(error, "Couldn't load that player."))));
  return holder;
}

function kidForm(existing: PublicKid | null): HTMLElement {
  let chosen = existing?.avatar || "fox";
  let confirming = false;
  const holder = h("div");
  draw();
  return holder;

  function draw(): void {
    if (confirming && existing) {
      holder.replaceChildren(
        h("section", { class: "stack" }, [
          h("h1", {}, [`Remove ${existing.nickname}?`]),
          h("p", { class: "lede" }, ["This deletes their name, picture, PIN, and saved progress."]),
          h("div", { class: "row" }, [
            h("button", { class: "primary danger", type: "button", click: () => void removeKid(existing) }, ["Remove"]),
            h("button", { class: "text", type: "button", click: () => { confirming = false; draw(); } }, ["Keep them"]),
          ]),
        ]),
      );
      return;
    }
    const error = h("p", { class: "note error", role: "alert" });
    error.hidden = true;
    const form = h("form", {
      class: "card stack",
      submit: (event) => {
        event.preventDefault();
        void saveKid(existing, chosen, new FormData(form), error);
      },
    });
    const picks = h("div", { class: "picks", role: "group", "aria-label": "Pictures" });
    for (const item of AVATARS) {
      const button = h("button", {
        type: "button",
        class: item.id === chosen ? "pick selected" : "pick",
        "aria-pressed": item.id === chosen ? "true" : "false",
        "aria-label": item.label,
        click: () => {
          chosen = item.id;
          for (const pick of picks.querySelectorAll("button")) {
            const on = pick.dataset.avatar === chosen;
            pick.classList.toggle("selected", on);
            pick.setAttribute("aria-pressed", on ? "true" : "false");
          }
        },
      }, [avatar(item.id), item.label]);
      button.dataset.avatar = item.id;
      picks.append(button);
    }
    form.append(
      h("h1", {}, [existing ? `Edit ${existing.nickname}` : "Add a player"]),
      h("label", { class: "field" }, [
        "First name or nickname",
        h("input", {
          name: "nickname",
          type: "text",
          required: true,
          maxlength: "24",
          autocomplete: "off",
          value: existing?.nickname ?? "",
        }),
      ]),
      h("div", { class: "stack" }, [h("span", { class: "field" }, ["Picture"]), picks]),
      h("label", { class: "field" }, [
        "Age or grade, if you want",
        h("input", {
          name: "age",
          type: "text",
          maxlength: "24",
          autocomplete: "off",
          placeholder: "9 or 3rd grade",
          value: existing?.ageOrGrade ?? "",
        }),
      ]),
      h("label", { class: "field" }, [
        existing ? "New PIN (optional)" : "PIN (optional)",
        h("input", { name: "pin", type: "password", inputmode: "numeric", maxlength: "4", autocomplete: "off" }),
      ]),
      h("label", { class: "field" }, [
        "Repeat the PIN",
        h("input", { name: "pinConfirm", type: "password", inputmode: "numeric", maxlength: "4", autocomplete: "off" }),
      ]),
      h("p", { class: "quiet" }, ["A PIN is 4 numbers. Leave it blank if this player doesn't need one."]),
    );
    if (existing?.hasPin) {
      form.append(
        h("label", { class: "row" }, [
          h("input", { name: "clearPin", type: "checkbox", value: "on" }),
          "Remove the current PIN",
        ]),
      );
    }
    form.append(
      error,
      h("div", { class: "row" }, [
        h("button", { class: "primary", type: "submit" }, [existing ? "Save" : "Add player"]),
        h("button", { class: "text", type: "button", click: () => go("/parents") }, ["Back"]),
      ]),
    );
    if (existing) {
      form.append(
        h("button", { class: "text", type: "button", click: () => { confirming = true; draw(); } }, [
          `Remove ${existing.nickname}`,
        ]),
      );
    }
    holder.replaceChildren(form);
  }
}

async function saveKid(existing: PublicKid | null, avatarId: string, data: FormData, error: HTMLElement): Promise<void> {
  const pin = String(data.get("pin") || "");
  const pinConfirm = String(data.get("pinConfirm") || "");
  const clear = data.get("clearPin") === "on";
  if (clear && pin) {
    error.hidden = false;
    error.textContent = "Clear the PIN, or type a new one, not both.";
    return;
  }
  if (pin || pinConfirm) {
    if (pin !== pinConfirm || !/^\d{4}$/.test(pin)) {
      error.hidden = false;
      error.textContent = "A PIN is 4 numbers, and both boxes need to match.";
      return;
    }
  }
  const body: Record<string, unknown> = {
    nickname: String(data.get("nickname") || ""),
    avatar: avatarId,
    ageOrGrade: String(data.get("age") || ""),
  };
  if (pin) body.pin = pin;
  else if (clear) body.pin = "";
  error.hidden = true;
  try {
    if (existing) await api(`/api/kids/${existing.id}`, { method: "PATCH", body });
    else await api("/api/kids", { method: "POST", body });
    go("/parents");
  } catch (err) {
    error.hidden = false;
    error.textContent = friendly(err, "Couldn't save that player.");
  }
}

async function removeKid(kid: PublicKid): Promise<void> {
  try {
    await api(`/api/kids/${kid.id}`, { method: "DELETE" });
    if (state.session.kid?.id === kid.id) await refresh();
    go("/parents");
  } catch (error) {
    notice = friendly(error, "Couldn't remove that player.");
    go("/parents");
  }
}

function privacyPage(): HTMLElement {
  return h("article", { class: "prose" }, [
    h("h1", {}, ["Privacy"]),
    h("p", {}, ["Playroom is a shelf of learning games for families. It is not an ad product, and it does not follow kids around the web."]),
    h("h2", {}, ["Who has an account"]),
    h("p", {}, ["Only a grown-up has a login, handled by Netlify Identity on the site that hosts Playroom. It can be an email and a password, or Continue with Google when the site owner has turned Google on. A Google login uses the grown-up's email address. Playroom keeps that email and does not keep a Google name, photo, or anything about a kid. Kids are not asked for an email."]),
    h("h2", {}, ["What we store about a kid"]),
    h("p", {}, ["A nickname, a picture chosen from the built-in set, an optional age or grade, an optional 4-digit PIN, and game progress. The PIN is stored as a scrambled code, not as the four digits. We don't ask for photos, voice, location, or a last name."]),
    h("p", {}, ["Sparkle Keys can use a microphone on its own site. Playroom never receives that audio."]),
    h("h2", {}, ["Progress"]),
    h("p", {}, ["When a kid opens a game from Playroom, that game can save a level, a score, badges, and an optional blob of game state. The grown-ups page shows the level, score, badges, and when they last played. Progress is kept per kid, so two kids on the same login don't share it."]),
    h("p", {}, ["Proof Picker, Twin Texts, Story Sounds, Key Quest, and Ten Racer run inside Playroom. They save that same progress for the kid who is playing. Read aloud uses this device's own voice. That audio is not recorded and is not sent anywhere."]),
    h("p", {}, ["Story Sounds is for a younger child. The child listens, then taps. It does not use a microphone. After each set of questions, a claw machine can award a prize. Those prizes are saved with that child's progress. The grown-ups page shows the current level, any sounds or words that were tricky, and the prizes won."]),
    h("p", {}, ["Key Quest runs inside Playroom too. It saves the lesson, stars, badges, best speed, accuracy, and which keys were missed most often. It does not save each key a kid presses. The grown-ups page shows the current lesson, best speed, accuracy, and tricky keys."]),
    h("p", {}, ["Ten Racer runs inside Playroom too. It is a racing game for adding and subtracting within 20. After each set of questions there is a short race. Points, car upgrades, trophies, and open tracks are saved with that child's progress. The horn sound is made on this device. Nothing is recorded."]),
    h("p", {}, ["A game opened on its own, not from Playroom, keeps using its own storage on that device. Playroom doesn't see that."]),
    h("h2", {}, ["Who can see it"]),
    h("p", {}, ["Each family's data is stored separately. A signed-in grown-up can see only their own players. A game can read and write progress only for the kid who just opened it, and only for that game, for a few hours. Another family's login cannot open it."]),
    h("h2", {}, ["What we don't do"]),
    h("p", {}, ["No ads and no trackers. No third-party analytics, and nothing is sold or shared with advertisers. The pages don't load tracking scripts."]),
    h("h2", {}, ["Deleting"]),
    h("p", {}, ["Remove one player from the grown-ups page to delete that child's name, picture, PIN, and progress. Erase saved family data removes all of them. The email login stays until the site owner deletes that user in Netlify Identity. When a login is deleted there, Playroom deletes that family's saved players and progress too."]),
    h("h2", {}, ["Devices"]),
    h("p", {}, ["Progress follows a kid to a new device after the grown-up signs in there and the kid picks their picture."]),
  ]);
}

function missing(): HTMLElement {
  return h("section", { class: "stack" }, [
    h("h1", {}, ["That page isn't here"]),
    h("button", { class: "primary", type: "button", click: () => go("/") }, ["Back to Playroom"]),
  ]);
}

function pageFor(path: string): HTMLElement {
  if (path === "/") return welcomePage();
  if (path === "/signin") return signinPage();
  if (path === "/who") return whoPage();
  if (path === "/play") return playPage();
  if (path === "/play/proof-picker") {
    return proofPickerPage({ nickname: state.session.kid?.nickname ?? "", onExit: () => go("/play") });
  }
  if (path === "/play/twin-texts") {
    return twinTextsPage({ nickname: state.session.kid?.nickname ?? "", onExit: () => go("/play") });
  }
  if (path === "/play/story-sounds") {
    return storySoundsPage({ onExit: () => go("/play") });
  }
  if (path === "/play/key-quest") {
    return keyQuestPage({ nickname: state.session.kid?.nickname ?? "", onExit: () => go("/play") });
  }
  if (path === "/play/ten-racer") {
    return tenRacerPage({ onExit: () => go("/play") });
  }
  if (path === "/parents") return parentsPage();
  if (path === "/parents/kids/new") return kidPage(null);
  if (path === "/privacy") return privacyPage();
  const edit = /^\/parents\/kids\/([0-9a-f-]{36})$/i.exec(path);
  if (edit?.[1]) return kidPage(edit[1].toLowerCase());
  return missing();
}

function titleFor(path: string): string {
  if (path === "/who") return "Who's playing? · Playroom";
  if (path === "/play") return "Games · Playroom";
  if (path === "/play/proof-picker") return "Proof Picker · Playroom";
  if (path === "/play/twin-texts") return "Twin Texts · Playroom";
  if (path === "/play/story-sounds") return "Story Sounds · Playroom";
  if (path === "/play/key-quest") return "Key Quest · Playroom";
  if (path === "/play/ten-racer") return "Ten Racer · Playroom";
  if (path === "/parents" || path.startsWith("/parents/")) return "Grown-ups · Playroom";
  if (path === "/signin") return "Sign in · Playroom";
  if (path === "/privacy") return "Privacy · Playroom";
  return "Playroom";
}

function render(): void {
  stopSpeaking();
  const path = guardedPath();
  if (path !== pathNow()) history.replaceState(null, "", path);
  document.documentElement.classList.toggle("in-game", path.startsWith("/play/"));
  document.title = titleFor(path);
  root?.replaceChildren(frame(pageFor(path)));
  window.scrollTo(0, 0);
}

window.addEventListener("popstate", () => render());

async function boot(): Promise<void> {
  root?.replaceChildren(frame(h("p", { class: "lede" }, ["Opening Playroom…"])));
  try {
    state.dev = (await api<{ dev: boolean }>("/api/dev/status")).dev;
  } catch {
    state.dev = false;
  }
  if (!state.dev) {
    try {
      state.callback = await handleAuthCallback();
    } catch (error) {
      notice = friendly(error, "That sign-in link didn't work. Ask for a new one.");
    }
  }
  if (state.callback?.type === "invite") signMode = "invite";
  if (state.callback?.type === "recovery") signMode = "recovery";
  if (state.callback?.type === "confirmation") notice = "Email confirmed. Sign in with your password.";
  await refresh();
  if (signMode === "invite" || signMode === "recovery") {
    go("/signin", true);
    return;
  }
  if (state.callback?.type === "confirmation") {
    if (state.session.parent) {
      notice = "";
      go(state.session.kid ? "/play" : "/who", true);
    } else {
      go("/signin", true);
    }
    return;
  }
  if (state.callback?.type === "oauth") {
    if (state.session.parent) {
      notice = "";
      go("/who", true);
    } else {
      notice = "That sign-in didn't finish. Try again.";
      go("/signin", true);
    }
    return;
  }
  render();
}

prepareSpeech();
void boot();
