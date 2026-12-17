import { loadGameProgress, saveHereProgress } from "./api";
import { el } from "./dom";
import { HOME_TIP, KEY_ROWS, coaching, keyTarget, physicalKey } from "./key-quest-keyboard";
import {
  PASS_ACCURACY,
  accuracyPercent,
  applyRound,
  badgeLabels,
  currentLessonIndex,
  emptyKeyState,
  grownupFacts,
  isUnlocked,
  keyLabel,
  lessonsPassed,
  missId,
  needsKeyboard,
  parseKeyState,
  progressPayload,
  stageName,
  stageToPlay,
  steadyBonus,
  takeKey,
  trickyKeys,
  trickyLines,
  wordBank,
  type KeyQuestState,
  type PointerFlags,
} from "./key-quest-logic";
import { STAGE_LABEL, STAGE_NAMES, lessons, stageLines, type LessonScript } from "./key-quest-words";
import { actionRow, backToPlayroom, feedbackBox, gameBar, primaryButton, textButton } from "./widgets";

const GAME_ID = "key-quest";

type Drill = {
  practice: boolean;
  lessonId: string;
  title: string;
  stageIndex: number;
  stageLabel: string;
  lines: string[];
};

type Play = {
  name: "play";
  drill: Drill;
  line: number;
  pos: number;
  correct: number;
  wrong: number;
  misses: Record<string, number>;
  started: number;
  oops: number;
  caps: boolean;
};

type Summary = {
  name: "summary";
  drill: Drill;
  accuracy: number;
  wpm: number;
  stars: number;
  passed: boolean;
  perfect: boolean;
};

type Phase = { name: "loading" } | { name: "map" } | Play | Summary;

