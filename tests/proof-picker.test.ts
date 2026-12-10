import assert from "node:assert/strict";
import { test } from "node:test";
import { Window } from "happy-dom";
import { proofItems } from "../src/games/proof-content";

type SavedCall = { url: string; method: string; body?: string };

test("proof picker stars update when a passage is finished, before the next one", async () => {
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

  try {
    const { proofPickerPage } = await import("../src/games/proof-picker");
    const page = proofPickerPage({ nickname: "Player", onExit: () => undefined });
    (win.document.body as unknown as { append: (node: Node) => void }).append(page);
    await waitFor(() => labeled(page, "Start") != null);
    click(page, "Start");

    answerPassage(page);
    assert.match(step(page), /Passage 1 of 3/);
    assert.equal(stars(page), "★ 2");
    await waitFor(() => calls.some((call) => call.method === "PUT" && call.body?.includes('"score":2')));

    click(page, "Next passage");
    assert.match(step(page), /Passage 2 of 3/);
    assert.equal(stars(page), "★ 2");

    answerPassage(page);
    assert.match(step(page), /Passage 2 of 3/);
    assert.equal(stars(page), "★ 4");
    await waitFor(() => calls.some((call) => call.method === "PUT" && call.body?.includes('"score":4')));
    await new Promise((resolve) => setTimeout(resolve, 20));
  } finally {
    await win.happyDOM.close();
    globalThis.window = previous.window;
    globalThis.document = previous.document;
    globalThis.Node = previous.Node;
    globalThis.HTMLElement = previous.HTMLElement;
    globalThis.fetch = previous.fetch;
  }
});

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

function answerPassage(root: ParentNode): void {
  const title = root.querySelector(".passage h2")?.textContent ?? "";
  const item = proofItems.find((entry) => entry.title === title);
  if (!item) throw new Error(`No passage titled ${title}`);
  const answer = item.choices.find((choice) => choice.id === item.answerId);
  if (!answer) throw new Error(`No answer for ${item.id}`);
  click(root, answer.text);
  click(root, "Check answer");
  for (const index of item.proof) click(root, item.lines[index]);
  click(root, "Check the line");
}

async function waitFor(ready: () => boolean): Promise<void> {
  for (let i = 0; i < 40; i += 1) {
    if (ready()) return;
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  throw new Error("Timed out waiting for Proof Picker");
}
