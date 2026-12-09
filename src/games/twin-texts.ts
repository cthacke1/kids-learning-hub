import { loadReadingState, saveGameProgress } from "./api";
import { el } from "./dom";
import {
  countMastered,
  finishSession,
  markItem,
  neitherFirstCount,
  pickSession,
  skillLine,
  sortMiss,
  twinBadgeLabels,
  type PoolItem,
  type ReadingState,
} from "./logic";
import { stopSpeaking, speakButton } from "./speech";
import type { Bin, TwinSet, TwinStatement } from "./types";
import { twinSets } from "./twin-content";
import { actionRow, choiceButtons, feedbackBox, gameBar, passageCard, primaryButton, textButton } from "./widgets";

const GAME_ID = "twin-texts";
const ROUND = 1;
const BINS: { id: Bin; label: string }[] = [
  { id: "p1", label: "Passage 1" },
  { id: "p2", label: "Passage 2" },
  { id: "both", label: "Both" },
  { id: "neither", label: "Neither" },
];

type Feedback = { tone: "good" | "try"; text: string };

type SortPhase = {
  name: "sort";
  index: number;
  step: number;
  picked: Bin | null;
  submits: number;
  hint: number;
  feedback: Feedback | null;
  revealed: boolean;
};

type ComparePhase = {
  name: "compare";
  index: number;
  picked: string | null;
  submits: number;
  hint: number;
  feedback: Feedback | null;
  revealed: boolean;
  aOk: boolean;
  aFirst: boolean;
};

type DetailPhase = {
  name: "details";
  index: number;
  p1: string | null;
  p2: string | null;
  submits: number;
  hint: number;
  feedback: Feedback | null;
  revealed: boolean;
  aOk: boolean;
  aFirst: boolean;
  dOk: boolean;
  dFirst: boolean;
};

type Phase = { name: "loading" } | { name: "intro" } | { name: "done" } | SortPhase | ComparePhase | DetailPhase;

