import { loadGameProgress, saveHereProgress } from "./api";
import { el } from "./dom";
import {
  buildRound,
  currentLevel,
  feedbackLine,
  isLevelOpen,
  levelLabel,
  noteAttempt,
  parseStoryState,
  recordRound,
  revealSpeech,
  storyBadges,
  STORY_LEVELS,
  type LevelId,
  type StoryQuestion,
  type StoryState,
} from "./story-logic";
import { canSpeak, speak, speakButton, stopSpeaking } from "./speech";
import { actionRow, feedbackBox, gameBar, primaryButton, textButton } from "./widgets";

const GAME_ID = "story-sounds";

type Ask = { name: "ask"; index: number; revealed: boolean; correct: boolean };
type Done = { name: "done"; roundCorrect: number; badge: string | null };
type Phase = { name: "loading" } | { name: "home" } | Ask | Done;

export function storySoundsPage(opts: { onExit: () => void; random?: () => number }): HTMLElement {
  const host = el("section", { class: "stack story" });
  const live = el("p", { class: "sr-only", role: "status", "aria-live": "polite" });
  const stage = el("div", { class: "stack" });
  host.append(live, stage);

  const random = opts.random ?? Math.random;
  let state: StoryState = parseStoryState(null);
  let problem = "";
  let saveNote = "";
  let phase: Phase = { name: "loading" };
  let round: StoryQuestion[] = [];
  let roundCorrect = 0;
  let playing: LevelId = "letter-sounds";

  const exit = () => {
    stopSpeaking();
    opts.onExit();
  };

  function say(text: string): void {
    live.textContent = "";
    queueMicrotask(() => {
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
    phase = { name: "done", roundCorrect, badge: earned?.badge ?? null };
    persist();
    const level = STORY_LEVELS.find((item) => item.id === playing);
    const praise = roundCorrect === round.length
      ? "You got every one."
      : "Nice try. We'll practice the tricky ones again.";
    draw(`${praise} You earned ${roundCorrect} ${roundCorrect === 1 ? "star" : "stars"}. ${earned ? `New badge: ${earned.badge}.` : ""} ${level?.title ?? ""}`.trim());
  }

  function view(): HTMLElement {
    if (phase.name === "loading") {
      return el("section", { class: "stack" }, [
        el("h1", {}, ["Story Sounds"]),
        el("p", { class: "lede" }, ["Opening your game…"]),
      ]);
    }
    if (phase.name === "home") return homeView();
    if (phase.name === "done") return doneView(phase);
    return questionView(phase);
  }

  function homeView(): HTMLElement {
    const level = STORY_LEVELS.find((item) => item.id === currentLevel(state)) ?? STORY_LEVELS[0];
    const intro = `${level.title}. ${level.blurb} Tap play.`;
    return el("section", { class: "stack" }, [
      gameBar({ title: "Story Sounds", stars: state.stars, step: levelLabel(state), onBack: exit }),
      problem ? el("p", { class: "note", role: "status" }, [problem]) : null,
      el("div", { class: "card story-card" }, [
        el("p", { class: "story-emoji", "aria-hidden": "true" }, [level.emoji]),
        el("h2", { class: "story-caption" }, [level.title]),
        el("p", { class: "lede" }, [level.blurb]),
        spokenLine(intro),
        speakButton("Hear it again", intro, { className: "primary story-hear", rate: 0.88 }),
        primaryButton("Play", () => startRound(level.id)),
      ]),
      el("div", { class: "story-levels" }, STORY_LEVELS.map(levelButton)),
      el("p", { class: "quiet save-note" }, [saveNote]),
    ]);
  }

  function levelButton(level: (typeof STORY_LEVELS)[number]): HTMLButtonElement {
    const open = isLevelOpen(state, level.id);
    return el("button", {
      type: "button",
      class: open ? "story-level" : "story-level locked",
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
    return el("section", { class: "stack" }, [
      gameBar({
        title: "Story Sounds",
        stars: state.stars,
        step: `${title} · ${part.index + 1} of ${round.length}`,
        onBack: exit,
      }),
      el("div", { class: "card story-card" }, [
        question.emoji ? el("p", { class: "story-emoji", "aria-hidden": "true" }, [question.emoji]) : null,
        el("h2", { class: "story-caption" }, [question.caption]),
        dots(part.index, round.length),
        spokenLine(question.prompt),
        speakButton("Hear it again", question.prompt, { className: "primary story-hear", rate: 0.86 }),
        el("div", { class: "story-choices", role: "group", "aria-label": question.caption }, question.choices.map((choice) => {
          const right = part.revealed && choice.id === question.answerId;
          return el("button", {
            type: "button",
            class: right ? "story-choice right" : "story-choice",
            "data-choice": choice.id,
            "aria-label": choice.label,
            "aria-pressed": right ? "true" : "false",
            click: () => onPick(choice.id),
          }, [
            choice.emoji ? el("span", { class: "pic", "aria-hidden": "true" }, [choice.emoji]) : null,
            el("span", { class: choice.emoji ? "mini" : "face-letter" }, [choice.label]),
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

  function doneView(part: Done): HTMLElement {
    const level = STORY_LEVELS.find((item) => item.id === playing);
    const index = STORY_LEVELS.findIndex((item) => item.id === playing);
    const next = part.badge ? STORY_LEVELS[index + 1] : undefined;
    const word = part.roundCorrect === 1 ? "star" : "stars";
    const again = () => startRound(playing);
    return el("section", { class: "stack" }, [
      gameBar({ title: "Story Sounds", stars: state.stars, step: "Round complete", onBack: exit }),
      el("div", { class: "card story-card" }, [
        el("p", { class: "story-emoji", "aria-hidden": "true" }, [part.badge ? "⭐" : level?.emoji ?? "📖"]),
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
          textButton("Back to games", exit),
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
