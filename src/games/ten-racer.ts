import { loadGameProgress, saveHereProgress } from "./api";
import { carMarkup, paintHex, playBoost, playHorn, type CarLook } from "./ten-racer-car";
import { drawRaceFrame } from "./ten-racer-scene";
import {
  COUNTDOWN_S,
  countdownCue,
  countdownSay,
  createRace,
  finishLine,
  placeName,
  placeTag,
  raceBonus,
  stepRace,
  TRACK_METERS,
  type RaceWorld,
} from "./ten-racer-race";
import {
  GARAGE,
  PERF_MAX,
  PERF_STATS,
  RACE_LENGTH,
  SLOTS,
  TRACKS,
  awardCoins,
  buildRace,
  buyPerf,
  buyUpgrade,
  coinDelta,
  findUpgrade,
  grantCoins,
  isTrackOpen,
  parseRacerState,
  perfCost,
  progressPayload,
  recordRace,
  spokenOutcome,
  type Bond,
  type Choice,
  type FrameModel,
  type LevelId,
  type PerfStat,
  type Question,
  type RacerState,
  type Slot,
} from "./ten-racer-logic";
import { el } from "./dom";
import { prepareSpeech, speak, speakButton, stopSpeaking } from "./speech";
import { actionRow, backToPlayroom, feedbackBox, primaryButton, textButton } from "./widgets";

const GAME_ID = "ten-racer";

const SLOT_LABEL: Record<Slot, string> = {
  paint: "Paint",
  wheels: "Wheels",
  spoiler: "Spoiler",
  sticker: "Stickers",
  flame: "Flame trail",
  horn: "Horn",
};

const STAT_LABEL: Record<PerfStat, string> = {
  speed: "Speed",
  torque: "Torque",
  shocks: "Shocks",
};

const STAT_BLURB: Record<PerfStat, string> = {
  speed: "Go faster",
  torque: "Start faster",
  shocks: "Smoother on bumps",
};

type Ask = {
  name: "ask";
  index: number;
  misses: number;
  solved: boolean;
  firstTry: boolean;
  missed: string[];
};
type Finish = {
  name: "finish";
  firstTry: number;
  trophy: boolean;
  earnedCoins: number;
  already: boolean;
  place: number;
  bonus: number;
};
type Phase = { name: "loading" } | { name: "map" } | { name: "garage" } | { name: "race" } | Ask | Finish;

type Pad = { left: boolean; right: boolean; boost: boolean };

