import { prizeArt, prizeById, rarityLabel } from "./claw-prizes";
import {
  CLAW_START,
  clawTimeUp,
  clawXFromPointer,
  decideGrab,
  moveClaw,
  placePrizes,
  secondsRemaining,
  type GrabResult,
} from "./claw-logic";
import { el } from "./dom";

export type ClawMount = {
  node: HTMLElement;
  stop: () => void;
};

const PROMPT = "Move the claw and press the button!";

export function mountClaw(opts: {
  consecutiveMisses: number;
  random: () => number;
  instant: boolean;
  everySecond: (tick: () => void) => () => void;
  onDone: (result: GrabResult) => void;
}): ClawMount {
  const prizes = placePrizes(opts.random);
  let clawX = CLAW_START;
  let busy = false;
  let stopped = false;
  let dragging = false;
  let cancelTick = () => undefined as void;
  const timeouts: number[] = [];

  const num = el("span", { class: "claw-timer-num" }, ["20"]);
  const timer = el("div", { class: "claw-timer", role: "timer", "data-timer": "20", "aria-label": "20 seconds left" }, [
    num,
    el("span", { class: "claw-timer-label" }, ["seconds"]),
    el("span", { class: "claw-timer-bar", "aria-hidden": "true" }, [
      el("span", { class: "claw-timer-fill" }),
    ]),
  ]);
  const fill = timer.querySelector(".claw-timer-fill");

  const trolley = el("div", { class: "claw-trolley" });
  trolley.append(el("div", { class: "claw-cable" }), clawRig());
  trolley.style.left = `${clawX}%`;

  const pile = el("div", { class: "claw-pile" });
  prizes.forEach((prize, index) => {
    const chip = el("div", {
      class: "prize-chip",
      "data-prize": prize.id,
    });
    chip.style.left = `${prize.x}%`;
    chip.style.bottom = `${[18, 28, 14, 34, 20, 30, 16][index] ?? 18}%`;
    chip.style.zIndex = String([2, 4, 1, 5, 3, 4, 2][index] ?? 2);
    chip.append(prizeArt(prize.id));
    pile.append(chip);
  });

  const field = el("div", { class: "claw-glass", "data-claw-field": "true" }, [
    el("div", { class: "claw-wall left", "aria-hidden": "true" }),
    el("div", { class: "claw-wall right", "aria-hidden": "true" }),
    el("div", { class: "claw-rail", "aria-hidden": "true" }),
    trolley,
    pile,
    el("div", { class: "claw-floor", "aria-hidden": "true" }),
    el("div", { class: "claw-shine", "aria-hidden": "true" }),
  ]);

  const dropButton = el("button", {
    type: "button",
    class: "primary claw-drop",
    "data-drop": "true",
    "aria-label": "Drop the claw",
    click: () => drop(),
  }, ["DROP"]);
  const leftButton = el("button", {
    type: "button",
    class: "claw-nudge",
    "aria-label": "Move the claw left",
    click: () => nudge(-1),
  }, ["←"]);
  const rightButton = el("button", {
    type: "button",
    class: "claw-nudge",
    "aria-label": "Move the claw right",
    click: () => nudge(1),
  }, ["→"]);

  const machine = el("div", { class: "claw-machine", "data-claw-phase": "steer", "data-claw-x": String(clawX) }, [
    el("div", { class: "claw-marquee" }, ["Prize Claw"]),
    timer,
    field,
    el("p", { class: "claw-prompt" }, [PROMPT]),
    el("p", { class: "quiet claw-hint" }, ["Drag the glass, tap the arrows, or use the keyboard."]),
    el("div", { class: "claw-controls" }, [leftButton, dropButton, rightButton]),
  ]);

  function paintX(): void {
    trolley.style.left = `${clawX}%`;
    machine.setAttribute("data-claw-x", String(clawX));
  }

  function paintTimer(left: number): void {
    const shown = String(left);
    num.textContent = shown;
    timer.setAttribute("data-timer", shown);
    timer.setAttribute("aria-label", left === 1 ? "1 second left" : `${left} seconds left`);
    timer.classList.toggle("soon", left <= 5);
    if (fill instanceof HTMLElement) fill.style.width = `${(left / 20) * 100}%`;
  }

  function nudge(direction: -1 | 1): void {
    if (busy || stopped) return;
    clawX = moveClaw(clawX, direction);
    paintX();
  }

  function steerTo(clientX: number): void {
    if (busy || stopped) return;
    const rect = field.getBoundingClientRect();
    clawX = clawXFromPointer(clientX, rect.left, rect.width);
    paintX();
  }

  function onPointerDown(event: PointerEvent): void {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    dragging = true;
    field.setPointerCapture?.(event.pointerId);
    steerTo(event.clientX);
  }

  function onPointerMove(event: PointerEvent): void {
    if (!dragging) return;
    steerTo(event.clientX);
  }

  function onPointerUp(): void {
    dragging = false;
  }

  function onKey(event: KeyboardEvent): void {
    if (busy || stopped) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (!event.repeat) nudge(-1);
      return;
    }
    if (event.key === "ArrowRight") {
      event.preventDefault();
      if (!event.repeat) nudge(1);
      return;
    }
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      return;
    }
    if (event.key === " " || event.key === "Enter") {
      const target = event.target;
      if (target instanceof HTMLElement && target !== dropButton && (target.tagName === "BUTTON" || target.tagName === "A")) return;
      event.preventDefault();
      drop();
    }
  }

  function later(fn: () => void, ms: number): void {
    const id = window.setTimeout(() => {
      if (!stopped) fn();
    }, ms);
    timeouts.push(id);
  }

  function finish(result: GrabResult): void {
    if (stopped) return;
    machine.setAttribute("data-claw-phase", "result");
    opts.onDone(result);
  }

  function play(result: GrabResult): void {
    machine.setAttribute("data-claw-phase", "drop");
    dropButton.disabled = true;
    leftButton.disabled = true;
    rightButton.disabled = true;
    const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (opts.instant || reduced) {
      finish(result);
      return;
    }
    if (result.kind === "pity") {
      clawX = result.clawX;
      paintX();
    }
    const glassH = field.getBoundingClientRect().height || 280;
    trolley.style.setProperty("--drop", String(Math.round(glassH * 0.58)));
    later(() => {
      trolley.classList.add("down");
      later(() => {
        trolley.classList.add("shut");
        const chip = result.prizeId ? pile.querySelector(`[data-prize="${cssEscape(result.prizeId)}"]`) : null;
        if (result.kind === "slip") chip?.classList.add("wiggle");
        if (result.won) chip?.classList.add("caught");
        later(() => {
          trolley.classList.remove("down");
          trolley.classList.add("up");
          later(() => finish(result), 680);
        }, 360);
      }, 640);
    }, result.kind === "pity" ? 220 : 40);
  }

  function drop(): void {
    if (busy || stopped) return;
    busy = true;
    cancelTick();
    const result = decideGrab({
      clawX,
      prizes,
      consecutiveMisses: opts.consecutiveMisses,
      random: opts.random,
    });
    play(result);
  }

  function stop(): void {
    stopped = true;
    cancelTick();
    for (const id of timeouts) window.clearTimeout(id);
    field.removeEventListener("pointerdown", onPointerDown);
    field.removeEventListener("pointermove", onPointerMove);
    field.removeEventListener("pointerup", onPointerUp);
    field.removeEventListener("pointercancel", onPointerUp);
    window.removeEventListener("keydown", onKey);
  }

  field.addEventListener("pointerdown", onPointerDown);
  field.addEventListener("pointermove", onPointerMove);
  field.addEventListener("pointerup", onPointerUp);
  field.addEventListener("pointercancel", onPointerUp);
  window.addEventListener("keydown", onKey);

  let elapsed = 0;
  cancelTick = opts.everySecond(() => {
    if (busy || stopped) return;
    elapsed += 1000;
    const left = secondsRemaining(elapsed);
    paintTimer(left);
    if (clawTimeUp(elapsed)) drop();
  });

  return { node: machine, stop };
}

