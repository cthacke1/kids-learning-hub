import assert from "node:assert/strict";
import { test } from "node:test";
import {
  emptyState,
  finishSession,
  firstExtra,
  gradeLines,
  markItem,
  neitherFirstCount,
  parseState,
  pickSession,
  proofBadgeLabels,
  sortMiss,
  starsFor,
  twinBadgeLabels,
  type ReadingState,
} from "../src/games/logic";

test("first-try skill stats stay put and review clears after a later success", () => {
  let state = emptyState();
  state = markItem(state, { id: "porch-glimmer", skill: "context-clue", success: false, stars: 0, review: true });
  assert.equal(state.skills["context-clue"]?.n, 1);
  assert.equal(state.skills["context-clue"]?.first, 0);
  assert.equal(state.items["porch-glimmer"]?.first, false);
  assert.equal(state.items["porch-glimmer"]?.review, true);
  state = markItem(state, { id: "porch-glimmer", skill: "context-clue", success: true, stars: 1, review: false });
  assert.equal(state.skills["context-clue"]?.n, 1);
  assert.equal(state.skills["context-clue"]?.first, 0);
  assert.equal(state.items["porch-glimmer"]?.first, false);
  assert.equal(state.items["porch-glimmer"]?.review, false);
  assert.equal(state.items["porch-glimmer"]?.tries, 2);
  assert.equal(state.stars, 1);
});

test("stars are awarded for a first-try success and a cleared review, not for replaying a mastered item", () => {
  const fresh = emptyState();
  assert.equal(starsFor(undefined, true, 2), 2);
  assert.equal(starsFor(undefined, false, 2), 0);
  const missed = markItem(fresh, { id: "quiet-owls", skill: "text-evidence", success: false, stars: 0 });
  assert.equal(starsFor(missed.items["quiet-owls"], true, 2), 1);
  const cleared = markItem(missed, { id: "quiet-owls", skill: "text-evidence", success: true, stars: 1, review: false });
  assert.equal(starsFor(cleared.items["quiet-owls"], true, 2), 0);
});

test("review items are chosen before new ones", () => {
  const state = markItem(emptyState(), { id: "b", skill: "text-evidence", success: false, stars: 0 });
  const picked = pickSession(
    [
      { id: "a", review: false, seen: false },
      { id: "b", review: true, seen: true },
      { id: "c", review: false, seen: true },
    ],
    2,
    () => 0,
  );
  assert.equal(picked[0], "b");
  assert.equal(picked.length, 2);
  assert.equal(pickSession([{ id: "a", review: false, seen: false }], 3, () => 0).join(","), "a");
  assert.deepEqual(state.items.b?.review, true);
});

test("line grading tells an extra line from a missing one", () => {
  assert.equal(gradeLines([], [1]), "empty");
  assert.equal(gradeLines([1], [1]), "exact");
  assert.equal(gradeLines([1, 3], [1]), "extra");
  assert.equal(gradeLines([2], [2, 3]), "missing");
  assert.equal(gradeLines([0, 2], [2, 3]), "extra");
  assert.equal(firstExtra([0, 2], [2, 3]), 0);
  assert.equal(firstExtra([2, 3], [2, 3]), null);
});

test("a neither miss does not name the bin until the answer is revealed", () => {
  const first = sortMiss("neither", "p1", false);
  assert.equal(first.includes("Neither"), false);
  assert.match(sortMiss("neither", "p1", true), /not in either passage/);
  assert.match(sortMiss("both", "p1", false), /each passage/);
  assert.match(sortMiss("p2", "p1", true), /Passage 2/);
});

test("badges and saved state round-trip", () => {
  let state: ReadingState = emptyState();
  state = markItem(state, { id: "moon-light#house", skill: "text-sort", success: true, stars: 1 });
  state = markItem(state, { id: "rain-day#ten", skill: "text-sort", success: true, stars: 1 });
  state = markItem(state, { id: "moon-light#compare", skill: "compare", success: true, stars: 1 });
  state = markItem(state, { id: "moon-light#details", skill: "two-details", success: true, stars: 1 });
  state = finishSession(state, true);
  state = { ...state, stars: 8 };
  const labels = twinBadgeLabels(state, neitherFirstCount(state, ["moon-light#house", "rain-day#ten"]));
  assert.ok(labels.includes("Not in the text"));
  assert.ok(labels.includes("Alike or different"));
  assert.ok(labels.includes("Both sides"));
  assert.ok(labels.includes("Twin star"));
  for (const label of labels) assert.ok(label.length <= 40);

  const parsed = parseState(JSON.parse(JSON.stringify(state)));
  assert.equal(parsed.skills["text-sort"]?.first, 2);
  assert.equal(parsed.perfect, 1);
  assert.deepEqual(parseState({ v: 2, stars: 9 }), emptyState());
  assert.equal(parseState({ v: 1, stars: -4, items: { "../x": { tries: 1, first: true, review: false } } }).stars, 0);

  let proof = emptyState();
  proof = markItem(proof, { id: "porch-glimmer", skill: "context-clue", success: true, stars: 2 });
  for (let i = 0; i < 4; i += 1) {
    proof = markItem(proof, { id: `evidence-${i}`, skill: "text-evidence", success: true, stars: 2 });
  }
  proof = finishSession(proof, true);
  const proofLabels = proofBadgeLabels(proof);
  assert.deepEqual(proofLabels, ["First clue", "Proof finder", "Careful reader", "Star reader"]);
});
