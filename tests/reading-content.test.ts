import assert from "node:assert/strict";
import { test } from "node:test";
import { findGame, isHere, originAllowed } from "../games.config";
import { proofItems } from "../src/games/proof-content";
import { twinSets } from "../src/games/twin-content";
import type { Topic } from "../src/games/types";

const TOPICS: Topic[] = ["space", "animals", "weather", "sports", "history", "everyday"];
const BANNED = [
  "burleigh",
  "floca",
  "moonshot",
  "one giant leap",
  "kangaroo",
  "armstrong",
  "aldrin",
  "navigating",
];

function blob(value: unknown): string {
  return JSON.stringify(value).toLowerCase();
}

function has(text: string, phrase: string): boolean {
  return text.toLowerCase().includes(phrase.toLowerCase());
}

test("proof passages are original, varied, and the proof line is not the nearby trap", () => {
  assert.ok(proofItems.length >= 12);
  const ids = new Set(proofItems.map((item) => item.id));
  assert.equal(ids.size, proofItems.length);
  assert.ok(proofItems.some((item) => item.kind === "poem"));
  assert.ok(proofItems.some((item) => item.kind === "info"));
  assert.ok(proofItems.some((item) => item.skill === "context-clue"));
  assert.ok(proofItems.some((item) => item.skill === "text-evidence"));
  for (const topic of TOPICS) assert.ok(proofItems.some((item) => item.topic === topic), topic);

  for (const item of proofItems) {
    assert.ok(item.lines.length >= 4);
    assert.equal(item.lineWhy.length, item.lines.length);
    assert.ok(item.proof.length >= 1);
    assert.ok(!item.proof.includes(item.trap));
    assert.equal(item.hintLines.length, 2);
    assert.ok(item.hintLines.some((index) => item.proof.includes(index)));
    assert.ok(item.hintLines.some((index) => !item.proof.includes(index)));
    const proofText = item.proof.map((index) => item.lines[index]).join(" ");
    assert.ok(has(proofText, item.proofPhrase), item.id);
    assert.equal(has(item.lines[item.trap], item.proofPhrase), false, item.id);
    assert.ok(item.lineWhy[item.trap].length > 20, item.id);
    for (const index of item.proof) assert.equal(item.lineWhy[index], "");
    const answer = item.choices.find((choice) => choice.id === item.answerId);
    assert.ok(answer, item.id);
    assert.equal(new Set(item.choices.map((choice) => choice.id)).size, item.choices.length);
    for (const choice of item.choices) {
      if (choice.id !== item.answerId) assert.ok(choice.why.length > 10, `${item.id} ${choice.id}`);
      if (choice.absent) assert.equal(has(item.lines.join("\n"), choice.absent), false, `${item.id} ${choice.absent}`);
    }
    assert.ok(item.hint1.length > 10 && item.hint2.length > 10);
    assert.ok(item.prove.length > 20);
  }
  const text = blob(proofItems);
  for (const word of BANNED) assert.equal(text.includes(word), false, word);
});