export function tenRacerPage(opts: { onExit: () => void; random?: () => number }): HTMLElement {
  const host = el("section", { class: "stack race-game" });
  const live = el("p", { class: "sr-only", role: "status", "aria-live": "polite" });
  const stage = el("div", { class: "stack" });
  const random = opts.random ?? Math.random;

  let state: RacerState = parseRacerState(null);
  let problem = "";
  let saveNote = "";
  let phase: Phase = { name: "loading" };
  let playing: LevelId = "teen-numbers";
  let race: Question[] = [];
  let firstTries = 0;
  let raceCoins = 0;
  let alive = true;
  let world: RaceWorld | null = null;
  let raf = 0;
  let lastTick = 0;
  let saidCue = "";
  let bonusPaid = false;
  let celebrate = 0;
  let result: Finish | null = null;
  const pad: Pad = { left: false, right: false, boost: false };
  let boostWas = false;
  const intro = "Ten Racer. Pick a track. Correct answers earn points for the garage. There is no timer.";

  const exit = () => {
    alive = false;
    stopLoop();
    document.documentElement.classList.remove("play-lock");
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("keyup", onKey);
    stopSpeaking();
    opts.onExit();
  };

  prepareSpeech();
  host.append(backToPlayroom(exit), live, stage);
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", onKey);

  function say(text: string): void {
    live.textContent = "";
    queueMicrotask(() => {
      if (!alive) return;
      live.textContent = text;
    });
  }

  function draw(line?: string): void {
    stopSpeaking();
    host.classList.toggle("race-wide", phase.name === "race");
    document.documentElement.classList.toggle("play-lock", phase.name === "race");
    stage.replaceChildren(view());
    if (!line) return;
    say(line);
    speak(line, 0.88);
  }

  let saveTail: Promise<void> = Promise.resolve();

  function persist(): void {
    const snapshot = state;
    saveTail = saveTail.catch(() => undefined).then(async () => {
      try {
        const payload = progressPayload(snapshot);
        await saveHereProgress(GAME_ID, {
          level: payload.level,
          score: payload.score,
          badges: payload.badges,
          state: JSON.parse(JSON.stringify(payload.state)) as Record<string, unknown>,
        });
        saveNote = "Saved";
      } catch {
        saveNote = "Not saved yet. Play another round on this page to try again.";
      }
      const note = stage.querySelector(".save-note");
      if (note) note.textContent = saveNote;
    });
  }

  function startRace(level: LevelId): void {
    if (!isTrackOpen(state, level)) return;
    stopLoop();
    playing = level;
    race = buildRace(level, random);
    firstTries = 0;
    raceCoins = 0;
    result = null;
    phase = { name: "ask", index: 0, misses: 0, solved: false, firstTry: false, missed: [] };
    draw(race[0]?.say);
  }

  function onPick(choiceId: string): void {
    if (phase.name !== "ask" || phase.solved) return;
    const question = race[phase.index];
    if (!question) return;
    if (choiceId === question.answerId) {
      const firstTry = phase.misses === 0;
      const outcome = firstTry ? "first" : "retry";
      state = awardCoins(state, outcome);
      if (firstTry) {
        firstTries += 1;
        playHorn(state.car.horn);
      }
      raceCoins += coinDelta(outcome);
      phase = { ...phase, solved: true, firstTry };
      persist();
      draw(spokenOutcome(question, outcome));
      return;
    }
    phase = { ...phase, misses: phase.misses + 1, missed: phase.missed.includes(choiceId) ? phase.missed : [...phase.missed, choiceId] };
    draw(question.hintSay);
  }

  function goNext(): void {
    if (phase.name !== "ask" || !phase.solved) return;
    const last = phase.index + 1 >= race.length;
    if (!last) {
      phase = { name: "ask", index: phase.index + 1, misses: 0, solved: false, firstTry: false, missed: [] };
      draw(race[phase.index]?.say);
      return;
    }
    beginDrive();
  }

  function beginDrive(): void {
    const had = state.trophies.includes(playing);
    state = recordRace(state, playing, firstTries);
    const trophy = !had && state.trophies.includes(playing);
    result = { name: "finish", firstTry: firstTries, trophy, earnedCoins: raceCoins, already: had, place: 4, bonus: 0 };
    phase = { name: "race" };
    bonusPaid = false;
    celebrate = 0;
    boostWas = false;
    persist();
    world = createRace(state.perf, state.car, Math.floor(random() * 1_000_000_000), COUNTDOWN_S);
    mountRace();
  }

  function onBuy(slot: Slot, itemId: string): void {
    const item = findUpgrade(slot, itemId);
    const bought = buyUpgrade(state, slot, itemId);
    if (!bought.ok || !item) {
      const cost = item?.cost ?? 0;
      draw(item ? `You need ${cost} points. You have ${state.coins}.` : "That upgrade is not in the garage.");
      return;
    }
    state = bought.state;
    if (bought.reason !== "kept") persist();
    if (slot === "horn" && bought.reason !== "kept") playHorn(itemId);
    const line = bought.reason === "kept"
      ? `${item.name} is already on your car.`
      : `${item.name} is on your car.`;
    draw(line);
  }

  function onPerf(stat: PerfStat): void {
    const bought = buyPerf(state, stat);
    if (!bought.ok) {
      const cost = perfCost(state.perf[stat]);
      const line = bought.reason === "max" || cost == null
        ? `${STAT_LABEL[stat]} is as high as it goes.`
        : `You need ${cost} points. You have ${state.coins}.`;
      draw(line);
      return;
    }
    state = bought.state;
    persist();
    draw(`${STAT_LABEL[stat]} is level ${state.perf[stat]}. Your car is better.`);
  }

  function view(): HTMLElement {
    if (phase.name === "loading") {
      return el("section", { class: "stack" }, [
        el("h1", {}, ["Ten Racer"]),
        el("p", { class: "lede" }, ["Opening your game…"]),
      ]);
    }
    if (phase.name === "map") return mapView();
    if (phase.name === "garage") return garageView();
    if (phase.name === "finish" && result) return finishView(result);
    if (phase.name === "race") return el("section", { "data-race-phase": "race" });
    if (phase.name === "ask") return questionView(phase);
    return mapView();
  }

  function mapView(): HTMLElement {
    return el("section", { class: "stack", "data-race-phase": "map" }, [
      raceBar("Pick a track"),
      problem ? el("p", { class: "note", role: "status" }, [problem]) : null,
      el("div", { class: "card race-card" }, [
        el("p", { class: "kicker" }, ["Your car"]),
        carStage(true),
        el("p", { class: "lede" }, ["8 questions. No timer. Then a race. Get 7 or more on two races to win that track's trophy."]),
        speakButton("Hear it again", intro, { className: "primary race-hear", rate: 0.88 }),
        primaryButton("Garage", () => {
          phase = { name: "garage" };
          draw("Garage. Spend points on your car.");
        }),
      ]),
      el("div", { class: "race-levels" }, TRACKS.map(trackButton)),
      el("p", { class: "quiet save-note" }, [saveNote]),
    ]);
  }

  function trackButton(track: (typeof TRACKS)[number], index: number): HTMLButtonElement {
    const open = isTrackOpen(state, track.id);
    const trophy = state.trophies.includes(track.id);
    return el("button", {
      type: "button",
      class: open ? "race-level" : "race-level locked",
      disabled: !open,
      "data-track": track.id,
      "aria-label": open ? `${track.title}. ${track.blurb}` : `${track.title}, not open yet`,
      click: open ? () => startRace(track.id) : undefined,
    }, [
      el("span", { class: "race-level-mark", "aria-hidden": "true" }, [open ? String(index + 1) : "🔒"]),
      el("span", { class: "race-level-copy" }, [
        el("span", { class: "race-level-title" }, [track.title]),
        el("span", { class: "race-level-blurb" }, [track.blurb]),
      ]),
      trophy ? el("span", { class: "race-level-trophy" }, ["Trophy"]) : null,
    ]);
  }

  function garageView(): HTMLElement {
    return el("section", { class: "stack", "data-race-phase": "garage" }, [
      raceBar("Garage"),
      el("div", { class: "card race-card" }, [
        el("h2", {}, ["Your car"]),
        carStage(state.car.flame !== "off"),
        primaryButton("Try horn", () => playHorn(state.car.horn)),
        perfBlock(),
        el("h3", { class: "garage-look" }, ["Look"]),
        ...SLOTS.map(slotSection),
        actionRow([
          primaryButton("Tracks", () => {
            phase = { name: "map" };
            draw();
          }),
        ]),
      ]),
      el("p", { class: "quiet save-note" }, [saveNote]),
    ]);
  }

  function perfBlock(): HTMLElement {
    return el("div", { class: "perf-block" }, [
      el("h3", {}, ["Make it faster"]),
      el("p", { class: "garage-note" }, ["Orange is now. Yellow is the next level."]),
      statPreview(),
      rollPreview(),
      el("div", { class: "garage-grid" }, PERF_STATS.map(perfButton)),
    ]);
  }

  function statPreview(): HTMLElement {
    const box = el("div", { class: "stat-preview" });
    for (const stat of PERF_STATS) {
      const now = state.perf[stat];
      const next = Math.min(PERF_MAX, now + (now >= PERF_MAX ? 0 : 1));
      box.append(el("div", { class: "stat-row" }, [
        el("span", { class: "stat-name" }, [STAT_LABEL[stat]]),
        el("span", { class: "bar", style: `--now:${(now / PERF_MAX) * 100}%;--next:${(next / PERF_MAX) * 100}%` }, [
          el("span", { class: "bar-next" }),
          el("span", { class: "bar-now" }),
        ]),
      ]));
    }
    return box;
  }

  function rollPreview(): HTMLElement {
    const now = rollSeconds(state.perf.speed);
    const nextLevel = Math.min(PERF_MAX, state.perf.speed + 1);
    const next = rollSeconds(nextLevel);
    return el("div", { class: "roll-preview" }, [
      rollLane("Now", now),
      rollLane(state.perf.speed >= PERF_MAX ? "Max" : "Next", next),
    ]);
  }

  function rollLane(label: string, seconds: number): HTMLElement {
    return el("div", { class: "roll-lane" }, [
      el("span", { class: "roll-label" }, [label]),
      el("div", { class: "roll-road", style: `--roll:${seconds}s` }, [
        el("span", { class: "roll-car", style: `background:${paintHex(state.car.paint)}`, "aria-hidden": "true" }),
      ]),
    ]);
  }

  function perfButton(stat: PerfStat): HTMLButtonElement {
    const level = state.perf[stat];
    const cost = perfCost(level);
    const maxed = cost == null;
    const next = Math.min(PERF_MAX, level + 1);
    const price = maxed ? "Max" : `${level} → ${next} · ${cost} points`;
    return el("button", {
      type: "button",
      class: maxed ? "garage-item perf maxed" : "garage-item perf",
      "data-perf": stat,
      disabled: maxed,
      "aria-label": `${STAT_LABEL[stat]}. ${price}. ${STAT_BLURB[stat]}`,
      click: () => onPerf(stat),
    }, [
      el("span", { class: "garage-name" }, [STAT_LABEL[stat]]),
      pips(level, maxed ? level : next),
      el("span", { class: "garage-cost" }, [price]),
      el("span", { class: "garage-note" }, [STAT_BLURB[stat]]),
    ]);
  }

  function slotSection(slot: Slot): HTMLElement {
    return el("div", { class: "garage-slot" }, [
      el("h3", {}, [SLOT_LABEL[slot]]),
      el("div", { class: "garage-grid", role: "group", "aria-label": SLOT_LABEL[slot] }, GARAGE[slot].map((item) => {
        const owned = state.owned[slot].includes(item.id);
        const equipped = state.car[slot] === item.id;
        const cost = equipped ? "On your car" : owned ? "Yours" : item.cost === 0 ? "Free" : `${item.cost} points`;
        return el("button", {
          type: "button",
          class: equipped ? "garage-item on" : "garage-item",
          "data-item": `${slot}:${item.id}`,
          "aria-pressed": equipped ? "true" : "false",
          "aria-label": `${item.name}. ${cost}`,
          click: () => onBuy(slot, item.id),
        }, [
          lookSwatch(slot, item.id),
          el("span", { class: "garage-name" }, [item.name]),
          el("span", { class: "garage-cost" }, [cost]),
        ]);
      })),
    ]);
  }

  function questionView(part: Ask): HTMLElement {
    const question = race[part.index];
    if (!question) return mapView();
    const track = TRACKS.find((item) => item.id === playing);
    const reveal = part.solved || part.misses > 0;
    const place = part.index + (part.solved ? 1 : 0);
    return el("section", { class: "stack", "data-race-phase": "ask" }, [
      raceBar(`${track?.title ?? "Race"} · ${part.index + 1} of ${race.length}`),
      questionDots(part.index, part.solved),
      trackScene(place, part.solved && part.firstTry),
      el("div", { class: "card race-card" }, [
        el("h2", { class: "race-caption" }, [question.caption]),
        question.equation
          ? el("p", { class: "race-eq" }, [question.equation])
          : null,
        el("p", { class: question.kind === "word" ? "race-story" : "lede" }, [question.prompt]),
        framesView(reveal && question.hintFrames ? question.hintFrames : question.frames),
        bondView(reveal && question.hintBond ? question.hintBond : question.bond),
        speakButton("Hear it again", question.say, { className: "primary race-hear", rate: 0.86 }),
        choiceRow(question, part, onPick),
        feedbackBox(part.solved
          ? { tone: "good", text: part.firstTry ? "Yes! Boost!" : "Yes!" }
          : part.misses > 0
            ? { tone: "try", text: "Not yet. Try again." }
            : null),
        reveal ? el("p", { class: "hint" }, [question.hint]) : null,
        actionRow([
          part.solved ? primaryButton(part.index + 1 >= race.length ? "Race!" : "Next", goNext) : null,
          textButton("Tracks", () => {
            phase = { name: "map" };
            draw();
          }),
        ]),
      ]),
      el("p", { class: "quiet save-note" }, [saveNote]),
    ]);
  }

  function finishView(part: Finish): HTMLElement {
    const track = TRACKS.find((item) => item.id === playing);
    const index = TRACKS.findIndex((item) => item.id === playing);
    const next = TRACKS[index + 1];
    const nextOpen = next ? isTrackOpen(state, next.id) : false;
    const line = finishLine(part.place, part.bonus);
    return el("section", { class: "stack", "data-race-phase": "finish" }, [
      raceBar("Finish"),
      el("div", { class: "finish-hero" }, [
        confetti(),
        el("p", { class: "place-banner" }, [placeTag(part.place)]),
        el("p", { class: "lede" }, [part.place <= 1 ? "You won!" : "Great race!"]),
      ]),
      el("div", { class: "card race-card" }, [
        el("p", { class: "story-emoji", "aria-hidden": "true" }, [part.trophy ? "🏆" : "🏎️"]),
        el("h2", { class: "race-caption" }, [part.trophy ? "Trophy!" : `${placeName(part.place)} place`]),
        el("p", { class: "lede" }, [`Bonus: ${part.bonus} points.`]),
        el("p", { class: "lede" }, [`You got ${part.firstTry} of ${RACE_LENGTH} on the first try.`]),
        el("p", { class: "lede" }, [`You earned ${part.earnedCoins} points on the questions.`]),
        speakButton("Hear it again", line, { className: "primary race-hear", rate: 0.88 }),
        part.trophy ? el("p", { class: "story-badge" }, [`New trophy: ${track?.badge ?? "Trophy"}`]) : null,
        !part.trophy && !part.already
          ? el("p", {}, ["Get 7 or more on two races for the trophy."])
          : null,
        part.already && !part.trophy ? el("p", {}, ["You already have this trophy."]) : null,
        nextOpen && next ? el("p", {}, [`Next track: ${next.title}`]) : null,
        actionRow([
          nextOpen && next ? primaryButton("Next track", () => startRace(next.id)) : null,
          primaryButton("Race again", () => startRace(playing)),
          textButton("Garage", () => {
            phase = { name: "garage" };
            draw("Garage. Spend points on your car.");
          }),
          textButton("Tracks", () => {
            phase = { name: "map" };
            draw();
          }),
        ]),
      ]),
      el("p", { class: "quiet save-note" }, [saveNote]),
    ]);
  }

  function mountRace(): void {
    stopSpeaking();
    stopLoop();
    saidCue = "";
    host.classList.toggle("race-wide", true);
    document.documentElement.classList.add("play-lock");
    const canvas = el("canvas", { class: "race-canvas", width: "640", height: "360" });
    const countEl = el("p", { class: "race-count", "data-race-countdown": "3" }, [
      el("span", { class: "race-count-num" }, ["3"]),
    ]);
    const placeEl = el("p", { class: "race-place", "data-race-place": "4th" }, ["4th"]);
    const meter = el("span", { "data-race-meter": "0" });
    const left = padButton(pad, "left", "Steer left", "◀", "Left");
    const right = padButton(pad, "right", "Steer right", "▶", "Right");
    const boost = padButton(pad, "boost", "Boost", "★", "Boost");
    boost.classList.add("primary", "pad-boost");
    const screen = el("section", { class: "stack", "data-race-phase": "race" }, [
      raceBar("Race"),
      el("div", { class: "race-stage" }, [canvas, countEl]),
      el("div", { class: "race-hud" }, [
        placeEl,
        el("div", { class: "race-meter", "aria-hidden": "true" }, [meter]),
      ]),
      el("p", { class: "race-help" }, ["Your car drives. Tap Left, Right, or Boost."]),
      el("div", { class: "race-pad" }, [left, boost, right]),
      textButton("Tracks", () => {
        phase = { name: "map" };
        draw();
      }),
      el("p", { class: "quiet save-note" }, [saveNote]),
    ]);
    stage.replaceChildren(screen);
    say("Three");
    speak("Three", 0.9);
    saidCue = "Three";
    lastTick = 0;
    if (typeof window.requestAnimationFrame === "function") {
      raf = window.requestAnimationFrame((stamp) => tick(stamp, canvas, countEl, placeEl, meter));
    }
  }

  function tick(stamp: number, canvas: HTMLCanvasElement, countEl: HTMLElement, placeEl: HTMLElement, meter: HTMLElement): void {
    if (!alive || phase.name !== "race" || !world) return;
    const dt = lastTick ? Math.min(0.05, (stamp - lastTick) / 1000) : 0.016;
    lastTick = stamp;
    world = stepRace(world, dt, pad);
    const you = world.drivers.find((driver) => driver.id === "you");
    if (you && you.boostLeft > 0 && !boostWas) playBoost();
    boostWas = (you?.boostLeft ?? 0) > 0;
    paintBoard(canvas, world.phase === "done" ? world.time + celebrate : world.time);
    paintHud(countEl, placeEl, meter);
    if (world.phase === "done") {
      if (!bonusPaid && result) {
        bonusPaid = true;
        const bonus = raceBonus(world.place);
        state = grantCoins(state, bonus);
        result = { ...result, place: world.place, bonus };
        persist();
        refreshPoints();
        const line = finishLine(world.place, bonus);
        say(line);
        speak(line, 0.9);
      }
      celebrate += dt;
      if (celebrate > 2.2 && result) {
        stopLoop();
        pad.left = false;
        pad.right = false;
        pad.boost = false;
        phase = result;
        draw();
        return;
      }
    }
    raf = window.requestAnimationFrame((next) => tick(next, canvas, countEl, placeEl, meter));
  }

  function paintBoard(canvas: HTMLCanvasElement, clock: number): void {
    if (!world) return;
    const w = canvas.clientWidth || 640;
    const h = canvas.clientHeight || 360;
    const dpr = Math.min(1.75, window.devicePixelRatio || 1);
    const bw = Math.max(1, Math.round(w * dpr));
    const bh = Math.max(1, Math.round(h * dpr));
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    try {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawRaceFrame(ctx, world, w, h, clock, { perf: state.perf, reducedMotion: prefersStill() });
    } catch {
      /* This canvas can't draw. Steering still works. */
    }
  }

  function paintHud(countEl: HTMLElement, placeEl: HTMLElement, meter: HTMLElement): void {
    if (!world) return;
    const you = world.drivers.find((driver) => driver.id === "you");
    const cue = world.phase === "done" ? placeTag(world.place) : countdownCue(world.countdown);
    const cueNode = countEl.querySelector(".race-count-num") ?? countEl;
    if (cueNode.textContent !== cue) {
      cueNode.textContent = cue;
      const line = countdownSay(cue);
      if (line && line !== saidCue) {
        saidCue = line;
        say(line);
        speak(line, 0.9);
      }
    }
    const tag = placeTag(world.place);
    if (placeEl.textContent !== tag) {
      placeEl.textContent = tag;
      placeEl.setAttribute("aria-label", `${placeName(world.place)} place`);
    }
    const pct = Math.min(100, ((you?.distance ?? 0) / TRACK_METERS) * 100);
    meter.style.width = `${pct}%`;
  }

  function refreshPoints(): void {
    const stars = stage.querySelector(".game-stars");
    if (!stars) return;
    stars.textContent = `Points ${state.coins}`;
    stars.setAttribute("aria-label", `${state.coins} points`);
  }

  function stopLoop(): void {
    if (raf && typeof window.cancelAnimationFrame === "function") window.cancelAnimationFrame(raf);
    raf = 0;
  }

  function onKey(event: KeyboardEvent): void {
    if (!alive || phase.name !== "race") return;
    const down = event.type === "keydown";
    if (event.key === "ArrowLeft" || event.key === "a" || event.key === "A") {
      pad.left = down;
      event.preventDefault();
    } else if (event.key === "ArrowRight" || event.key === "d" || event.key === "D") {
      pad.right = down;
      event.preventDefault();
    } else if (event.key === " " || event.key === "ArrowUp") {
      pad.boost = down;
      event.preventDefault();
    }
  }

  function raceBar(step: string): HTMLElement {
    return el("div", { class: "game-bar" }, [
      el("div", { class: "game-bar-copy" }, [
        el("h1", {}, ["Ten Racer"]),
        el("p", { class: "game-step" }, [step]),
      ]),
      el("p", { class: "game-stars", "aria-label": `${state.coins} points` }, [`Points ${state.coins}`]),
    ]);
  }

  function carStage(showFlame: boolean): HTMLElement {
    const look = carLook();
    const box = el("div", {
      class: "car-stage",
      "data-speed": String(look.speed),
      "data-torque": String(look.torque),
      "data-shocks": String(look.shocks),
    });
    const art = el("div", { class: "stage-car" });
    art.innerHTML = carMarkup(state.car, showFlame, look);
    const reflect = el("div", { class: "stage-reflect", "aria-hidden": "true" });
    reflect.innerHTML = carMarkup(state.car, false, look);
    box.append(
      el("div", { class: "stage-hill", "aria-hidden": "true" }),
      el("div", { class: "stage-road", "aria-hidden": "true" }),
      art,
      reflect,
    );
    return box;
  }

  function carLook(): CarLook {
    return { speed: state.perf.speed, torque: state.perf.torque, shocks: state.perf.shocks };
  }

  function trackScene(place: number, boost: boolean): HTMLElement {
    const scene = el("div", { class: "race-scene", "aria-hidden": "true" });
    const car = el("div", {
      class: boost ? "race-car boost" : "race-car",
      "data-place": String(place),
    });
    const travel = (place / RACE_LENGTH) * 68;
    car.style.left = `${travel}%`;
    car.innerHTML = carMarkup(state.car, boost && state.car.flame !== "off", carLook());
    scene.append(
      el("span", { class: "scene-cloud a", "aria-hidden": "true" }),
      el("span", { class: "scene-cloud b", "aria-hidden": "true" }),
      el("span", { class: "scene-hill", "aria-hidden": "true" }),
      el("span", { class: "scene-tree left", "aria-hidden": "true" }),
      el("span", { class: "scene-tree right", "aria-hidden": "true" }),
      el("div", { class: "race-road" }),
      car,
      el("span", { class: "race-flag" }, ["🏁"]),
    );
    return scene;
  }

  void loadGameProgress(GAME_ID).then((saved) => {
    if (!alive) return;
    state = parseRacerState(saved?.state ?? null);
    phase = { name: "map" };
    draw(intro);
  }).catch(() => {
    if (!alive) return;
    problem = "Couldn't load saved progress. You can still play.";
    state = parseRacerState(null);
    phase = { name: "map" };
    draw(intro);
  });

  return host;
}

