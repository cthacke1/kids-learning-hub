import { prizeArt, prizeById, prizeGlows, rarityLabel } from "./claw-prizes";
import {
  CABINET,
  CLAW_START,
  CLAW_Z_START,
  clawTimeUp,
  clawFromGlass,
  decideGrab,
  moveClaw,
  moveDepth,
  placePrizes,
  projectClaw,
  secondsRemaining,
  type GrabResult,
  type PlacedPrize,
} from "./claw-logic";
import { el } from "./dom";

export type ClawMount = {
  node: HTMLElement;
  stop: () => void;
};

const PROMPT = "Move the claw and press the button!";

type Axis = "x" | "z";
type Stick = "center" | "left" | "right" | "up" | "down";

type Spot = {
  left: number;
  floorTop: number;
  gantryTop: number;
  prizeScale: number;
  clawScale: number;
  span: number;
  depth: number;
};

export function mountClaw(opts: {
  consecutiveMisses: number;
  random: () => number;
  instant: boolean;
  everySecond: (tick: () => void) => () => void;
  onDone: (result: GrabResult) => void;
}): ClawMount {
  const prizes = placePrizes(opts.random);
  let clawX = CLAW_START;
  let clawZ = CLAW_Z_START;
  let busy = false;
  let stopped = false;
  let dragging = false;
  let suppressClick = false;
  let holding = false;
  let holdTimer = 0;
  let cancelTick = () => undefined as void;
  const timeouts: number[] = [];
  const reduced = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

  const num = el("span", { class: "claw-timer-num" }, ["20"]);
  const timer = el("div", { class: "claw-timer", role: "timer", "data-timer": "20", "aria-label": "20 seconds left" }, [
    num,
    el("span", { class: "claw-timer-label" }, ["seconds"]),
    el("span", { class: "claw-timer-bar", "aria-hidden": "true" }, [
      el("span", { class: "claw-timer-fill" }),
    ]),
  ]);
  const fill = timer.querySelector(".claw-timer-fill");

  const head = el("div", { class: "claw-head" });
  head.append(clawRig());
  const cable = el("div", { class: "claw-cable" });
  const trolley = el("div", { class: "claw-trolley" });
  trolley.append(cable, head);

  const shadow = el("div", { class: "claw-shadow", "aria-hidden": "true" });
  const crossbar = el("div", { class: "claw-crossbar", "aria-hidden": "true" });
  const pile = el("div", { class: "claw-pile" });
  prizes.forEach((prize) => {
    const def = prizeById(prize.id);
    const glow = def ? prizeGlows(def) : false;
    const chip = el("div", {
      class: glow ? "prize-chip glow" : "prize-chip",
      "data-prize": prize.id,
    });
    placeChip(chip, prize);
    chip.append(prizeArt(prize.id));
    pile.append(chip);
  });

  const field = el("div", { class: "claw-glass", "data-claw-field": "true" }, [
    el("div", { class: "claw-back", "aria-hidden": "true" }),
    el("div", { class: "claw-lamps", "aria-hidden": "true" }),
    railSvg(),
    crossbar,
    el("div", { class: "claw-floor", "aria-hidden": "true" }),
    pile,
    shadow,
    trolley,
    el("div", { class: "claw-chute-glass", "aria-hidden": "true" }, [
      el("span", { class: "claw-chute-slot" }),
    ]),
    el("div", { class: "claw-shine", "aria-hidden": "true" }),
  ]);

  const dropButton = el("button", {
    type: "button",
    class: "primary claw-drop",
    "data-drop": "true",
    "aria-label": "Drop the claw",
    click: () => drop(),
  }, ["DROP"]);

  const joy = el("div", { class: "claw-joy", "data-stick": "center" });
  const upButton = pad("↑", "Move the claw farther", "z", -1, "up");
  const downButton = pad("↓", "Move the claw closer", "z", 1, "down");
  const leftButton = pad("←", "Move the claw left", "x", -1, "left");
  const rightButton = pad("→", "Move the claw right", "x", 1, "right");
  joy.append(
    el("span", { class: "claw-joy-gap", "aria-hidden": "true" }),
    upButton,
    el("span", { class: "claw-joy-gap", "aria-hidden": "true" }),
    leftButton,
    el("div", { class: "claw-stick-well", "aria-hidden": "true" }, [
      el("span", { class: "claw-stick" }),
    ]),
    rightButton,
    el("span", { class: "claw-joy-gap", "aria-hidden": "true" }),
    downButton,
    el("span", { class: "claw-joy-gap", "aria-hidden": "true" }),
  );

  const pads = [upButton, downButton, leftButton, rightButton];
  const machine = el("div", {
    class: "claw-machine",
    "data-claw-phase": "steer",
    "data-claw-x": String(clawX),
    "data-claw-z": String(clawZ),
  }, [
    el("div", { class: "claw-marquee" }, [
      el("span", { class: "claw-bulbs", "aria-hidden": "true" }),
      el("span", { class: "claw-marquee-title" }, ["Prize Claw"]),
    ]),
    timer,
    el("div", { class: "claw-bezel" }, [
      field,
      el("div", { class: "claw-chute", "aria-hidden": "true" }, [
        el("span", { class: "claw-chute-flap" }),
        el("span", { class: "claw-chute-label" }, ["Prize"]),
      ]),
    ]),
    el("p", { class: "claw-prompt" }, [PROMPT]),
    el("p", { class: "quiet claw-hint" }, ["Drag the glass, use the joystick, or the arrow keys."]),
    el("div", { class: "claw-controls" }, [joy, dropButton]),
  ]);

  paint();

  function spot(x: number, z: number): Spot {
    const view = projectClaw(x, z);
    return {
      ...view,
      prizeScale: 0.58 + view.depth * 0.62,
      clawScale: 0.72 + view.depth * 0.58,
    };
  }

  function placeChip(chip: HTMLElement, prize: PlacedPrize): void {
    const view = spot(prize.x, prize.z);
    chip.style.left = `${view.left}%`;
    chip.style.top = `${view.floorTop}%`;
    chip.style.zIndex = String(20 + Math.round(prize.z * 2));
    chip.style.setProperty("--scale", view.prizeScale.toFixed(3));
  }

  function paint(): void {
    const view = spot(clawX, clawZ);
    trolley.style.left = `${view.left}%`;
    trolley.style.top = `${view.gantryTop}%`;
    trolley.style.transform = `translateX(-50%) scale(${view.clawScale.toFixed(3)})`;
    trolley.style.zIndex = String(21 + Math.round(clawZ * 2));
    shadow.style.left = `${view.left}%`;
    shadow.style.top = `${view.floorTop}%`;
    shadow.style.transform = `translate(-50%, -50%) scale(${view.prizeScale.toFixed(3)})`;
    shadow.style.zIndex = String(19 + Math.round(clawZ * 2));
    crossbar.style.left = `${CABINET.center - view.span / 2}%`;
    crossbar.style.width = `${view.span}%`;
    crossbar.style.top = `${view.gantryTop}%`;
    machine.setAttribute("data-claw-x", String(clawX));
    machine.setAttribute("data-claw-z", String(clawZ));
  }

  function paintTimer(left: number): void {
    const shown = String(left);
    num.textContent = shown;
    timer.setAttribute("data-timer", shown);
    timer.setAttribute("aria-label", left === 1 ? "1 second left" : `${left} seconds left`);
    timer.classList.toggle("soon", left <= 5);
    if (fill instanceof HTMLElement) fill.style.width = `${(left / 20) * 100}%`;
  }

  function setStick(stick: Stick): void {
    joy.setAttribute("data-stick", stick);
  }

  function swayOnce(): void {
    if (reduced || dragging) return;
    trolley.classList.remove("sway");
    trolley.getBoundingClientRect();
    trolley.classList.add("sway");
  }

  function nudgeAxis(axis: Axis, direction: -1 | 1): void {
    if (busy || stopped) return;
    if (axis === "x") clawX = moveClaw(clawX, direction);
    else clawZ = moveDepth(clawZ, direction);
    paint();
    swayOnce();
  }

  function clearHold(): void {
    if (holdTimer) window.clearInterval(holdTimer);
    holdTimer = 0;
    holding = false;
  }

  function endHold(): void {
    clearHold();
    if (!dragging) setStick("center");
  }

  function startHold(axis: Axis, direction: -1 | 1, stick: Stick): void {
    if (busy || stopped) return;
    suppressClick = true;
    holding = true;
    setStick(stick);
    nudgeAxis(axis, direction);
    clearHold();
    holding = true;
    holdTimer = window.setInterval(() => nudgeAxis(axis, direction), 170);
  }

  function pad(label: string, aria: string, axis: Axis, direction: -1 | 1, stick: Stick): HTMLButtonElement {
    const button = el("button", {
      type: "button",
      class: "claw-pad",
      "aria-label": aria,
    }, [label]);
    button.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      startHold(axis, direction, stick);
    });
    button.addEventListener("pointerup", endHold);
    button.addEventListener("pointerleave", endHold);
    button.addEventListener("pointercancel", endHold);
    button.addEventListener("click", () => {
      if (suppressClick) {
        suppressClick = false;
        return;
      }
      setStick(stick);
      nudgeAxis(axis, direction);
      later(() => {
        if (!holding && !dragging) setStick("center");
      }, 160);
    });
    return button;
  }

  function steerTo(clientX: number, clientY: number): void {
    if (busy || stopped) return;
    const rect = field.getBoundingClientRect();
    if (!(rect.width > 0) || !(rect.height > 0)) return;
    const next = clawFromGlass(((clientX - rect.left) / rect.width) * 100, ((clientY - rect.top) / rect.height) * 100);
    const dx = next.x - clawX;
    const dz = next.z - clawZ;
    clawX = next.x;
    clawZ = next.z;
    paint();
    if (Math.abs(dx) < 1 && Math.abs(dz) < 1) return;
    if (Math.abs(dx) >= Math.abs(dz)) setStick(dx < 0 ? "left" : "right");
    else setStick(dz < 0 ? "up" : "down");
  }

  function onPointerDown(event: PointerEvent): void {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    event.preventDefault();
    dragging = true;
    trolley.classList.add("gliding");
    field.setPointerCapture?.(event.pointerId);
    steerTo(event.clientX, event.clientY);
  }

  function onPointerMove(event: PointerEvent): void {
    if (!dragging) return;
    steerTo(event.clientX, event.clientY);
  }

  function onPointerUp(): void {
    dragging = false;
    trolley.classList.remove("gliding");
    if (!holding) setStick("center");
  }

  function onKey(event: KeyboardEvent): void {
    if (busy || stopped) return;
    const key = event.key;
    if (key === "ArrowLeft" || key === "ArrowRight" || key === "ArrowUp" || key === "ArrowDown") {
      event.preventDefault();
      if (key === "ArrowLeft") {
        setStick("left");
        nudgeAxis("x", -1);
      } else if (key === "ArrowRight") {
        setStick("right");
        nudgeAxis("x", 1);
      } else if (key === "ArrowUp") {
        setStick("up");
        nudgeAxis("z", -1);
      } else {
        setStick("down");
        nudgeAxis("z", 1);
      }
      later(() => {
        if (!holding && !dragging) setStick("center");
      }, 140);
      return;
    }
    if (key === " " || key === "Enter") {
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
    for (const button of pads) button.disabled = true;
    if (opts.instant || reduced) {
      finish(result);
      return;
    }
    playArcade("drop");
    if (result.kind === "pity") {
      clawX = result.clawX;
      clawZ = result.clawZ;
      paint();
    }
    const view = spot(clawX, clawZ);
    const glassH = field.getBoundingClientRect().height || 320;
    const travel = ((view.floorTop - view.gantryTop) / 100) * glassH;
    const dropPx = Math.max(12, (travel - 18) / view.clawScale - 106);
    trolley.style.setProperty("--drop", String(Math.round(dropPx)));
    const chip = result.prizeId ? pile.querySelector(`[data-prize="${cssEscape(result.prizeId)}"]`) : null;
    later(() => {
      trolley.classList.add("down");
      later(() => {
        trolley.classList.add("shut");
        playArcade("grip");
        if (result.kind === "slip" && chip instanceof HTMLElement) chip.classList.add("wiggle");
        if (result.won && chip instanceof HTMLElement) {
          chip.classList.add("in-claw");
          chip.style.left = "50%";
          chip.style.top = "42%";
          chip.style.zIndex = "1";
          head.prepend(chip);
        }
        later(() => {
          if (!result.won) trolley.classList.remove("shut");
          trolley.classList.remove("down");
          trolley.classList.add("up");
          playArcade(result.won ? "win" : "miss");
          later(() => finish(result), 720);
        }, result.won ? 640 : 280);
      }, 640);
    }, result.kind === "pity" ? 220 : 40);
  }

  function drop(): void {
    if (busy || stopped) return;
    busy = true;
    clearHold();
    setStick("center");
    trolley.classList.remove("gliding");
    cancelTick();
    const result = decideGrab({
      clawX,
      clawZ,
      prizes,
      consecutiveMisses: opts.consecutiveMisses,
      random: opts.random,
    });
    play(result);
  }

  function stop(): void {
    stopped = true;
    clearHold();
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
    const glow = prizeGlows(prize);
    const card = el("div", {
      class: glow ? "prize-card shiny" : "prize-card",
      "data-prize-id": id,
    }, [
      prizeArt(id),
      el("p", { class: "prize-name" }, [prize.name]),
      el("p", { class: glow ? "prize-rarity shiny" : "prize-rarity" }, [rarityLabel(prize.rarity)]),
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
      prize ? el("p", { class: prizeGlows(prize) ? "prize-rarity shiny" : "prize-rarity" }, [rarityLabel(prize.rarity)]) : null,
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
  root.setAttribute("viewBox", "0 0 80 72");
  root.setAttribute("class", "claw-rig");
  root.setAttribute("aria-hidden", "true");
  root.innerHTML = [
    '<rect class="housing" x="22" y="0" width="36" height="20" rx="4"/>',
    '<rect class="band" x="22" y="13" width="36" height="5"/>',
    '<circle class="bolt" cx="40" cy="8" r="3"/>',
    '<g class="prong left">',
    '<path d="M33 18 C20 30 16 46 24 60"/>',
    '<circle class="tip" cx="24" cy="60" r="3.4"/>',
    "</g>",
    '<g class="prong mid">',
    '<path d="M40 18 V58"/>',
    '<circle class="tip" cx="40" cy="60" r="3"/>',
    "</g>",
    '<g class="prong right">',
    '<path d="M47 18 C60 30 64 46 56 60"/>',
    '<circle class="tip" cx="56" cy="60" r="3.4"/>',
    "</g>",
  ].join("");
  return root;
}

function railSvg(): SVGSVGElement {
  const ns = "http://www.w3.org/2000/svg";
  const root = document.createElementNS(ns, "svg");
  root.setAttribute("class", "claw-rails");
  root.setAttribute("viewBox", "0 0 100 100");
  root.setAttribute("preserveAspectRatio", "none");
  root.setAttribute("aria-hidden", "true");
  root.innerHTML = [
    '<line x1="27" y1="5" x2="63" y2="5"/>',
    '<line x1="27" y1="5" x2="3" y2="29"/>',
    '<line x1="63" y1="5" x2="87" y2="29"/>',
  ].join("");
  return root;
}

function cssEscape(value: string): string {
  if (typeof CSS !== "undefined" && typeof CSS.escape === "function") return CSS.escape(value);
  return value.replace(/[^a-z0-9_-]/gi, "");
}

type ArcadeCue = "drop" | "grip" | "win" | "miss";

let audio: AudioContext | null = null;

/** Short sounds made on this device. No files, and nothing is recorded. */
function playArcade(cue: ArcadeCue): void {
  if (typeof window === "undefined") return;
  const Ctx = window.AudioContext
    ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return;
  const notes = cue === "win"
    ? [{ freq: 523, ms: 90 }, { freq: 659, ms: 90 }, { freq: 784, ms: 160 }]
    : cue === "grip"
      ? [{ freq: 180, ms: 40 }, { freq: 120, ms: 50 }]
      : cue === "miss"
        ? [{ freq: 150, ms: 120 }]
        : [{ freq: 240, ms: 90 }, { freq: 110, ms: 140 }];
  try {
    if (!audio || audio.state === "closed") audio = new Ctx();
    void audio.resume();
    let time = audio.currentTime + 0.01;
    for (const note of notes) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = cue === "win" ? "sine" : "triangle";
      osc.frequency.setValueAtTime(note.freq, time);
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.exponentialRampToValueAtTime(0.04, time + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + note.ms / 1000);
      osc.connect(gain);
      gain.connect(audio.destination);
      osc.start(time);
      osc.stop(time + note.ms / 1000 + 0.03);
      time += note.ms / 1000;
    }
  } catch {
    /* This device has no working sound. The claw still works. */
  }
}