export function keyQuestPage(opts: { nickname: string; onExit: () => void }): HTMLElement {
  const host = el("section", { class: "stack game" });
  const live = el("p", { class: "sr-only", role: "status", "aria-live": "polite" });
  const stage = el("div", { class: "stack" });

  let state: KeyQuestState = emptyKeyState();
  let problem = "";
  let saveNote = "";
  let phase: Phase = { name: "loading" };
  let touchKeys = false;
  let shiftOn = false;
  let flashId = 0;
  let stopped = false;
  let watcher: MutationObserver | null = null;

  const lessonIds = lessons.map((lesson) => lesson.id);

  function say(text: string): void {
    live.textContent = "";
    queueMicrotask(() => {
      live.textContent = text;
    });
  }

  function draw(focus?: string): void {
    document.documentElement.classList.toggle("play-lock", touchKeys && phase.name === "play");
    stage.replaceChildren(view());
    if (!focus) return;
    window.scrollTo(0, 0);
    queueMicrotask(() => {
      const node = stage.querySelector(focus);
      if (node instanceof HTMLElement) node.focus();
    });
  }

  function stop(): void {
    if (stopped) return;
    stopped = true;
    document.documentElement.classList.remove("play-lock");
    window.clearTimeout(flashId);
    window.removeEventListener("keydown", onKey);
    watcher?.disconnect();
  }

  const exit = () => {
    stop();
    opts.onExit();
  };

  host.append(backToPlayroom(exit), live, stage);

  const Observer = window.MutationObserver;
  if (typeof Observer === "function") {
    watcher = new Observer(() => {
      if (!host.isConnected) stop();
    });
    queueMicrotask(() => {
      const body = host.ownerDocument?.body;
      if (!body || stopped || !watcher) return;
      watcher.observe(body, { childList: true, subtree: true });
    });
  }

  function clock(): number {
    return typeof performance !== "undefined" ? performance.now() : Date.now();
  }

  function startDrill(drill: Drill): void {
    phase = {
      name: "play",
      drill,
      line: 0,
      pos: 0,
      correct: 0,
      wrong: 0,
      misses: {},
      started: 0,
      oops: 0,
      caps: false,
    };
    const first = drill.lines[0]?.[0] ?? "";
    say(first ? coaching(first) : drill.title);
    draw(".prompt-line");
  }

  function startLesson(index: number): void {
    const lesson = lessons[index];
    if (!lesson || !isUnlocked(state, lessonIds, index)) return;
    const stageIndex = stageToPlay(state.lessons[lesson.id], STAGE_NAMES.length);
    const name = stageName(stageIndex);
    startDrill({
      practice: false,
      lessonId: lesson.id,
      title: lesson.title,
      stageIndex,
      stageLabel: STAGE_LABEL[name],
      lines: stageLines(lesson, name),
    });
  }

  function startTricky(): void {
    const keys = trickyKeys(state.tricky, 4);
    if (!keys.length) return;
    const index = currentLessonIndex(state, lessonIds);
    startDrill({
      practice: true,
      lessonId: "tricky",
      title: "Tricky keys",
      stageIndex: 0,
      stageLabel: keys.map(keyLabel).join(", "),
      lines: trickyLines(keys, wordBank(lessons, index)),
    });
  }

  let saveTail: Promise<void> = Promise.resolve();

  function persist(): void {
    const payload = progressPayload(state, lessonIds);
    saveTail = saveTail.catch(() => undefined).then(async () => {
      try {
        await saveHereProgress(GAME_ID, {
          level: payload.level,
          score: payload.score,
          badges: payload.badges,
          state: JSON.parse(JSON.stringify(payload.state)) as Record<string, unknown>,
        });
        saveNote = "Saved";
      } catch {
        saveNote = "Not saved yet. Finish another round on this page to try again.";
      }
      const note = stage.querySelector(".save-note");
      if (note) note.textContent = saveNote;
    });
  }

  function finishRound(play: Play): void {
    const elapsed = play.started ? clock() - play.started : 0;
    const result = applyRound(state, {
      lessonId: play.drill.lessonId,
      stageIndex: play.drill.stageIndex,
      stageCount: STAGE_NAMES.length,
      correct: play.correct,
      wrong: play.wrong,
      elapsedMs: elapsed,
      misses: play.misses,
      practice: play.drill.practice,
    });
    state = result.state;
    phase = {
      name: "summary",
      drill: play.drill,
      accuracy: result.accuracy,
      wpm: result.wpm,
      stars: result.stars,
      passed: result.passed,
      perfect: result.perfect,
    };
    const percent = accuracyPercent(result.accuracy);
    say(result.passed
      ? `You passed. Accuracy ${percent} percent. ${result.wpm} words per minute.`
      : `Accuracy ${percent} percent. A lesson passes at 90 percent. You can try again.`);
    persist();
    draw("h2, h1");
  }

  function onKey(event: KeyboardEvent): void {
    if (!host.isConnected) {
      stop();
      return;
    }
    if (phase.name !== "play") return;
    const play = phase;
    const line = play.drill.lines[play.line] ?? "";
    const expected = line[play.pos] ?? "";
    if (!expected) return;
    const action = takeKey(expected, event.key, {
      ctrl: event.ctrlKey,
      meta: event.metaKey,
      alt: event.altKey,
      repeat: event.repeat,
    });
    const caps = event.getModifierState?.("CapsLock") ?? play.caps;
    if (action === "ignore") {
      if (caps !== play.caps) {
        phase = { ...play, caps };
        draw();
      }
      return;
    }
    event.preventDefault();
    if (action === "wrong") {
      const id = missId(expected, event.key);
      const misses = { ...play.misses };
      if (id) misses[id] = (misses[id] ?? 0) + 1;
      const oops = play.oops + 1;
      phase = {
        ...play,
        wrong: play.wrong + 1,
        misses,
        oops,
        caps,
        started: play.started || clock(),
      };
      say("Try the highlighted key.");
      draw();
      window.clearTimeout(flashId);
      flashId = window.setTimeout(() => {
        if (phase.name !== "play" || phase.oops !== oops) return;
        phase = { ...phase, oops: 0 };
        stage.querySelectorAll(".oops").forEach((node) => node.classList.remove("oops"));
      }, 480);
      return;
    }
    const correct = play.correct + 1;
    const started = play.started || clock();
    const pos = play.pos + 1;
    if (pos >= line.length) {
      const nextLine = play.line + 1;
      if (nextLine >= play.drill.lines.length) {
        finishRound({ ...play, correct, started, caps, pos, oops: 0 });
        return;
      }
      phase = { ...play, correct, started, caps, line: nextLine, pos: 0, oops: 0 };
      const nextChar = play.drill.lines[nextLine]?.[0] ?? "";
      if (nextChar) say(coaching(nextChar));
      draw(".prompt-line");
      return;
    }
    phase = { ...play, correct, started, caps, pos, oops: 0 };
    draw();
  }

  window.addEventListener("keydown", onKey);

  function freshLabel(fresh: string[]): string {
    return fresh.map((key) => (key === "shift" ? "Shift" : key)).join(" ");
  }

  function speedLine(wpm: number): string {
    return wpm === 1 ? "1 word per minute" : `${wpm} words per minute`;
  }

  function promptLine(line: string, pos: number, oops: boolean): HTMLElement {
    const row = el("p", {
      class: oops ? "prompt-line oops" : "prompt-line",
      tabindex: "-1",
      "aria-label": `Type ${line}`,
    });
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i] ?? "";
      const place = i < pos ? "done" : i === pos ? "now" : "rest";
      const space = ch === " " ? " space" : "";
      row.append(el("span", { class: `prompt-ch ${place}${space}`, "aria-hidden": "true" }, [ch === " " ? "\u00a0" : ch]));
    }
    return row;
  }

  function shiftedChar(id: string): string {
    if (id === "space") return " ";
    if (!shiftOn) return id;
    if (/^[a-z]$/.test(id)) return id.toUpperCase();
    if (id === "1") return "!";
    if (id === "/") return "?";
    return id;
  }

  function tapCap(id: string): void {
    if (id === "shift-left" || id === "shift-right") {
      shiftOn = !shiftOn;
      if (phase.name === "play") draw();
      return;
    }
    const key = shiftedChar(id);
    shiftOn = false;
    onKey(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  }

  function keyboard(expected: string, oops: boolean, digits: boolean): HTMLElement {
    const target = expected ? keyTarget(expected) : null;
    const next = new Set<string>();
    if (target) {
      next.add(target.capId);
      if (target.shiftCapId) next.add(target.shiftCapId);
    }
    const board = el("div", {
      class: touchKeys ? "kq-board touch" : "kq-board",
      "aria-hidden": touchKeys ? undefined : "true",
      role: touchKeys ? "group" : undefined,
      "aria-label": touchKeys ? "On-screen keys" : undefined,
    });
    const rows = digits ? KEY_ROWS : KEY_ROWS.filter((row) => row.some((key) => !/^[0-9]$/.test(key.id)));
    for (const row of rows) {
      const line = el("div", { class: "kq-row" });
      for (const key of row) {
        const classes = ["kq-cap", `finger-${key.finger}`];
        if (key.home) classes.push("home");
        if (key.bump) classes.push("bump");
        if (key.wide) classes.push("wide");
        if (key.id === "space") classes.push("space");
        if (next.has(key.id)) classes.push("next");
        if (oops && next.has(key.id)) classes.push("oops");
        const shown = shiftOn && /^[a-z]$/.test(key.label) ? key.label.toUpperCase() : key.label;
        if (!touchKeys) {
          line.append(el("span", { class: classes.join(" "), "data-cap": key.id }, [shown]));
          continue;
        }
        const shiftCap = key.id === "shift-left" || key.id === "shift-right";
        line.append(el("button", {
          type: "button",
          class: classes.join(" "),
          "data-cap": key.id,
          "aria-label": key.id === "space" ? "space" : shown,
          "aria-pressed": shiftCap && shiftOn ? "true" : "false",
          click: () => tapCap(key.id),
        }, [shown]));
      }
      board.append(line);
    }
    return board;
  }

  function playView(play: Play): HTMLElement {
    const line = play.drill.lines[play.line] ?? "";
    const expected = line[play.pos] ?? "";
    const digits = play.drill.lines.some((text) => [...text].some((ch) => /^[0-9]$/.test(physicalKey(ch))));
    return el("section", { class: "stack" }, [
      gameBar({
        title: "Key Quest",
        stars: state.stars,
        step: `${play.drill.title} · ${play.drill.stageLabel} · Line ${play.line + 1} of ${play.drill.lines.length}`,
      }),
      promptLine(line, play.pos, play.oops > 0),
      el("p", { class: "kq-tip" }, [expected ? coaching(expected) : HOME_TIP]),
      el("p", { class: "quiet" }, [HOME_TIP]),
      play.caps && /[a-z]/.test(expected)
        ? el("p", { class: "note", role: "status" }, ["Caps Lock is on. Turn it off so these letters stay lowercase."])
        : null,
      keyboard(expected, play.oops > 0, digits),
      el("p", { class: "quiet" }, [`${Math.round(PASS_ACCURACY * 100)}% accuracy passes this part.`]),
      actionRow([textButton("Quest map", () => { phase = { name: "map" }; draw("h1"); })]),
    ]);
  }

  function summaryView(summary: Summary): HTMLElement {
    const percent = accuracyPercent(summary.accuracy);
    const index = lessons.findIndex((lesson) => lesson.id === summary.drill.lessonId);
    const mark = state.lessons[summary.drill.lessonId];
    const nextLesson = summary.passed && mark?.passed && index >= 0 ? lessons[index + 1] : undefined;
    const retry = !summary.passed && !summary.drill.practice;
    const more = summary.passed && !summary.drill.practice && mark && !mark.passed;
    const primaryLabel = retry ? "Try again" : more ? "Next part" : "Quest map";
    const go = () => {
      if (retry || more) startLesson(index);
      else {
        phase = { name: "map" };
        draw("h1");
      }
    };
    const starWord = summary.stars === 1 ? "star" : "stars";
    return el("section", { class: "stack" }, [
      gameBar({ title: "Key Quest", stars: state.stars, step: "Round complete" }),
      el("h2", {}, [summary.drill.title]),
      feedbackBox({
        tone: summary.passed ? "good" : "try",
        text: summary.passed ? "You passed this part." : "Not quite 90% yet. The same lines are ready when you are.",
      }),
      el("p", { class: "lede" }, [`Accuracy ${percent}%. Speed ${speedLine(summary.wpm)}.`]),
      el("p", {}, [`You earned ${summary.stars} ${starWord} this round.`]),
      steadyBonus(summary.accuracy, summary.wpm) ? el("p", {}, ["That includes an extra star for a steady pace."]) : null,
      summary.perfect ? el("p", {}, ["Perfect round."]) : null,
      nextLesson ? el("p", {}, [`Next spot: ${nextLesson.title}.`]) : null,
      el("p", { class: "quiet save-note" }, [saveNote]),
      actionRow([
        primaryButton(primaryLabel, go),
        primaryLabel === "Quest map" ? null : textButton("Quest map", () => { phase = { name: "map" }; draw("h1"); }),
      ]),
    ]);
  }

  function mapView(): HTMLElement {
    const current = currentLessonIndex(state, lessonIds);
    const allDone = lessons.every((lesson) => state.lessons[lesson.id]?.passed);
    const tricky = trickyKeys(state.tricky, 4);
    const badges = badgeLabels(state, lessonIds);
    const facts = grownupFacts(state, lessons);
    const hello = opts.nickname ? `Hi, ${opts.nickname}. ` : "";
    const spots = el("ol", { class: "quest" });
    lessons.forEach((lesson, index) => {
      spots.append(spotButton(lesson, index, current));
    });
    return el("section", { class: "stack" }, [
      gameBar({ title: "Key Quest", stars: state.stars, step: "Quest map" }),
      problem ? el("p", { class: "note", role: "status" }, [problem]) : null,
      el("p", { class: "lede" }, [
        `${hello}Follow the path. A lesson passes at 90% accuracy. A steady pace can add a star. You can try a round again whenever you want.`,
      ]),
      el("p", { class: "quiet" }, [
        `${facts[1]} · ${facts[2]} · Lessons passed ${lessonsPassed(state, lessonIds)} of ${lessons.length}.`,
      ]),
      badges.length ? el("ul", { class: "badges" }, badges.map((badge) => el("li", {}, [badge]))) : null,
      spots,
      tricky.length
        ? primaryButton(`Tricky keys: ${tricky.map(keyLabel).join(", ")}`, startTricky)
        : el("p", { class: "quiet" }, ["Tricky keys show up here after a miss. You can drill them when you want."]),
      actionRow([
        primaryButton(allDone ? `Practice ${lessons[current]?.title ?? "Key Quest"}` : `Continue ${lessons[current]?.title ?? "Key Quest"}`, () => startLesson(current)),
      ]),
      el("p", { class: "quiet save-note" }, [saveNote]),
    ]);
  }

  function spotButton(lesson: LessonScript, index: number, current: number): HTMLElement {
    const open = isUnlocked(state, lessonIds, index);
    const passed = Boolean(state.lessons[lesson.id]?.passed);
    const here = open && index === current && !passed;
    const classes = ["spot"];
    if (passed) classes.push("passed");
    if (here) classes.push("here");
    if (!open) classes.push("locked");
    const status = passed ? "passed" : open ? (here ? "you are here" : "ready") : "locked";
    return el("li", {}, [
      el("button", {
        type: "button",
        class: classes.join(" "),
        disabled: !open,
        "aria-label": `${lesson.title}, ${status}`,
        click: open ? () => startLesson(index) : undefined,
      }, [
        el("span", { class: "spot-mark", "aria-hidden": "true" }, [passed ? "★" : String(index + 1)]),
        el("span", { class: "spot-copy" }, [
          el("span", { class: "spot-title" }, [lesson.title]),
          el("span", { class: "spot-keys" }, [freshLabel(lesson.fresh)]),
          el("span", { class: "spot-tease" }, [lesson.tease]),
        ]),
      ]),
    ]);
  }

  function view(): HTMLElement {
    if (phase.name === "loading") {
      return el("section", { class: "stack" }, [
        el("h1", {}, ["Key Quest"]),
        el("p", { class: "lede" }, ["Opening your game…"]),
      ]);
    }
    if (phase.name === "map") return mapView();
    if (phase.name === "summary") return summaryView(phase);
    return playView(phase);
  }

  void loadGameProgress(GAME_ID).then((saved) => {
    state = parseKeyState(saved?.state ?? null);
    problem = "";
    phase = gateOrMap();
    draw();
  }).catch(() => {
    state = emptyKeyState();
    problem = "Couldn't load saved progress. You can still play.";
    phase = gateOrMap();
    draw();
  });

  return host;

  function gateOrMap(): Phase {
    touchKeys = needsKeyboard(readPointer());
    return { name: "map" };
  }
}

function readPointer(): PointerFlags {
  const match = (query: string): boolean => {
    try {
      return window.matchMedia(query).matches;
    } catch {
      return false;
    }
  };
  return {
    coarse: match("(pointer: coarse)") || match("(any-pointer: coarse)"),
    fine: match("(pointer: fine)") || match("(any-pointer: fine)"),
    hover: match("(hover: hover)") || match("(any-hover: hover)"),
  };
}