function framesView(frames: FrameModel[] | undefined): HTMLElement | null {
  if (!frames?.length) return null;
  const row = el("div", { class: "ten-frames" });
  for (const frame of frames) row.append(tenFrame(frame));
  return row;
}

function tenFrame(frame: FrameModel): HTMLElement {
  const dots = frame.filled === 1 ? "1 dot" : `${frame.filled} dots`;
  const box = el("div", { class: "ten-frame", role: "img", "aria-label": `Ten-frame with ${dots}` });
  const arrive = Math.max(0, Math.min(frame.filled, frame.arrive ?? 0));
  for (let i = 0; i < 10; i += 1) {
    const on = i < frame.filled;
    const arriving = on && i >= frame.filled - arrive;
    box.append(el("span", { class: arriving ? "dot on arrive" : on ? "dot on" : "dot" }));
  }
  return box;
}

function bondView(bond: Bond | undefined): HTMLElement | null {
  if (!bond) return null;
  const text = (place: Bond["hide"], value: number): string => (bond.hide === place ? "?" : String(value));
  const whole = text("whole", bond.whole);
  const left = text("left", bond.left);
  const right = text("right", bond.right);
  const circle = (value: string, className: string) => el("div", { class: value === "?" ? `${className} missing` : className }, [value]);
  return el("div", {
    class: "bond",
    role: "img",
    "aria-label": `Number bond. Whole ${whole}. Parts ${left} and ${right}.`,
  }, [
    circle(whole, "bond-whole"),
    el("div", { class: "bond-stem", "aria-hidden": "true" }),
    el("div", { class: "bond-parts" }, [
      circle(left, "bond-part"),
      circle(right, "bond-part"),
    ]),
  ]);
}

