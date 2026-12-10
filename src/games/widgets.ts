import type { PassageKind } from "./types";
import { el } from "./dom";
import { speakButton } from "./speech";

export function backToPlayroom(onBack: () => void): HTMLAnchorElement {
  return el("a", {
    class: "back-playroom",
    href: "/play",
    "aria-label": "Back to Playroom",
    click: (event) => {
      event.preventDefault();
      onBack();
    },
  }, ["🏠 Back to Playroom"]);
}

export function gameBar(opts: { title: string; stars: number; step: string }): HTMLElement {
  return el("div", { class: "game-bar" }, [
    el("div", { class: "game-bar-copy" }, [
      el("h1", {}, [opts.title]),
      el("p", { class: "game-step" }, [opts.step]),
    ]),
    el("p", { class: "game-stars", "aria-label": `${opts.stars} stars` }, [`★ ${opts.stars}`]),
  ]);
}

export function feedbackBox(feedback: { tone: "good" | "try"; text: string } | null): HTMLElement | null {
  if (!feedback) return null;
  return el("div", { class: `feedback ${feedback.tone}`, tabindex: "-1" }, [feedback.text]);
}

function arrowKeys(event: Event): void {
  const keyEvent = event as KeyboardEvent;
  if (keyEvent.key !== "ArrowDown" && keyEvent.key !== "ArrowUp") return;
  const group = keyEvent.currentTarget as HTMLElement;
  const buttons = [...group.querySelectorAll<HTMLButtonElement>("button")];
  const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
  if (index < 0) return;
  keyEvent.preventDefault();
  const next = keyEvent.key === "ArrowDown" ? (index + 1) % buttons.length : (index - 1 + buttons.length) % buttons.length;
  buttons[next]?.focus();
}

export function choiceButtons(opts: {
  label: string;
  choices: { id: string; text: string }[];
  picked: string | null;
  hinted?: string[];
  onPick: (id: string) => void;
}): HTMLElement {
  const hints = new Set(opts.hinted ?? []);
  const group = el("div", { class: "choices", role: "group", "aria-label": opts.label, keydown: arrowKeys });
  for (const choice of opts.choices) {
    const pressed = opts.picked === choice.id;
    group.append(
      el("button", {
        type: "button",
        class: hints.has(choice.id) ? "choice hinted" : "choice",
        "aria-pressed": pressed ? "true" : "false",
        "data-choice": choice.id,
        click: () => opts.onPick(choice.id),
      }, [choice.text]),
    );
  }
  return group;
}

export function passageCard(opts: {
  kicker: string;
  title: string;
  kind: PassageKind;
  lines: string[];
  hinted?: number[];
  pick?: { picked: number[]; onToggle: (index: number) => void };
}): HTMLElement {
  const hinted = new Set(opts.hinted ?? []);
  const body = el("div", { class: opts.kind === "poem" ? "lines poem" : "lines", role: opts.pick ? "group" : undefined, "aria-label": opts.pick ? "Passage lines" : undefined, keydown: opts.pick ? arrowKeys : undefined });
  opts.lines.forEach((line, index) => {
    const hint = hinted.has(index) ? " hinted" : "";
    if (!opts.pick) {
      body.append(el("p", { class: `line${hint}` }, [line]));
      return;
    }
    const pressed = opts.pick.picked.includes(index);
    body.append(
      el("button", {
        type: "button",
        class: `line-btn${hint}`,
        "aria-pressed": pressed ? "true" : "false",
        click: () => opts.pick?.onToggle(index),
      }, [line]),
    );
  });
  const read = speakButton(`Read ${opts.title}`, `${opts.title}. ${opts.lines.join(" ")}`);
  return el("article", { class: "passage" }, [
    el("p", { class: "kicker" }, [opts.kicker]),
    el("h2", {}, [opts.title]),
    read,
    body,
  ]);
}

export function actionRow(children: Array<Node | null | false>): HTMLElement {
  return el("div", { class: "game-actions" }, children);
}

export function primaryButton(label: string, onClick: () => void, disabled = false): HTMLButtonElement {
  return el("button", { type: "button", class: "primary", disabled, click: onClick }, [label]);
}

export function textButton(label: string, onClick: () => void): HTMLButtonElement {
  return el("button", { type: "button", class: "text", click: onClick }, [label]);
}
