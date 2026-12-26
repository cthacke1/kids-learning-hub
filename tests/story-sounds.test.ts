import assert from "node:assert/strict";
import { test } from "node:test";
import { Window } from "happy-dom";
import { buildRound, type StoryQuestion } from "../src/games/story-logic";

type SavedCall = { url: string; method: string; body?: string };

test("a miss highlights the answer, and two strong rounds earn the letter badge", async () => {
  const win = new Window({ url: "http://localhost/" });
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    Node: globalThis.Node,
    HTMLElement: globalThis.HTMLElement,
    fetch: globalThis.fetch,
  };
  const calls: SavedCall[] = [];
  globalThis.window = win as unknown as Window & typeof globalThis.window;
  globalThis.document = win.document as unknown as Document;
  globalThis.Node = win.Node as unknown as typeof Node;
  globalThis.HTMLElement = win.HTMLElement as unknown as typeof HTMLElement;
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    const body = typeof init?.body === "string" ? init.body : undefined;
    calls.push({ url, method, body });
    const payload = method === "GET" ? { progress: null } : { progress: { score: 0 } };
    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  }) as typeof fetch;

  const random = () => 0;
  const round = buildRound("letter-sounds", random);

  try {
    const { storySoundsPage } = await import("../src/games/story-sounds");
    const page = storySoundsPage({
      onExit: () => undefined,
      random,
      instant: true,
      everySecond: () => () => undefined,
    });
    (win.document.body as unknown as { append: (node: Node) => void }).append(page);
    await waitFor(() => labeled(page, "Play") != null);
    assert.equal(page.querySelector("input, textarea"), null);
    const locked = [...page.querySelectorAll("button")].find((button) => button.textContent?.includes("Beginning sounds"));
    assert.equal((locked as HTMLButtonElement | undefined)?.disabled, true);
    const harder = [...page.querySelectorAll("button")].find((button) => button.textContent?.includes("S and L blends"));
    assert.equal((harder as HTMLButtonElement | undefined)?.disabled, false);
    assert.match(page.textContent ?? "", /Harder levels/);
    assert.match(page.textContent ?? "", /Silent-e words/);
    assert.match(page.textContent ?? "", /Grade 1 heart words/);
    assert.match(page.textContent ?? "", /Vowel teams/);
    assert.match(page.textContent ?? "", /R-controlled vowels/);
    assert.match(page.textContent ?? "", /Diphthongs & vowel pairs/);
    assert.match(page.textContent ?? "", /Two-syllable words/);
    assert.match(page.textContent ?? "", /Word endings & prefixes/);
    const vowelLevel = [...page.querySelectorAll("button")].find((button) => button.textContent?.includes("Vowel teams"));
    const rLevel = [...page.querySelectorAll("button")].find((button) => button.textContent?.includes("R-controlled vowels"));
    const diphthongLevel = [...page.querySelectorAll("button")].find((button) => button.textContent?.includes("Diphthongs & vowel pairs"));
    const syllableLevel = [...page.querySelectorAll("button")].find((button) => button.textContent?.includes("Two-syllable words"));
    const endingLevel = [...page.querySelectorAll("button")].find((button) => button.textContent?.includes("Word endings & prefixes"));
    assert.equal((vowelLevel as HTMLButtonElement | undefined)?.disabled, false);
    assert.equal((rLevel as HTMLButtonElement | undefined)?.disabled, false);
    assert.equal((diphthongLevel as HTMLButtonElement | undefined)?.disabled, false);
    assert.equal((syllableLevel as HTMLButtonElement | undefined)?.disabled, false);
    assert.equal((endingLevel as HTMLButtonElement | undefined)?.disabled, false);

    click(page, "Play");
    playRound(page, round, true);
    click(page, "DROP");
    assert.match(page.textContent ?? "", /Play again/);
    assert.equal(/game over/i.test(page.textContent ?? ""), false);
    assert.equal(stars(page), "★ 7");
    await waitFor(() => calls.some((call) => savedTricky(call).length > 0));

    click(page, "Play again");
    playRound(page, round, false);
    click(page, "DROP");
    assert.match(page.textContent ?? "", /Letter listener/);
    assert.match(page.textContent ?? "", /Next: Beginning sounds/);
    await waitFor(() => calls.some((call) => call.method === "PUT" && call.body?.includes("Letter listener") && call.body?.includes("2 · Beginning sounds")));
    const mastered = [...calls].reverse().find((call) => call.method === "PUT" && call.body?.includes("Letter listener"));
    const body = JSON.parse(mastered?.body ?? "{}") as { score?: number; level?: string; badges?: string[] };
    assert.equal(body.score, 15);
    assert.equal(body.level, "2 · Beginning sounds");
    assert.ok(body.badges?.includes("Letter listener"));

    click(page, "Keep going");
    assert.match(step(page), /Beginning sounds · 1 of 8/);
    assert.equal(page.querySelector("input, textarea"), null);
  } finally {
    await win.happyDOM.close();
    globalThis.window = previous.window;
    globalThis.document = previous.document;
    globalThis.Node = previous.Node;
    globalThis.HTMLElement = previous.HTMLElement;
    globalThis.fetch = previous.fetch;
  }
});

function savedTricky(call: SavedCall): string[] {
  if (call.method !== "PUT" || !call.body) return [];
  const body = JSON.parse(call.body) as { state?: { tricky?: string[] } };
  return body.state?.tricky ?? [];
}

function step(root: ParentNode): string {
  return root.querySelector(".game-step")?.textContent ?? "";
}

function stars(root: ParentNode): string {
  return root.querySelector(".game-stars")?.textContent?.trim() ?? "";
}

function labeled(root: ParentNode, label: string): HTMLButtonElement | null {
  const found = [...root.querySelectorAll("button")].find((node) => node.textContent === label);
  if (!found || typeof (found as HTMLButtonElement).click !== "function") return null;
  return found as HTMLButtonElement;
}

function click(root: ParentNode, label: string): void {
  const button = labeled(root, label);
  if (!button) throw new Error(`No button labeled ${label}`);
  button.click();
}

function choose(root: ParentNode, id: string): void {
  const button = root.querySelector(`[data-choice="${id}"]`);
  if (!button || typeof (button as HTMLButtonElement).click !== "function") {
    throw new Error(`No choice ${id}`);
  }
  (button as HTMLButtonElement).click();
}

function playRound(root: ParentNode, round: StoryQuestion[], missFirst: boolean): void {
  round.forEach((question, index) => {
    assert.match(step(root), new RegExp(`${index + 1} of ${round.length}`));
    const target = missFirst && index === 0
      ? question.choices.find((choice) => choice.id !== question.answerId)
      : question.choices.find((choice) => choice.id === question.answerId);
    if (!target) throw new Error(`No target for ${question.id}`);
    choose(root, target.id);
    if (missFirst && index === 0) {
      const right = root.querySelector(`[data-choice="${question.answerId}"]`);
      assert.match(right?.className ?? "", /\bright\b/);
      assert.match(root.textContent ?? "", /Let's listen again/);
      assert.match(step(root), /1 of 8/);
    }
    click(root, index + 1 === round.length ? "Finish" : "Next");
  });
}

async function waitFor(ready: () => boolean): Promise<void> {
  for (let i = 0; i < 40; i += 1) {
    if (ready()) return;
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  throw new Error("Timed out waiting for Story Sounds");
}
