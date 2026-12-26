import { loadGameProgress, saveHereProgress } from "./api";
import { grabReveal, mountClaw, prizeShelf, type ClawMount } from "./claw-machine";
import { applyGrab, grabSpeech, totalPrizes, type GrabResult } from "./claw-logic";
import { el } from "./dom";
import {
  buildRound,
  currentLevel,
  feedbackLine,
  isHarderLevel,
  isLevelOpen,
  levelLabel,
  noteAttempt,
  parseStoryState,
  recordRound,
  revealSpeech,
  STARTER_LEVEL_COUNT,
  storyBadges,
  STORY_LEVELS,
  type LevelId,
  type StoryQuestion,
  type StoryState,
} from "./story-logic";
import { canSpeak, prepareSpeech, speak, speakButton, stopSpeaking } from "./speech";
import { actionRow, backToPlayroom, feedbackBox, gameBar, primaryButton, textButton } from "./widgets";

const GAME_ID = "story-sounds";

type Ask = { name: "ask"; index: number; revealed: boolean; correct: boolean };
type Done = { name: "done"; roundCorrect: number; badge: string | null; grab: GrabResult };
type Shelf = { name: "shelf"; back: "home" | "done" };
type Phase = { name: "loading" } | { name: "home" } | { name: "claw" } | Shelf | Ask | Done;

const CLAW_PROMPT = "Move the claw and press the button!";

