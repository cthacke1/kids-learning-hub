import { loadGameProgress, saveHereProgress } from "./api";
import { carMarkup, playHorn } from "./ten-racer-car";
import {
  GARAGE,
  RACE_LENGTH,
  SLOTS,
  TRACKS,
  awardCoins,
  buildRace,
  buyUpgrade,
  coinDelta,
  findUpgrade,
  isTrackOpen,
  parseRacerState,
  progressPayload,
  recordRace,
  spokenOutcome,
  type Bond,
  type Choice,
  type FrameModel,
  type LevelId,
  type Question,
  type RacerState,
  type Slot,
} from "./ten-racer-logic";
import { el } from "./dom";
import { speak, speakButton, stopSpeaking } from "./speech";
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

type Ask = {
  name: "ask";
  index: number;
  misses: number;
  solved: boolean;
  firstTry: boolean;
  missed: string[];
};
type Finish = { name: "finish"; firstTry: number; trophy: boolean; earnedCoins: number; already: boolean };
type Phase = { name: "loading" } | { name: "map" } | { name: "garage" } | Ask | Finish;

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
  const intro = "Ten Racer. Pick a track. Correct answers earn coins for the garage. There is no timer.";

  const exit = () => {
    alive = false;
    stopSpeaking();
    opts.onExit();
  };

  host.append(backToPlayroom(exit), live, stage);

  function say(text: string): void {
    live.textContent = "";
    queueMicrotask(() => {
      if (!alive) return;
      live.textContent = text;
    });
  }

  function draw(line?: string): void {
    stopSpeaking();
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
    playing = level;
    race = buildRace(level, random);
    firstTries = 0;
    raceCoins = 0;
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
    const had = state.trophies.includes(playing);
    state = recordRace(state, playing, firstTries);
    const trophy = !had && state.trophies.includes(playing);
    phase = { name: "finish", firstTry: firstTries, trophy, earnedCoins: raceCoins, already: had };
    persist();
    const track = TRACKS.find((item) => item.id === playing);
    const trophyLine = trophy ? ` Trophy! ${track?.badge ?? "Trophy"}.` : "";
    draw(`You got ${firstTries} on the first try. You earned ${raceCoins} coins.${trophyLine}`);
  }

  function onBuy(slot: Slot, itemId: string): void {
    const item = findUpgrade(slot, itemId);
    const result = buyUpgrade(state, slot, itemId);
    if (!result.ok || !item) {
      const cost = item?.cost ?? 0;
      draw(item ? `You need ${cost} coins. You have ${state.coins}.` : "That upgrade is not in the garage.");
      return;
    }
    state = result.state;
    if (result.reason !== "kept") persist();
    if (slot === "horn" && result.reason !== "kept") playHorn(itemId);
    const line = result.reason === "kept"
      ? `${item.name} is already on your car.`
      : `${item.name} is on your car.`;
    draw(line);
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
    if (phase.name === "finish") return finishView(phase);
    return questionView(phase);
  }

  function mapView(): HTMLElement {
    return el("section", { class: "stack", "data-race-phase": "map" }, [
      raceBar("Pick a track"),
      problem ? el("p", { class: "note", role: "status" }, [problem]) : null,
      el("div", { class: "card race-card" }, [
        el("p", { class: "kicker" }, ["Your car"]),
        carStage(true),
        el("p", { class: "lede" }, ["8 questions. No timer. Get 7 or more on two races to win that track's trophy."]),
        speakButton("Hear it again", intro, { className: "primary race-hear", rate: 0.88 }),
        primaryButton("Garage", () => {
          phase = { name: "garage" };
          draw("Garage. Spend coins on your car.");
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

  function slotSection(slot: Slot): HTMLElement {
    return el("div", { class: "garage-slot" }, [
      el("h3", {}, [SLOT_LABEL[slot]]),
      el("div", { class: "garage-grid", role: "group", "aria-label": SLOT_LABEL[slot] }, GARAGE[slot].map((item) => {
        const owned = state.owned[slot].includes(item.id);
        const equipped = state.car[slot] === item.id;
        const cost = equipped ? "On your car" : owned ? "Yours" : item.cost === 0 ? "Free" : `${item.cost} coins`;
        return el("button", {
          type: "button",
          class: equipped ? "garage-item on" : "garage-item",
          "data-item": `${slot}:${item.id}`,
          "aria-pressed": equipped ? "true" : "false",
          "aria-label": `${item.name}. ${cost}`,
          click: () => onBuy(slot, item.id),
        }, [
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
          part.solved ? primaryButton(part.index + 1 >= race.length ? "Finish" : "Next", goNext) : null,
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
    return el("section", { class: "stack", "data-race-phase": "finish" }, [
      raceBar("Race complete"),
      trackScene(RACE_LENGTH, part.firstTry >= 7),
      el("div", { class: "card race-card" }, [
        el("p", { class: "story-emoji", "aria-hidden": "true" }, [part.trophy ? "🏆" : "🏎️"]),
        el("h2", { class: "race-caption" }, [part.trophy ? "Trophy!" : "Nice race!"]),
        el("p", { class: "lede" }, [`You got ${part.firstTry} of ${RACE_LENGTH} on the first try.`]),
        el("p", { class: "lede" }, [`You earned ${part.earnedCoins} coins.`]),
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
            draw("Garage. Spend coins on your car.");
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

  function raceBar(step: string): HTMLElement {
    return el("div", { class: "game-bar" }, [
      el("div", { class: "game-bar-copy" }, [
        el("h1", {}, ["Ten Racer"]),
        el("p", { class: "game-step" }, [step]),
      ]),
      el("p", { class: "game-stars", "aria-label": `${state.coins} coins` }, [`Coins ${state.coins}`]),
    ]);
  }

  function carStage(showFlame: boolean): HTMLElement {
    const box = el("div", { class: "car-stage" });
    box.innerHTML = carMarkup(state.car, showFlame);
    return box;
  }

  function trackScene(place: number, boost: boolean): HTMLElement {
    const scene = el("div", { class: "race-scene", "aria-hidden": "true" });
    const car = el("div", {
      class: boost ? "race-car boost" : "race-car",
      "data-place": String(place),
    });
    const travel = (place / RACE_LENGTH) * 68;
    car.style.left = `${travel}%`;
    car.innerHTML = carMarkup(state.car, boost && state.car.flame !== "off");
    scene.append(el("div", { class: "race-road" }), car, el("span", { class: "race-flag" }, ["🏁"]));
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