export function prizeShelf(prizes: Record<string, number>): HTMLElement {
  const won = Object.entries(prizes).filter(([, count]) => count > 0);
  if (won.length === 0) {
    return el("div", { class: "card story-card" }, [
      el("p", { class: "story-emoji", "aria-hidden": "true" }, ["🧸"]),
      el("h2", { class: "story-caption" }, ["Prize shelf"]),
      el("p", { class: "lede" }, ["Your shelf is waiting for a prize. Line the claw up and drop it!"]),
    ]);
  }
  const grid = el("div", { class: "prize-shelf" });
  for (const [id, count] of won.sort((a, b) => a[0].localeCompare(b[0]))) {
    const prize = prizeById(id);
    if (!prize) continue;
    const card = el("div", {
      class: prize.rarity === "shiny" ? "prize-card shiny" : "prize-card",
      "data-prize-id": id,
    }, [
      prizeArt(id),
      el("p", { class: "prize-name" }, [prize.name]),
      el("p", { class: prize.rarity === "shiny" ? "prize-rarity shiny" : "prize-rarity" }, [rarityLabel(prize.rarity)]),
      count > 1 ? el("p", { class: "prize-count" }, [`×${count}`]) : null,
    ]);
    grid.append(card);
  }
  return el("div", { class: "card story-card" }, [
    el("h2", { class: "story-caption" }, ["Prize shelf"]),
    el("p", { class: "lede" }, [won.length === 1 ? "1 kind of prize." : `${won.length} kinds of prizes.`]),
    grid,
  ]);
}

export function grabReveal(result: GrabResult): HTMLElement {
  if (result.won && result.prizeId) {
    const prize = prizeById(result.prizeId);
    const art = prizeArt(result.prizeId);
    art.classList.add("prize-art-lg");
    return el("div", { class: "prize-reveal", "data-grab": "win" }, [
      art,
      el("p", { class: "story-caption" }, [prize ? `You won ${prize.name}!` : "You won a prize!"]),
      prize ? el("p", { class: prize.rarity === "shiny" ? "prize-rarity shiny" : "prize-rarity" }, [rarityLabel(prize.rarity)]) : null,
      prize ? el("p", {}, [prize.blurb]) : null,
    ]);
  }
  const slipped = result.kind === "slip";
  return el("div", { class: "prize-miss", "data-grab": "miss" }, [
    el("p", { class: "story-emoji", "aria-hidden": "true" }, ["🤭"]),
    el("p", { class: "story-caption" }, ["So close!"]),
    el("p", {}, [slipped ? "It wiggled away. The prizes are still in the machine." : "Line the claw up on a prize. You can try again after the next set."]),
  ]);
}

function clawRig(): SVGSVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const root = document.createElementNS(ns, "svg");
  root.setAttribute("viewBox", "0 0 80 70");
  root.setAttribute("class", "claw-rig");
  root.setAttribute("aria-hidden", "true");
  root.innerHTML = [
    '<rect class="motor" x="26" y="2" width="28" height="18" rx="4"/>',
    '<path class="prong left" d="M30 20 C18 28 16 46 24 62"/>',
    '<path class="prong mid" d="M40 20 V62"/>',
    '<path class="prong right" d="M50 20 C62 28 64 46 56 62"/>',
  ].join("");
  return root;
}

function cssEscape(value: string): string {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") return CSS.escape(value);
  return value.replace(/[^a-z0-9_-]/gi, "");
}