export function twinTextsPage(opts: { nickname: string; onExit: () => void }): HTMLElement {
  const host = el("section", { class: "stack game" });
  const live = el("p", { class: "sr-only", role: "status", "aria-live": "polite" });
  const stage = el("div", { class: "stack" });
  host.append(live, stage);

  let state: ReadingState = { v: 1, items: {}, skills: {}, stars: 0, sessions: 0, perfect: 0 };
  let problem = "";
  let saveNote = "";
  let phase: Phase = { name: "loading" };
  let round: TwinSet[] = [];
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
    return twinSets.map((set) => {
      const ids = partIds(set);
      const marks = ids.map((id) => state.items[id]).filter((mark) => Boolean(mark));
      const complete = ids.every((id) => state.items[id] && !state.items[id].review);
      const seen = marks.length > 0;
      return { id: set.id, seen, review: seen && !complete };
    });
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
    round = ids.map((id) => twinSets.find((set) => set.id === id)).filter((set): set is TwinSet => Boolean(set));
    roundMisses = 0;
    roundStars = 0;
    phase = round.length
      ? { name: "sort", index: 0, step: 0, picked: null, submits: 0, hint: 0, feedback: null, revealed: false }
      : { name: "done" };
    draw("h2");
  }

  async function persist(): Promise<void> {
    try {
      await saveGameProgress(GAME_ID, state, pool(), twinBadgeLabels(state, neitherFirstCount(state, neitherIds())));
      saveNote = "Saved";
    } catch {
      saveNote = "Not saved yet. Finish another step on this page to try again.";
    }
    const note = stage.querySelector(".save-note");
    if (note) note.textContent = saveNote;
  }

  function recordSort(set: TwinSet, statement: TwinStatement, firstTry: boolean, cleared: boolean): void {
    const id = statementId(set, statement);
    const prev = state.items[id];
    let points = 0;
    if (!prev && firstTry) points = 1;
    else if (prev?.review && cleared) points = 1;
    const before = state.stars;
    state = markItem(state, { id, skill: "text-sort", success: firstTry, stars: points, review: !cleared });
    roundStars += state.stars - before;
    if (!firstTry) roundMisses += 1;
    const current = phase.name === "sort" ? phase : null;
    const nextStep = (current?.step ?? 0) + 1;
    if (nextStep < set.statements.length) {
      phase = { name: "sort", index: current?.index ?? 0, step: nextStep, picked: null, submits: 0, hint: 0, feedback: null, revealed: false };
    } else {
      phase = { name: "compare", index: current?.index ?? 0, picked: null, submits: 0, hint: 0, feedback: null, revealed: false, aOk: false, aFirst: false };
    }
    draw("h2");
    void persist();
  }

  function onCheckSort(): void {
    if (phase.name !== "sort" || !phase.picked || phase.revealed) return;
    const set = round[phase.index];
    const statement = set.statements[phase.step];
    const correct = phase.picked === statement.bin;
    if (correct) {
      say(statement.bin === "neither" ? "Yes. That idea is not in either passage." : "Yes. You checked the text.");
      recordSort(set, statement, phase.submits === 0, true);
      return;
    }
    const submits = phase.submits + 1;
    const reveal = submits >= 2;
    const text = sortMiss(statement.bin, phase.picked, reveal);
    phase = { ...phase, submits, hint: Math.max(phase.hint, 1), revealed: reveal, feedback: { tone: "try", text } };
    say(text);
    draw(".feedback");
  }

  function onCheckCompare(): void {
    if (phase.name !== "compare" || !phase.picked || phase.revealed) return;
    const part = phase;
    const set = round[part.index];
    const correct = part.picked === set.compare.answerId;
    if (correct) {
      phase = {
        name: "details",
        index: part.index,
        p1: null,
        p2: null,
        submits: 0,
        hint: 0,
        feedback: { tone: "good", text: "Yes. Now Part B: pick one supporting detail from each passage." },
        revealed: false,
        aOk: true,
        aFirst: part.submits === 0,
        dOk: false,
        dFirst: false,
      };
      say("Yes. Now pick a detail from each passage.");
      draw(".feedback");
      return;
    }
    const choice = set.compare.choices.find((entry) => entry.id === part.picked);
    const submits = part.submits + 1;
    const right = set.compare.choices.find((entry) => entry.id === set.compare.answerId);
    const text = submits >= 2
      ? `${choice?.why ?? "Check both passages."} A fitting answer is: ${right?.text ?? ""}`
      : choice?.why ?? "Check that choice against both passages.";
    phase = {
      ...part,
      submits,
      revealed: submits >= 2,
      hint: submits >= 2 ? part.hint : Math.max(part.hint, 1),
      aOk: false,
      aFirst: false,
      feedback: { tone: "try", text },
    };
    say(text);
    draw(".feedback");
  }

  function onCheckDetails(): void {
    if (phase.name !== "details" || phase.revealed) return;
    const part = phase;
    if (!part.p1 || !part.p2) {
      const text = "Pick one detail from Passage 1 and one from Passage 2.";
      phase = { ...part, feedback: { tone: "try", text } };
      say(text);
      draw(".feedback");
      return;
    }
    const set = round[part.index];
    const p1ok = part.p1 === set.details.p1Answer;
    const p2ok = part.p2 === set.details.p2Answer;
    if (p1ok && p2ok) {
      const text = "Yes. Those details support the answer, one from each passage.";
      phase = {
        ...part,
        submits: part.submits + 1,
        dOk: true,
        dFirst: part.submits === 0,
        revealed: true,
        feedback: { tone: "good", text },
      };
      say(text);
      draw(".feedback");
      return;
    }
    const submits = part.submits + 1;
    const bits: string[] = [];
    if (!p1ok) {
      const choice = set.details.p1.find((entry) => entry.id === part.p1);
      bits.push(`Passage 1: ${choice?.why ?? "That detail does not support the answer."}`);
    }
    if (!p2ok) {
      const choice = set.details.p2.find((entry) => entry.id === part.p2);
      bits.push(`Passage 2: ${choice?.why ?? "That detail does not support the answer."}`);
    }
    let text = bits.join(" ");
    if (submits >= 2) {
      const left = set.details.p1.find((entry) => entry.id === set.details.p1Answer);
      const right = set.details.p2.find((entry) => entry.id === set.details.p2Answer);
      text = `${text} One pair that works is "${left?.text ?? ""}" and "${right?.text ?? ""}".`;
      phase = { ...part, submits, revealed: true, feedback: { tone: "try", text } };
      say(text);
      draw(".feedback");
      return;
    }
    phase = { ...part, submits, hint: Math.max(part.hint, 1), feedback: { tone: "try", text } };
    say(text);
    draw(".feedback");
  }

  function finishSet(part: DetailPhase): void {
    const set = round[part.index];
    const compareId = `${set.id}#compare`;
    const detailId = `${set.id}#details`;
    const before = state.stars;
    const comparePrev = state.items[compareId];
    let compareStars = 0;
    if (!comparePrev && part.aFirst) compareStars = 1;
    else if (comparePrev?.review && part.aOk) compareStars = 1;
    state = markItem(state, {
      id: compareId,
      skill: "compare",
      success: part.aFirst,
      stars: compareStars,
      review: !part.aOk,
    });
    const detailPrev = state.items[detailId];
    let detailStars = 0;
    if (!detailPrev && part.dFirst) detailStars = 1;
    else if (detailPrev?.review && part.dOk) detailStars = 1;
    state = markItem(state, {
      id: detailId,
      skill: "two-details",
      success: part.dFirst,
      stars: detailStars,
      review: !part.dOk,
    });
    roundStars += state.stars - before;
    if (!part.aFirst || !part.dFirst) roundMisses += 1;
    const last = part.index + 1 >= round.length;
    if (last) {
      state = finishSession(state, roundMisses === 0);
      phase = { name: "done" };
    } else {
      phase = { name: "sort", index: part.index + 1, step: 0, picked: null, submits: 0, hint: 0, feedback: null, revealed: false };
    }
    draw(last ? "h1" : "h2");
    void persist();
  }

  function view(): HTMLElement {
    if (phase.name === "loading") {
      return el("section", { class: "stack" }, [el("h1", {}, ["Twin Texts"]), el("p", { class: "lede" }, ["Opening your game…"])]);
    }
    const waiting = twinSets.filter((set) => pool().find((item) => item.id === set.id)?.review).map((set) => set.passage1.title);
    if (phase.name === "intro") {
      return el("section", { class: "stack" }, [
        gameBar({ title: "Twin Texts", stars: state.stars, step: "About 10 minutes", onBack: exit }),
        problem ? el("p", { class: "note", role: "status" }, [problem]) : null,
        el("p", { class: "lede" }, [`Hi, ${opts.nickname}. You will read two short passages on the same topic.`]),
        el("p", {}, ["Some ideas are in only one passage. Some are in both. Some are in neither, even if they sound like they could be true. Then you will say how the passages are alike or different, and pick a detail from each one."]),
        el("ul", { class: "skill-list" }, [
          el("li", {}, [skillLine(state, "text-sort")]),
          el("li", {}, [skillLine(state, "compare")]),
          el("li", {}, [skillLine(state, "two-details")]),
        ]),
        waiting.length ? el("p", {}, [`Waiting for another try: ${waiting.slice(0, 4).join(", ")}.`]) : null,
        actionRow([primaryButton("Start", startRound)]),
      ]);
    }
    if (phase.name === "done") {
      return el("section", { class: "stack" }, [
        gameBar({ title: "Twin Texts", stars: state.stars, step: "Round complete", onBack: exit }),
        el("p", { class: "lede" }, [`You earned ${roundStars} ${roundStars === 1 ? "star" : "stars"} this round.`]),
        el("ul", { class: "skill-list" }, [
          el("li", {}, [skillLine(state, "text-sort")]),
          el("li", {}, [skillLine(state, "compare")]),
          el("li", {}, [skillLine(state, "two-details")]),
        ]),
        el("p", {}, [roundMisses === 0 ? "You checked both texts carefully." : "The tricky parts will come back next time."]),
        el("p", { class: "quiet" }, [`Pairs mastered: ${countMastered(pool())} of ${twinSets.length}.`]),
        el("p", { class: "quiet save-note" }, [saveNote]),
        actionRow([primaryButton("Play another pair", startRound), textButton("Back to games", exit)]),
      ]);
    }

    const set = round[phase.index];
    const statement = phase.name === "sort" ? set.statements[phase.step] : null;
    const hintLines = hintIndexes(set, phase);
    const readStatement = statement ? speakButton("Read the idea", statement.text) : null;
    const comparePrompt = set.compare.prompt;
    const detailPrompt = set.details.prompt;
    const prompt = phase.name === "sort"
      ? "Where is this idea?"
      : phase.name === "compare"
        ? comparePrompt
        : detailPrompt;
    const readQuestion = speakButton("Read the question", phase.name === "sort" && statement ? `${statement.text} ${prompt}` : prompt);
    return el("section", { class: "stack" }, [
      gameBar({
        title: "Twin Texts",
        stars: state.stars,
        step: stepLabel(phase, set),
        onBack: exit,
      }),
      el("div", { class: "passages" }, [
        passageCard({
          kicker: `Passage 1 · ${set.passage1.kind === "poem" ? "Poem" : "Article"}`,
          title: set.passage1.title,
          kind: set.passage1.kind,
          lines: set.passage1.lines,
          hinted: hintLines.p1,
        }),
        passageCard({
          kicker: `Passage 2 · ${set.passage2.kind === "poem" ? "Poem" : "Article"}`,
          title: set.passage2.title,
          kind: set.passage2.kind,
          lines: set.passage2.lines,
          hinted: hintLines.p2,
        }),
      ]),
      el("div", { class: "card stack" }, [
        el("p", { class: "kicker" }, [phase.name === "sort" ? "Sort" : phase.name === "compare" ? "Part A" : "Part B"]),
        statement ? el("p", { class: "statement" }, [statement.text]) : null,
        readStatement,
        el("h2", { class: "question" }, [prompt]),
        readQuestion,
        phase.name === "sort" ? binButtons(phase, (id) => {
          if (phase.name !== "sort" || phase.revealed) return;
          phase = { ...phase, picked: id };
          draw(`[data-bin="${id}"]`);
        }) : null,
        phase.name === "compare"
          ? choiceButtons({
            label: "How the passages compare",
            choices: set.compare.choices,
            picked: phase.picked,
            onPick: (id) => {
              if (phase.name !== "compare" || phase.revealed) return;
              phase = { ...phase, picked: id };
              draw(`[data-choice="${id}"]`);
            },
          })
          : null,
        phase.name === "details"
          ? el("div", { class: "detail-columns" }, [
            el("fieldset", { class: "detail-col" }, [
              el("legend", {}, [`Passage 1: ${set.passage1.title}`]),
              choiceButtons({
                label: "Details from passage 1",
                choices: set.details.p1,
                picked: phase.p1,
                hinted: phase.hint >= 2 ? [set.details.p1Answer, set.details.p1Trap] : [],
                onPick: (id) => {
                  if (phase.name !== "details" || phase.revealed) return;
                  phase = { ...phase, p1: id };
                  draw(`[data-choice="${id}"]`);
                },
              }),
            ]),
            el("fieldset", { class: "detail-col" }, [
              el("legend", {}, [`Passage 2: ${set.passage2.title}`]),
              choiceButtons({
                label: "Details from passage 2",
                choices: set.details.p2,
                picked: phase.p2,
                hinted: phase.hint >= 2 ? [set.details.p2Answer, set.details.p2Trap] : [],
                onPick: (id) => {
                  if (phase.name !== "details" || phase.revealed) return;
                  phase = { ...phase, p2: id };
                  draw(`[data-choice="${id}"]`);
                },
              }),
            ]),
          ])
          : null,
        phase.hint > 0 ? el("p", { class: "hint" }, [hintText(set, phase)]) : null,
        feedbackBox(phase.feedback),
        actionRow([
          phase.name === "sort" && !phase.revealed ? primaryButton("Check", onCheckSort, !phase.picked) : null,
          phase.name === "sort" && phase.revealed
            ? primaryButton("Next idea", () => {
              if (phase.name !== "sort") return;
              const current = round[phase.index];
              recordSort(current, current.statements[phase.step], false, false);
            })
            : null,
          phase.name === "compare" && !phase.revealed ? primaryButton("Check answer", onCheckCompare, !phase.picked) : null,
          phase.name === "compare" && phase.revealed
            ? primaryButton("Pick the details", () => {
              if (phase.name !== "compare") return;
              phase = {
                name: "details",
                index: phase.index,
                p1: null,
                p2: null,
                submits: 0,
                hint: 0,
                feedback: null,
                revealed: false,
                aOk: false,
                aFirst: false,
                dOk: false,
                dFirst: false,
              };
              draw("h2");
            })
            : null,
          phase.name === "details" && !phase.revealed ? primaryButton("Check details", onCheckDetails, !phase.p1 || !phase.p2) : null,
          phase.name === "details" && phase.revealed
            ? primaryButton(phase.index + 1 >= round.length ? "Finish" : "Next pair", () => {
              if (phase.name === "details") finishSet(phase);
            })
            : null,
          "hint" in phase && phase.hint < 2 && !phase.revealed
            ? textButton(phase.hint === 0 ? "Hint" : "Narrower hint", () => {
              if (!("hint" in phase) || phase.revealed || phase.hint >= 2) return;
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

function binButtons(phase: SortPhase, onPick: (id: Bin) => void): HTMLElement {
  const group = el("div", { class: "bins", role: "group", "aria-label": "Where is this idea?" });
  for (const bin of BINS) {
    const pressed = phase.picked === bin.id;
    group.append(
      el("button", {
        type: "button",
        class: "choice bin",
        "aria-pressed": pressed ? "true" : "false",
        "data-bin": bin.id,
        click: () => onPick(bin.id),
      }, [bin.label]),
    );
  }
  return group;
}

function statementId(set: TwinSet, statement: TwinStatement): string {
  return `${set.id}#${statement.id}`;
}

function partIds(set: TwinSet): string[] {
  return [
    ...set.statements.map((statement) => statementId(set, statement)),
    `${set.id}#compare`,
    `${set.id}#details`,
  ];
}

function neitherIds(): string[] {
  return twinSets.flatMap((set) => set.statements.filter((statement) => statement.bin === "neither").map((statement) => statementId(set, statement)));
}

function stepLabel(phase: SortPhase | ComparePhase | DetailPhase, set: TwinSet): string {
  if (phase.name === "sort") return `${set.passage1.title} · Idea ${phase.step + 1} of ${set.statements.length}`;
  if (phase.name === "compare") return `${set.passage1.title} · Part A`;
  return `${set.passage1.title} · Part B`;
}

function findLine(lines: string[], phrase?: string): number {
  if (!phrase) return -1;
  const needle = phrase.toLowerCase();
  return lines.findIndex((line) => line.toLowerCase().includes(needle));
}

function hintIndexes(set: TwinSet, phase: Phase): { p1: number[]; p2: number[] } {
  const empty = { p1: [], p2: [] };
  if (!("hint" in phase) || phase.hint < 2) {
    if (phase.name === "details" && phase.revealed) {
      return {
        p1: [findLine(set.passage1.lines, set.compare.support.p1)].filter((n) => n >= 0),
        p2: [findLine(set.passage2.lines, set.compare.support.p2)].filter((n) => n >= 0),
      };
    }
    return empty;
  }
  if (phase.name === "sort") {
    const statement = set.statements[phase.step];
    if (statement.bin === "neither") return empty;
    return {
      p1: [findLine(set.passage1.lines, statement.anchor?.p1)].filter((n) => n >= 0),
      p2: [findLine(set.passage2.lines, statement.anchor?.p2)].filter((n) => n >= 0),
    };
  }
  if (phase.name === "compare" || phase.name === "details") {
    return {
      p1: [findLine(set.passage1.lines, set.compare.support.p1)].filter((n) => n >= 0),
      p2: [findLine(set.passage2.lines, set.compare.support.p2)].filter((n) => n >= 0),
    };
  }
  return empty;
}

function hintText(set: TwinSet, phase: SortPhase | ComparePhase | DetailPhase): string {
  if (phase.hint >= 2) {
    if (phase.name === "sort") {
      const statement = set.statements[phase.step];
      if (statement.bin === "neither") return "Try to point to that sentence. If it is not in either passage, choose Neither.";
      if (statement.bin === "both") return "Look at the highlighted line in each passage.";
      return statement.bin === "p1" ? "Look at the highlighted line in Passage 1." : "Look at the highlighted line in Passage 2.";
    }
    if (phase.name === "compare") return "Look at the highlighted lines. Which choice fits the question and both passages?";
    return "In each column, decide between the two highlighted details. Pick the one that supports your Part A answer.";
  }
  if (phase.name === "sort") return "Ask: is this idea in Passage 1, Passage 2, both, or not in either text?";
  if (phase.name === "compare") return "Check the choice against Passage 1. Then check it against Passage 2.";
  return "A detail can be in the passage and still not support your Part A answer.";
}