test("twin sets include neither, and each alike answer is supported by both passages", () => {
  assert.ok(twinSets.length >= 12);
  const ids = new Set(twinSets.map((set) => set.id));
  assert.equal(ids.size, twinSets.length);
  assert.ok(twinSets.some((set) => set.passage1.kind === "poem" || set.passage2.kind === "poem"));
  assert.ok(twinSets.some((set) => set.passage1.kind === "info" || set.passage2.kind === "info"));
  for (const topic of TOPICS) assert.ok(twinSets.some((set) => set.topic === topic), topic);

  for (const set of twinSets) {
    const p1 = set.passage1.lines.join("\n");
    const p2 = set.passage2.lines.join("\n");
    assert.ok(set.statements.some((statement) => statement.bin === "neither"), set.id);
    assert.ok(set.statements.some((statement) => statement.bin === "both"), set.id);
    const statementIds = new Set(set.statements.map((statement) => statement.id));
    assert.equal(statementIds.size, set.statements.length);
    for (const statement of set.statements) {
      if (statement.bin === "p1") {
        assert.ok(statement.anchor?.p1 && has(p1, statement.anchor.p1), `${set.id} ${statement.id}`);
        assert.equal(has(p2, statement.anchor?.p1 ?? ""), false, `${set.id} ${statement.id}`);
      }
      if (statement.bin === "p2") {
        assert.ok(statement.anchor?.p2 && has(p2, statement.anchor.p2), `${set.id} ${statement.id}`);
        assert.equal(has(p1, statement.anchor?.p2 ?? ""), false, `${set.id} ${statement.id}`);
      }
      if (statement.bin === "both") {
        assert.ok(statement.anchor?.p1 && has(p1, statement.anchor.p1), `${set.id} ${statement.id}`);
        assert.ok(statement.anchor?.p2 && has(p2, statement.anchor.p2), `${set.id} ${statement.id}`);
        assert.equal(has(p2, statement.anchor.p1), false, `${set.id} ${statement.id} p1 anchor`);
        assert.equal(has(p1, statement.anchor.p2), false, `${set.id} ${statement.id} p2 anchor`);
      }
      if (statement.bin === "neither") {
        assert.ok(statement.bait && statement.bait.length > 5, `${set.id} ${statement.id}`);
        assert.equal(has(p1, statement.bait ?? ""), false, `${set.id} bait`);
        assert.equal(has(p2, statement.bait ?? ""), false, `${set.id} bait`);
      }
    }
    const compare = set.compare.choices.find((choice) => choice.id === set.compare.answerId);
    assert.ok(compare, set.id);
    assert.ok(set.passage1.lines.includes(set.compare.support.p1), set.id);
    assert.ok(set.passage2.lines.includes(set.compare.support.p2), set.id);
    const p1Answer = set.details.p1.find((choice) => choice.id === set.details.p1Answer);
    const p2Answer = set.details.p2.find((choice) => choice.id === set.details.p2Answer);
    assert.equal(p1Answer?.text, set.compare.support.p1, set.id);
    assert.equal(p2Answer?.text, set.compare.support.p2, set.id);
    for (const choice of set.details.p1) assert.ok(set.passage1.lines.includes(choice.text), `${set.id} ${choice.id}`);
    for (const choice of set.details.p2) assert.ok(set.passage2.lines.includes(choice.text), `${set.id} ${choice.id}`);
    assert.notEqual(set.details.p1Answer, set.details.p1Trap);
    assert.notEqual(set.details.p2Answer, set.details.p2Trap);
    assert.ok(set.details.p1.some((choice) => choice.id === set.details.p1Trap));
    assert.ok(set.details.p2.some((choice) => choice.id === set.details.p2Trap));
    for (const choice of [...set.compare.choices, ...set.details.p1, ...set.details.p2]) {
      if (choice.absent) {
        assert.equal(has(`${p1}\n${p2}`, choice.absent), false, `${set.id} ${choice.absent}`);
      }
    }
  }
  const text = blob(twinSets);
  for (const word of BANNED) assert.equal(text.includes(word), false, word);
});

test("reading games are tiles inside Playroom and are not outside launch targets", () => {
  for (const id of ["proof-picker", "twin-texts"]) {
    const game = findGame(id);
    assert.ok(game);
    assert.equal(isHere(game), true);
    assert.equal(game.status, "ready");
    assert.equal(game.url, "");
    assert.equal(game.origin, "");
    assert.match(game.path ?? "", /^\/play\/[a-z0-9-]+$/);
    assert.equal(originAllowed(game, "https://example.com", true), false);
    assert.equal(originAllowed(game, "http://localhost:8888", true), false);
  }
  assert.notEqual(findGame("proof-picker")?.path, findGame("twin-texts")?.path);
});
