import { loadReadingState, saveGameProgress } from "./api";
import { el } from "./dom";
import {
  countMastered,
  finishSession,
  firstExtra,
  gradeLines,
  markItem,
  pickSession,
  proofBadgeLabels,
  skillLine,
  type PoolItem,
  type ReadingState,
} from "./logic";
import { proofItems } from "./proof-content";
import { stopSpeaking, speakButton } from "./speech";
import type { ProofItem } from "./types";
import { actionRow, choiceButtons, feedbackBox, gameBar, passageCard, primaryButton, textButton } from "./widgets";

const GAME_ID = "proof-picker";
const ROUND = 3;

type Feedback = { tone: "good" | "try"; text: string };

type PartA = {
  name: "a";
  index: number;
  picked: string | null;
  submits: number;
  hint: number;
  feedback: Feedback | null;
  revealed: boolean;
};

type PartB = {
  name: "b";
  index: number;
  picked: number[];
  submits: number;
  hint: number;
  aOk: boolean;
  aFirst: boolean;
  bOk: boolean;
  bFirst: boolean;
  feedback: Feedback | null;
  revealed: boolean;
  awarded: boolean;
};

type Phase = { name: "loading" } | { name: "intro" } | { name: "done" } | PartA | PartB;

export function proofPickerPage(opts: { nickname: string; onExit: () => void }): HTMLElement {
  const host = el("section", { class: "stack game" });
  const live = el("p", { class: "sr-only", role: "status", "aria-live": "polite" });
  const stage = el("div", { class: "stack" });
  host.append(live, stage);

  let state: ReadingState = { v: 1, items: {}, skills: {}, stars: 0, sessions: 0, perfect: 0 };
  let problem = "";
  let saveNote = "";
  let phase: Phase = { name: "loading" };
  let round: ProofItem[] = [];
  let roundMisses = 0;
  let roundStars = 0;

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

  function pool(): PoolItem[] {
    return proofItems.map((item) => ({
      id: item.id,
      review: Boolean(state.items[item.id]?.review),
      seen: Boolean(state.items[item.id]),
    }));
  }

  function draw(focus?: string): void {
    stopSpeaking();
    stage.replaceChildren(view());
    if (!focus) return;
    queueMicrotask(() => {
      const node = stage.querySelector(focus);
      if (node instanceof HTMLElement) node.focus();
    });
  }

  function startRound(): void {
    const ids = pickSession(pool(), ROUND);
    round = ids.map((id) => proofItems.find((item) => item.id === id)).filter((item): item is ProofItem => Boolean(item));
    roundMisses = 0;
    roundStars = 0;
    phase = round.length
      ? { name: "a", index: 0, picked: null, submits: 0, hint: 0, feedback: null, revealed: false }
      : { name: "done" };
    draw("h2, h1");
  }

  let saveTail: Promise<void> = Promise.resolve();

  function persist(): void {
    saveTail = saveTail.catch(() => undefined).then(async () => {
      try {
        await saveGameProgress(GAME_ID, state, pool(), proofBadgeLabels(state));
        saveNote = "Saved";
      } catch {
        saveNote = "Not saved yet. Finish another passage on this page to try again.";
      }
      const note = stage.querySelector(".save-note");
      if (note) note.textContent = saveNote;
    });
  }

  function starPoints(id: string, aFirst: boolean, bFirst: boolean, cleared: boolean): number {
    const prev = state.items[id];
    if (!prev) {
      if (aFirst && bFirst) return 2;
      if (aFirst || bFirst) return 1;
      return 0;
    }
    if (prev.review && cleared) return 1;
    return 0;
  }

  function settle(part: PartB): PartB {
    if (!part.revealed || part.awarded) return part;
    const item = round[part.index];
    if (!item) return part;
    const cleared = part.aOk && part.bOk;
    if (!cleared) roundMisses += 1;
    const before = state.stars;
    state = markItem(state, {
      id: item.id,
      skill: item.skill,
      success: part.bFirst,
      stars: starPoints(item.id, part.aFirst, part.bFirst, cleared),
      review: !cleared,
    });
    roundStars += state.stars - before;
    persist();
    return { ...part, awarded: true };
  }

  function finishItem(part: PartB): void {
    settle(part);
    const last = part.index + 1 >= round.length;
    if (last) {
      state = finishSession(state, roundMisses === 0);
      phase = { name: "done" };
      persist();
    } else {
      phase = { name: "a", index: part.index + 1, picked: null, submits: 0, hint: 0, feedback: null, revealed: false };
    }
    draw(last ? "h1" : "h2");
  }

  function onCheckA(): void {
    if (phase.name !== "a" || !phase.picked) return;
    const part = phase;
    const item = round[part.index];
    const correct = part.picked === item.answerId;
    const first = part.submits === 0;
    if (correct) {
      phase = {
        name: "b",
        index: part.index,
        picked: [],
        submits: 0,
        hint: 0,
        aOk: true,
        aFirst: first,
        bOk: false,
        bFirst: false,
        feedback: { tone: "good", text: "Yes. Now Part B: tap the line that proves it." },
        revealed: false,
        awarded: false,
      };
      say("Yes. Now find the line that proves it.");
      draw(".feedback");
      return;
    }
    const choice = item.choices.find((entry) => entry.id === part.picked);
    const submits = part.submits + 1;
    const text = submits >= 2
      ? `${choice?.why ?? "Not quite."} The answer is: ${item.choices.find((entry) => entry.id === item.answerId)?.text ?? ""}. Next, find the line that proves it.`
      : choice?.why ?? "Look again at the passage.";
    phase = { ...part, submits, revealed: submits >= 2, feedback: { tone: "try", text } };
    say(text);
    draw(".feedback");
  }

  function goToProof(): void {
    if (phase.name !== "a") return;
    phase = {
      name: "b",
      index: phase.index,
      picked: [],
      submits: 0,
      hint: 0,
      aOk: false,
      aFirst: false,
      bOk: false,
      bFirst: false,
      feedback: null,
      revealed: false,
      awarded: false,
    };
    draw("h2");
  }

  function onCheckB(): void {
    if (phase.name !== "b" || phase.revealed) return;
    const part = phase;
    const item = round[part.index];
    const result = gradeLines(part.picked, item.proof);
    if (result === "empty") {
      const text = "Tap the line that proves the answer. Tap it again if you want to undo.";
      phase = { ...part, feedback: { tone: "try", text } };
      say(text);
      draw(".feedback");
      return;
    }
    if (result === "exact") {
      const text = `Yes. ${item.prove}`;
      phase = settle({
        ...part,
        submits: part.submits + 1,
        bOk: true,
        bFirst: part.submits === 0,
        revealed: true,
        feedback: { tone: "good", text },
      });
      say(text);
      draw(".feedback");
      return;
    }
    const submits = part.submits + 1;
    const extra = result === "extra" ? firstExtra(part.picked, item.proof) : null;
    let text = extra != null
      ? item.lineWhy[extra] || "That line is in the passage, but it does not prove the answer."
      : item.proof.length > 1
        ? "You found a line that helps. Another line also proves it."
        : "Look for the line that shows the answer, not just a line that is nearby.";
    if (submits >= 3) text = `${text} ${item.prove}`;
    phase = settle({
      ...part,
      submits,
      revealed: submits >= 3,
      hint: Math.max(part.hint, 1),
      feedback: { tone: "try", text },
    });
    say(text);
    draw(".feedback");
  }

  function view(): HTMLElement {
    if (phase.name === "loading") {
      return el("section", { class: "stack" }, [el("h1", {}, ["Proof Picker"]), el("p", { class: "lede" }, ["Opening your game…"])]);
    }
    const reviewTitles = proofItems.filter((item) => state.items[item.id]?.review).map((item) => item.title);
    if (phase.name === "intro") {
      return el("section", { class: "stack" }, [
        gameBar({ title: "Proof Picker", stars: state.stars, step: "About 10 minutes", onBack: exit }),
        problem ? el("p", { class: "note", role: "status" }, [problem]) : null,
        el("p", { class: "lede" }, [`Hi, ${opts.nickname}. Read a short passage, answer the question, then tap the line that proves it.`]),
        el("p", {}, ["A line can sit right next to the answer and still not prove it. You can ask for a hint."]),
        el("ul", { class: "skill-list" }, [
          el("li", {}, [skillLine(state, "context-clue")]),
          el("li", {}, [skillLine(state, "text-evidence")]),
        ]),
        reviewTitles.length ? el("p", {}, [`Waiting for another try: ${reviewTitles.slice(0, 4).join(", ")}.`]) : null,
        actionRow([primaryButton("Start", startRound)]),
      ]);
    }
    if (phase.name === "done") {
      const missed = round.filter((item) => state.items[item.id]?.review).map((item) => item.title);
      return el("section", { class: "stack" }, [
        gameBar({ title: "Proof Picker", stars: state.stars, step: "Round complete", onBack: exit }),
        el("p", { class: "lede" }, [`You earned ${roundStars} ${roundStars === 1 ? "star" : "stars"} this round.`]),
        el("ul", { class: "skill-list" }, [
          el("li", {}, [skillLine(state, "context-clue")]),
          el("li", {}, [skillLine(state, "text-evidence")]),
        ]),
        missed.length
          ? el("p", {}, [`Next time we'll try ${missed.join(", ")} again.`])
          : el("p", {}, ["Nothing from this round needs a replay. You can play another set of passages."]),
        el("p", { class: "quiet" }, [`Passages mastered: ${countMastered(pool())} of ${proofItems.length}.`]),
        el("p", { class: "quiet save-note" }, [saveNote]),
        actionRow([primaryButton("Play another round", startRound), textButton("Back to games", exit)]),
      ]);
    }

    const item = round[phase.index];
    const part = phase.name === "a" ? "Part A" : "Part B";
    const prompt = phase.name === "a" ? item.question : partBPrompt(item);
    const hinted = phase.name === "b" && phase.revealed ? item.proof : phase.hint >= 2 ? [...item.hintLines] : [];
    const questionRead = speakButton("Read the question", prompt);
    return el("section", { class: "stack" }, [
      gameBar({ title: "Proof Picker", stars: state.stars, step: `Passage ${phase.index + 1} of ${round.length} · ${part}`, onBack: exit }),
      passageCard({
        kicker: `${item.kind === "poem" ? "Poem" : "Article"} · ${topicLabel(item.topic)}`,
        title: item.title,
        kind: item.kind,
        lines: item.lines,
        hinted,
        pick: phase.name === "b" && !phase.revealed
          ? {
            picked: phase.picked,
            onToggle: (index) => {
              if (phase.name !== "b" || phase.revealed) return;
              const picked = phase.picked.includes(index) ? phase.picked.filter((n) => n !== index) : [...phase.picked, index];
              phase = { ...phase, picked };
              draw(".line-btn[aria-pressed='true'], .line-btn");
            },
          }
          : undefined,
      }),
      el("div", { class: "card stack" }, [
        el("p", { class: "kicker" }, [part]),
        el("h2", { class: "question" }, [prompt]),
        questionRead,
        phase.name === "a"
          ? choiceButtons({
            label: "Answer choices",
            choices: item.choices,
            picked: phase.picked,
            onPick: (id) => {
              if (phase.name !== "a" || phase.revealed) return;
              phase = { ...phase, picked: id };
              draw(`[data-choice="${id}"]`);
            },
          })
          : null,
        phase.hint > 0 ? el("p", { class: "hint" }, [phase.hint >= 2 ? item.hint2 : item.hint1]) : null,
        feedbackBox(phase.feedback),
        actionRow([
          phase.name === "a" && !phase.revealed ? primaryButton("Check answer", onCheckA, !phase.picked) : null,
          phase.name === "a" && phase.revealed ? primaryButton("Find the proof", goToProof) : null,
          phase.name === "b" && !phase.revealed ? primaryButton("Check the line", onCheckB, phase.picked.length === 0) : null,
          phase.name === "b" && phase.revealed
            ? primaryButton(phase.index + 1 >= round.length ? "Finish" : "Next passage", () => {
              if (phase.name === "b") finishItem(phase);
            })
            : null,
          phase.hint < 2 && !phase.revealed
            ? textButton(phase.hint === 0 ? "Hint" : "Narrower hint", () => {
              if (phase.name !== "a" && phase.name !== "b") return;
              if (phase.revealed || phase.hint >= 2) return;
              phase = { ...phase, hint: phase.hint + 1 };
              draw(".hint");
            })
            : null,
        ]),
      ]),
      el("p", { class: "quiet save-note" }, [saveNote]),
    ]);
  }

  void loadReadingState(GAME_ID).then((loaded) => {
    state = loaded.state;
    problem = loaded.problem;
    phase = { name: "intro" };
    draw();
  });

  return host;
}

function partBPrompt(item: ProofItem): string {
  const need = item.proof.length > 1 ? `Tap the ${item.proof.length} lines that prove it.` : "Tap the line that proves it.";
  if (item.skill === "context-clue") {
    return `${need} A nearby line can be true and still not show what the word means.`;
  }
  return `${need} A line can be in the passage and still not prove the answer.`;
}

function topicLabel(topic: string): string {
  if (topic === "everyday") return "Everyday life";
  return topic.charAt(0).toUpperCase() + topic.slice(1);
}