function choiceRow(question: Question, part: Ask, onPick: (id: string) => void): HTMLElement {
  const group = el("div", { class: "race-choices", role: "group", "aria-label": "Answers" });
  for (const choice of question.choices) {
    group.append(choiceButton(question, choice, part, onPick));
  }
  return group;
}

function choiceButton(question: Question, choice: Choice, part: Ask, onPick: (id: string) => void): HTMLButtonElement {
  const right = part.solved && choice.id === question.answerId;
  const miss = part.missed.includes(choice.id);
  const symbol = choice.id === "plus" ? "+" : choice.id === "minus" ? "−" : "";
  return el("button", {
    type: "button",
    class: right ? "race-choice right" : miss ? "race-choice miss" : "race-choice",
    "data-choice": choice.id,
    "aria-label": choice.say,
    "aria-pressed": right ? "true" : "false",
    click: () => onPick(choice.id),
  }, [
    symbol ? el("span", { class: "race-symbol", "aria-hidden": "true" }, [symbol]) : null,
    el("span", { class: symbol ? "race-word" : "race-num" }, [choice.label]),
  ]);
}

function rollSeconds(level: number): number {
  return Math.max(0.45, 1.7 - level * 0.22);
}

function pips(now: number, next: number): HTMLElement {
  const row = el("span", { class: "pips", "aria-hidden": "true" });
  for (let i = 1; i <= PERF_MAX; i += 1) {
    const cls = i <= now ? "pip on" : i <= next ? "pip next" : "pip";
    row.append(el("span", { class: cls }));
  }
  return row;
}

