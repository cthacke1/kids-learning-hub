export type Topic = "space" | "animals" | "weather" | "sports" | "history" | "everyday";

export type PassageKind = "poem" | "info";

export type Choice = {
  id: string;
  text: string;
  /** Shown when this choice is not the answer. */
  why: string;
  /** A phrase that must not appear in the passage, for choices that are not in the text. */
  absent?: string;
};

export type ProofItem = {
  id: string;
  topic: Topic;
  kind: PassageKind;
  skill: "context-clue" | "text-evidence";
  title: string;
  lines: string[];
  question: string;
  choices: Choice[];
  answerId: string;
  /** Line indexes that prove the Part A answer. */
  proof: number[];
  /** A phrase from the proof line that the trap line does not contain. */
  proofPhrase: string;
  /** A nearby or true line that does not prove the answer. */
  trap: number;
  /** Same length as lines. Empty for proof lines. */
  lineWhy: string[];
  hint1: string;
  hint2: string;
  hintLines: [number, number];
  prove: string;
};

export type Bin = "p1" | "p2" | "both" | "neither";

export type TwinPassage = {
  title: string;
  kind: PassageKind;
  lines: string[];
};

export type TwinStatement = {
  id: string;
  text: string;
  bin: Bin;
  /** Phrases that locate the idea. p1-only ideas set p1, and so on. */
  anchor?: { p1?: string; p2?: string };
  /** Distinctive phrase that is not in either passage. Required for Neither. */
  bait?: string;
};

export type TwinSet = {
  id: string;
  topic: Topic;
  passage1: TwinPassage;
  passage2: TwinPassage;
  statements: TwinStatement[];
  compare: {
    prompt: string;
    choices: Choice[];
    answerId: string;
    /** Lines that support the correct Part A answer, one from each passage. */
    support: { p1: string; p2: string };
  };
  details: {
    prompt: string;
    p1: Choice[];
    p1Answer: string;
    p1Trap: string;
    p2: Choice[];
    p2Answer: string;
    p2Trap: string;
  };
};