export function storySoundsPage(opts: {
  onExit: () => void;
  random?: () => number;
  /** Skip the claw's drop animation so a bonus round can finish immediately. */
  instant?: boolean;
  /** One-second ticks for the claw timer. Defaults to a real one-second interval. */
  everySecond?: (tick: () => void) => () => void;
}): HTMLElement {
  const host = el("section", { class: "stack story" });
  const live = el("p", { class: "sr-only", role: "status", "aria-live": "polite" });
  const stage = el("div", { class: "stack" });

  const random = opts.random ?? Math.random;
  let state: StoryState = parseStoryState(null);
  let problem = "";
  let saveNote = "";
  let phase: Phase = { name: "loading" };
  let round: StoryQuestion[] = [];
  let roundCorrect = 0;
  let playing: LevelId = "letter-sounds";
  let pendingBadge: string | null = null;
  let doneSnap: Done | null = null;
  let stopClaw: (() => void) | null = null;
  let spokenNow = "";

  const exit = () => {
    stopClaw?.();
    stopClaw = null;
    document.documentElement.classList.remove("play-lock");
    stopSpeaking();
    opts.onExit();
  };

  prepareSpeech();
  host.append(backToPlayroom(exit), live, stage);

  function say(text: string): void {
    live.textContent = "";
    queueMicrotask(() => {
      live.textContent = text;
    });
  }

  function draw(line?: string): void {
    stopClaw?.();
    stopClaw = null;
    stopSpeaking();
    document.documentElement.classList.toggle("play-lock", phase.name === "claw");
    const mounted: ClawMount | null = phase.name === "claw"
      ? mountClaw({
        consecutiveMisses: state.clawMisses,
        random,
        instant: opts.instant === true,
        everySecond: opts.everySecond ?? browserEverySecond,
        onDone: onClawDone,
      })
      : null;
    stage.replaceChildren(view(mounted?.node ?? null));
    stopClaw = mounted?.stop ?? null;
    if (!line) return;
    say(line);
    spokenNow = line;
    speak(line, 0.88, { onerror: () => showSpoken(line) });
  }

  function showSpoken(text: string): void {
    if (!text.trim() || spokenNow !== text) return;
    if (stage.querySelector(".story-spoken")) return;
    const line = el("p", { class: "lede story-spoken" }, [text]);
    const hear = stage.querySelector(".story-hear");
    if (hear) hear.before(line);
    else stage.querySelector(".story-card")?.append(line);
  }

  function startRound(level: LevelId): void {
    if (!isLevelOpen(state, level)) return;
    playing = level;
    round = buildRound(level, random);
    roundCorrect = 0;
    phase = round.length ? { name: "ask", index: 0, revealed: false, correct: false } : { name: "home" };
    draw(round[0]?.prompt);
  }

  let saveTail: Promise<void> = Promise.resolve();

  function persist(): void {
    const snapshot = state;
    saveTail = saveTail.catch(() => undefined).then(async () => {
      try {
        await saveHereProgress(GAME_ID, {
          level: levelLabel(snapshot),
          score: snapshot.stars,
          badges: storyBadges(snapshot),
          state: JSON.parse(JSON.stringify(snapshot)) as Record<string, unknown>,
        });
        saveNote = "Saved";
      } catch {
        saveNote = "Not saved yet. Play another round on this page to try again.";
      }
      const note = stage.querySelector(".save-note");
      if (note) note.textContent = saveNote;
    });
  }

  function onPick(choiceId: string): void {
    if (phase.name !== "ask") return;
    const question = round[phase.index];
    if (!question) return;
    if (phase.revealed) {
      if (choiceId === question.answerId) goNext();
      return;
    }
    const correct = choiceId === question.answerId;
    state = noteAttempt(state, question.level, question.tricky, correct);
    if (correct) roundCorrect += 1;
    phase = { name: "ask", index: phase.index, revealed: true, correct };
    persist();
    draw(revealSpeech(question, correct));
  }

  function goNext(): void {
    if (phase.name !== "ask" || !phase.revealed) return;
    const last = phase.index + 1 >= round.length;
    if (!last) {
      phase = { name: "ask", index: phase.index + 1, revealed: false, correct: false };
      draw(round[phase.index]?.prompt);
      return;
    }
    const before = state.mastered;
    state = recordRound(state, playing, roundCorrect, round.length);
    const earned = STORY_LEVELS.find((level) => level.id === playing && state.mastered.includes(level.id) && !before.includes(level.id));
    pendingBadge = earned?.badge ?? null;
    phase = { name: "claw" };
    persist();
    draw(CLAW_PROMPT);
  }

  function onClawDone(result: GrabResult): void {
    state = applyGrab(state, result);
    const part: Done = { name: "done", roundCorrect, badge: pendingBadge, grab: result };
    doneSnap = part;
    phase = part;
    persist();
    const word = roundCorrect === 1 ? "star" : "stars";
    const praise = roundCorrect === round.length
      ? "You got every one."
      : "Nice try. We'll practice the tricky ones again.";
    const badge = part.badge ? `New badge: ${part.badge}.` : "";
    draw(`${grabSpeech(result)} ${praise} You earned ${roundCorrect} ${word}. ${badge}`.replace(/\s+/g, " ").trim());
  }

  function openShelf(back: "home" | "done"): void {
    if (phase.name === "done") doneSnap = phase;
    phase = { name: "shelf", back };
    const count = totalPrizes(state);
    draw(count === 0 ? "Your shelf is waiting for a prize." : "Here are your prizes.");
  }

  function closeShelf(): void {
    if (phase.name === "shelf" && phase.back === "done" && doneSnap) {
      phase = doneSnap;
      draw();
      return;
    }
    phase = { name: "home" };
    draw();
  }

  function view(clawNode: HTMLElement | null): HTMLElement {
    if (phase.name === "loading") {
      return el("section", { class: "stack" }, [
        el("h1", {}, ["Story Sounds"]),
        el("p", { class: "lede" }, ["Opening your game…"]),
      ]);
    }
    if (phase.name === "home") return homeView();
    if (phase.name === "claw") return clawView(clawNode);
    if (phase.name === "shelf") return shelfView();
    if (phase.name === "done") return doneView(phase);
    return questionView(phase);
  }

  function homeView(): HTMLElement {
    const level = STORY_LEVELS.find((item) => item.id === currentLevel(state)) ?? STORY_LEVELS[0];
    const intro = `${level.title}. ${level.blurb} Tap play.`;
    spokenNow = intro;
    return el("section", { class: "stack" }, [
      gameBar({ title: "Story Sounds", stars: state.stars, step: levelLabel(state) }),
      problem ? el("p", { class: "note", role: "status" }, [problem]) : null,
      el("div", { class: "card story-card" }, [
        el("p", { class: "story-emoji", "aria-hidden": "true" }, [level.emoji]),
        el("h2", { class: "story-caption" }, [level.title]),
        el("p", { class: "lede" }, [level.blurb]),
        spokenLine(intro),
        speakButton("Hear it again", intro, { className: "primary story-hear", rate: 0.88, onerror: () => showSpoken(intro) }),
        primaryButton("Play", () => startRound(level.id)),
        textButton("Prize shelf", () => openShelf("home")),
        totalPrizes(state) > 0
          ? el("p", { class: "quiet" }, [`${totalPrizes(state)} ${totalPrizes(state) === 1 ? "prize" : "prizes"} on your shelf`])
          : null,
      ]),
      el("div", { class: "story-levels" }, STORY_LEVELS.slice(0, STARTER_LEVEL_COUNT).map(levelButton)),
      el("h2", { class: "story-harder-title" }, ["Harder levels"]),
      el("p", { class: "quiet" }, ["Open now if the first levels feel easy."]),
      el("div", { class: "story-levels harder" }, STORY_LEVELS.slice(STARTER_LEVEL_COUNT).map(levelButton)),
      el("p", { class: "quiet save-note" }, [saveNote]),
    ]);
  }

  function levelButton(level: (typeof STORY_LEVELS)[number]): HTMLButtonElement {
    const open = isLevelOpen(state, level.id);
    const harder = isHarderLevel(level.id);
    return el("button", {
      type: "button",
      class: open ? (harder ? "story-level harder" : "story-level") : "story-level locked",
      disabled: !open,
      "aria-label": open ? level.title : `${level.title}, not open yet`,
      click: open ? () => startRound(level.id) : undefined,
    }, [
      el("span", { class: "story-level-emoji", "aria-hidden": "true" }, [open ? level.emoji : "🔒"]),
      el("span", {}, [level.title]),
    ]);
  }

  function questionView(part: Ask): HTMLElement {
    const question = round[part.index];
    if (!question) return homeView();
    const level = STORY_LEVELS.find((item) => item.id === playing);
    const title = level?.title ?? "Story Sounds";
    spokenNow = question.prompt;
    return el("section", { class: "stack" }, [
      gameBar({
        title: "Story Sounds",
        stars: state.stars,
        step: `${title} · ${part.index + 1} of ${round.length}`,
      }),
      el("div", { class: "card story-card" }, [
        question.emoji ? el("p", { class: "story-emoji", "aria-hidden": "true" }, [question.emoji]) : null,
        el("h2", { class: "story-caption" }, [question.caption]),
        dots(part.index, round.length),
        spokenLine(question.prompt),
        speakButton("Hear it again", question.prompt, {
          className: "primary story-hear",
          rate: 0.86,
          onerror: () => showSpoken(question.prompt),
        }),
        el("div", {
          class: question.choices.length >= 4 ? "story-choices four" : "story-choices",
          role: "group",
          "aria-label": question.caption,
        }, question.choices.map((choice) => {
          const right = part.revealed && choice.id === question.answerId;
          const wordy = !choice.emoji && choice.label.length > 2;
          return el("button", {
            type: "button",
            class: right ? "story-choice right" : "story-choice",
            "data-choice": choice.id,
            "aria-label": choice.label,
            "aria-pressed": right ? "true" : "false",
            click: () => onPick(choice.id),
          }, [
            choice.emoji ? el("span", { class: "pic", "aria-hidden": "true" }, [choice.emoji]) : null,
            el("span", { class: choice.emoji ? "mini" : wordy ? "face-word" : "face-letter" }, [choice.label]),
          ]);
        })),
        feedbackBox(part.revealed ? { tone: part.correct ? "good" : "try", text: feedbackLine(question, part.correct) } : null),
        actionRow([
          part.revealed
            ? primaryButton(part.index + 1 >= round.length ? "Finish" : "Next", goNext)
            : null,
        ]),
      ]),
      el("p", { class: "quiet save-note" }, [saveNote]),
    ]);
  }

  function clawView(node: HTMLElement | null): HTMLElement {
    return el("section", { class: "stack" }, [
      gameBar({ title: "Story Sounds", stars: state.stars, step: "Claw machine" }),
      node ?? el("p", {}, ["The claw machine is getting ready."]),
      el("p", { class: "quiet save-note" }, [saveNote]),
    ]);
  }

  function shelfView(): HTMLElement {
    return el("section", { class: "stack" }, [
      gameBar({ title: "Story Sounds", stars: state.stars, step: "Prize shelf" }),
      prizeShelf(state.prizes),
      actionRow([primaryButton("Back", closeShelf)]),
      el("p", { class: "quiet save-note" }, [saveNote]),
    ]);
  }

  function doneView(part: Done): HTMLElement {
    const level = STORY_LEVELS.find((item) => item.id === playing);
    const index = STORY_LEVELS.findIndex((item) => item.id === playing);
    const next = part.badge ? STORY_LEVELS[index + 1] : undefined;
    const word = part.roundCorrect === 1 ? "star" : "stars";
    const again = () => startRound(playing);
    return el("section", { class: "stack" }, [
      gameBar({ title: "Story Sounds", stars: state.stars, step: "Round complete" }),
      el("div", { class: "card story-card" }, [
        grabReveal(part.grab),
        part.badge
          ? el("p", { class: "story-emoji", "aria-hidden": "true" }, ["⭐"])
          : part.grab.won
            ? null
            : el("p", { class: "story-emoji", "aria-hidden": "true" }, [level?.emoji ?? "📖"]),
        el("h2", { class: "story-caption" }, [part.roundCorrect === round.length ? "You got every one!" : "Nice listening!"]),
        el("p", { class: "story-stars-earned", "aria-label": `${part.roundCorrect} ${word} this round` }, [
          `${"★".repeat(part.roundCorrect)}${"☆".repeat(Math.max(0, round.length - part.roundCorrect))}`,
        ]),
        el("p", { class: "lede" }, [`You earned ${part.roundCorrect} ${word}.`]),
        part.roundCorrect === round.length
          ? null
          : el("p", {}, ["We'll practice the tricky ones again."]),
        part.badge
          ? el("p", { class: "story-badge" }, [`New badge: ${part.badge}`])
          : null,
        next ? el("p", {}, [`Next: ${next.title}`]) : null,
        actionRow([
          next ? primaryButton("Keep going", () => startRound(next.id)) : null,
          next ? textButton("Play again", again) : primaryButton("Play again", again),
          textButton("Prize shelf", () => openShelf("done")),
          backToPlayroom(exit),
        ]),
      ]),
      el("p", { class: "quiet save-note" }, [saveNote]),
    ]);
  }

  void loadGameProgress(GAME_ID).then((saved) => {
    state = parseStoryState(saved?.state ?? null);
    phase = { name: "home" };
    draw();
  }).catch(() => {
    problem = "Couldn't load saved progress. You can still play.";
    state = parseStoryState(null);
    phase = { name: "home" };
    draw();
  });

  return host;
}

function browserEverySecond(tick: () => void): () => void {
  const id = window.setInterval(tick, 1000);
  return () => window.clearInterval(id);
}

function spokenLine(text: string): HTMLElement | null {
  if (canSpeak()) return null;
  return el("p", { class: "lede" }, [text]);
}

function dots(index: number, total: number): HTMLElement {
  const row = el("p", { class: "story-dots", "aria-hidden": "true" });
  for (let i = 0; i < total; i += 1) {
    row.append(el("span", { class: i <= index ? "on" : "off" }, ["●"]));
  }
  return row;
}