function questionDots(index: number, solved: boolean): HTMLElement {
  const row = el("div", { class: "q-dots", "aria-hidden": "true" });
  for (let i = 0; i < RACE_LENGTH; i += 1) {
    const cls = i < index || (i === index && solved) ? "q-dot done" : i === index ? "q-dot now" : "q-dot";
    row.append(el("span", { class: cls }));
  }
  return row;
}

function prefersStill(): boolean {
  try {
    return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
  } catch {
    return false;
  }
}

function lookSwatch(slot: Slot, id: string): HTMLElement {
  if (slot === "paint") return el("span", { class: "garage-swatch", "data-paint": id, "aria-hidden": "true" });
  const icon = el("span", { class: `garage-swatch ${slot}`, "data-look": `${slot}:${id}`, "aria-hidden": "true" });
  icon.innerHTML = swatchSvg(slot, id);
  return icon;
}

function swatchSvg(slot: Slot, id: string): string {
  if (slot === "wheels") {
    const radius = id === "chunky" ? 13 : 10;
    const hub = id === "star" ? "#f2c014" : "#fffdf8";
    const ring = id === "sport" ? `<circle cx="16" cy="16" r="7" fill="none" stroke="#e23b2f" stroke-width="2"/>` : "";
    return `<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><circle cx="16" cy="16" r="${radius}" fill="#241c16"/>${ring}<circle cx="16" cy="16" r="4" fill="${hub}"/></svg>`;
  }
  if (slot === "spoiler") {
    const rise = id === "tall" ? 14 : id === "small" ? 8 : 0;
    return `<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><rect x="6" y="${18 - rise}" width="20" height="4" rx="1" fill="#241c16"/><rect x="10" y="${22 - rise}" width="3" height="${rise}" fill="#241c16"/><rect x="19" y="${22 - rise}" width="3" height="${rise}" fill="#241c16"/></svg>`;
  }
  if (slot === "flame") {
    if (id === "off") return `<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><circle cx="16" cy="16" r="8" fill="none" stroke="#241c16" stroke-width="2"/></svg>`;
    return `<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><path d="M16 5 C11 13 12 18 16 ${id === "big" ? 28 : 22} C20 18 21 13 16 5 Z" fill="#ff8a1e" stroke="#241c16" stroke-width="2"/></svg>`;
  }
  if (slot === "sticker") {
    if (id === "none") return `<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><circle cx="16" cy="16" r="8" fill="none" stroke="#241c16" stroke-width="2"/></svg>`;
    const color = id === "heart" ? "#e23b2f" : "#f2c014";
    return `<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><circle cx="16" cy="16" r="8" fill="${color}" stroke="#241c16" stroke-width="2"/></svg>`;
  }
  return `<svg viewBox="0 0 32 32" width="28" height="28" aria-hidden="true"><path d="M8 13 H16 L24 8 V24 L16 19 H8 Z" fill="#fffdf8" stroke="#241c16" stroke-width="2"/></svg>`;
}

function confetti(): HTMLElement {
  const box = el("div", { class: "confetti", "aria-hidden": "true" });
  const colors = ["#e23b2f", "#f2c014", "#2f6fdd", "#2f9d57", "#7a45c4"];
  for (let i = 0; i < 14; i += 1) {
    box.append(el("span", { style: `left:${(i * 7) % 100}%;background:${colors[i % colors.length]};animation-delay:${(i % 5) * 0.12}s` }));
  }
  return box;
}

function padButton(pad: Pad, control: "left" | "right" | "boost", label: string, arrow: string, word: string): HTMLButtonElement {
  const button = el("button", {
    type: "button",
    class: "pad-btn",
    "data-race-control": control,
    "aria-label": label,
  }, [
    el("span", { class: "pad-arrow", "aria-hidden": "true" }, [arrow]),
    el("span", {}, [word]),
  ]);
  const down = (event: Event) => {
    event.preventDefault();
    const pointer = event as PointerEvent;
    button.setPointerCapture?.(pointer.pointerId);
    pad[control] = true;
  };
  const up = () => {
    pad[control] = false;
  };
  button.addEventListener("pointerdown", down);
  button.addEventListener("pointerup", up);
  button.addEventListener("pointercancel", up);
  button.addEventListener("pointerleave", up);
  return button;
}
