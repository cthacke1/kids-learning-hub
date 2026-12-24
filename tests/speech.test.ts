import assert from "node:assert/strict";
import { test } from "node:test";
import { Window } from "happy-dom";
import { readFileSync } from "node:fs";
import { buildRound } from "../src/games/story-logic";

type SpeakCall = { text: string; volume: number; rate: number };

class FakeUtterance {
  text: string;
  lang = "";
  rate = 1;
  volume = 1;
  pitch = 1;
  voice: SpeechSynthesisVoice | null = null;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(text: string) {
    this.text = text;
  }
}

function installSpeech(win: Window) {
  const calls: string[] = [];
  const spoken: SpeakCall[] = [];
  const synth = {
    speaking: false,
    pending: false,
    paused: false,
    cancel() {
      calls.push("cancel");
      this.speaking = false;
      this.pending = false;
    },
    failNext: false,
    speak(utterance: FakeUtterance) {
      calls.push(`speak:${utterance.text}`);
      spoken.push({ text: utterance.text, volume: utterance.volume, rate: utterance.rate });
      this.speaking = true;
      this.pending = false;
      if (this.failNext) {
        this.failNext = false;
        this.speaking = false;
        queueMicrotask(() => utterance.onerror?.());
      }
    },
    resume() {
      calls.push("resume");
      this.paused = false;
    },
    getVoices() {
      return [{ lang: "en-US", localService: true, name: "Test Voice", default: true, voiceURI: "test" }];
    },
    addEventListener() {
      /* Voices are already ready in this mock. */
    },
  };

  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    Node: globalThis.Node,
    HTMLElement: globalThis.HTMLElement,
    SpeechSynthesisUtterance: globalThis.SpeechSynthesisUtterance,
    speechSynthesis: globalThis.speechSynthesis,
    fetch: globalThis.fetch,
  };

  globalThis.window = win as unknown as Window & typeof globalThis.window;
  globalThis.document = win.document as unknown as Document;
  globalThis.Node = win.Node as unknown as typeof Node;
  globalThis.HTMLElement = win.HTMLElement as unknown as typeof HTMLElement;
  globalThis.SpeechSynthesisUtterance = FakeUtterance as unknown as typeof SpeechSynthesisUtterance;
  globalThis.speechSynthesis = synth as unknown as SpeechSynthesis;
  (win as unknown as { speechSynthesis: typeof synth }).speechSynthesis = synth;
  (win as unknown as { SpeechSynthesisUtterance: typeof FakeUtterance }).SpeechSynthesisUtterance = FakeUtterance;

  return {
    calls,
    spoken,
    synth,
    restore() {
      globalThis.window = previous.window;
      globalThis.document = previous.document;
      globalThis.Node = previous.Node;
      globalThis.HTMLElement = previous.HTMLElement;
      globalThis.SpeechSynthesisUtterance = previous.SpeechSynthesisUtterance;
      globalThis.speechSynthesis = previous.speechSynthesis;
      globalThis.fetch = previous.fetch;
    },
  };
}

async function settleSpeech(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 150));
}

test("speak does not cancel when nothing is playing, and keeps volume up", async () => {
  const win = new Window({ url: "http://localhost/" });
  const mock = installSpeech(win);
  try {
    const { speak, stopSpeaking } = await import("../src/games/speech");
    stopSpeaking();
    await settleSpeech();
    mock.calls.length = 0;
    speak("Which letter says ah, like apple?", 0.88);
    assert.deepEqual(mock.calls.filter((call) => call === "cancel"), []);
    assert.equal(mock.spoken.at(-1)?.text, "Which letter says ah, like apple?");
    assert.equal(mock.spoken.at(-1)?.volume, 1);
    assert.equal(mock.synth.speaking, true);
  } finally {
    mock.restore();
    await win.happyDOM.close();
  }
});

test("a paused voice is resumed before speaking", async () => {
  const win = new Window({ url: "http://localhost/" });
  const mock = installSpeech(win);
  mock.synth.paused = true;
  try {
    const { speak, stopSpeaking } = await import("../src/games/speech");
    stopSpeaking();
    await settleSpeech();
    mock.calls.length = 0;
    speak("Tap the letter.");
    assert.ok(mock.calls.includes("resume"));
    assert.equal(mock.spoken.at(-1)?.text, "Tap the letter.");
    assert.equal(mock.synth.paused, false);
  } finally {
    mock.restore();
    await win.happyDOM.close();
  }
});

test("replacing a line waits after cancel so phones still hear the new prompt", async () => {
  const win = new Window({ url: "http://localhost/" });
  const mock = installSpeech(win);
  try {
    const { speak, stopSpeaking } = await import("../src/games/speech");
    stopSpeaking();
    await settleSpeech();
    speak("First line.");
    mock.calls.length = 0;
    speak("Second line.");
    assert.ok(mock.calls.includes("cancel"));
    assert.equal(mock.spoken.at(-1)?.text, "First line.");
    await settleSpeech();
    assert.equal(mock.spoken.at(-1)?.text, "Second line.");
    stopSpeaking();
  } finally {
    mock.restore();
    await win.happyDOM.close();
  }
});

test("Hear it again speaks from the tap, and a second tap stops", async () => {
  const win = new Window({ url: "http://localhost/" });
  const mock = installSpeech(win);
  try {
    const { speakButton, stopSpeaking } = await import("../src/games/speech");
    stopSpeaking();
    await settleSpeech();
    const button = speakButton("Hear it again", "Find the word. said.");
    assert.ok(button);
    button.click();
    assert.equal(button.textContent, "Stop reading");
    assert.equal(mock.spoken.at(-1)?.text, "Find the word. said.");
    button.click();
    assert.equal(button.textContent, "Hear it again");
    assert.equal(mock.synth.speaking, false);
  } finally {
    mock.restore();
    await win.happyDOM.close();
  }
});

test("Story Sounds Play and Hear it again speak the prompt", async () => {
  const win = new Window({ url: "http://localhost/" });
  const mock = installSpeech(win);
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const method = init?.method ?? "GET";
    const payload = method === "GET" ? { progress: null } : { progress: { score: 0 } };
    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  }) as typeof fetch;

  const random = () => 0;
  const round = buildRound("letter-sounds", random);

  try {
    const { stopSpeaking } = await import("../src/games/speech");
    stopSpeaking();
    await settleSpeech();
    const { storySoundsPage } = await import("../src/games/story-sounds");
    const page = storySoundsPage({
      onExit: () => undefined,
      random,
      instant: true,
      everySecond: () => () => undefined,
    });
    (win.document.body as unknown as { append: (node: Node) => void }).append(page);
    await waitFor(() => labeled(page, "Play") != null);
    assert.ok(labeled(page, "Hear it again"));
    mock.spoken.length = 0;
    labeled(page, "Play")?.click();
    assert.equal(mock.spoken.at(-1)?.text, round[0]?.prompt);
    assert.equal(mock.spoken.at(-1)?.volume, 1);
    mock.synth.speaking = false;
    await settleSpeech();
    mock.spoken.length = 0;
    labeled(page, "Hear it again")?.click();
    assert.equal(mock.spoken.at(-1)?.text, round[0]?.prompt);
    const answer = round[0]?.choices.find((choice) => choice.id === round[0]?.answerId);
    assert.ok(answer);
    const choice = page.querySelector(`[data-choice="${answer.id}"]`) as HTMLButtonElement | null;
    choice?.click();
    await settleSpeech();
    assert.match(mock.spoken.at(-1)?.text ?? "", /^Yes!/);
    labeled(page, "Next")?.click();
    await settleSpeech();
    assert.equal(mock.spoken.at(-1)?.text, round[1]?.prompt);
  } finally {
    mock.restore();
    await win.happyDOM.close();
  }
});

test("the silent unlock clip is a same-origin file the page is allowed to play", () => {
  const wav = readFileSync(new URL("../public/silent.wav", import.meta.url));
  assert.equal(wav.subarray(0, 4).toString("ascii"), "RIFF");
  assert.ok(wav.length > 44, "silent unlock clip needs real samples");
  assert.ok(wav.readUInt32LE(40) > 0, "silent unlock clip cannot be empty");
  const audio = readFileSync(new URL("../src/games/audio.ts", import.meta.url), "utf8");
  assert.match(audio, /\/silent\.wav/);
  assert.equal(audio.includes("data:audio"), false);
  const headers = readFileSync(new URL("../netlify.toml", import.meta.url), "utf8");
  assert.match(headers, /default-src 'self'/);
});

test("Story Sounds shows the prompt if the device voice fails", async () => {
  const win = new Window({ url: "http://localhost/" });
  const mock = installSpeech(win);
  mock.synth.failNext = true;
  globalThis.fetch = (async () => new Response(JSON.stringify({ progress: null }), {
    status: 200,
    headers: { "content-type": "application/json" },
  })) as typeof fetch;
  const random = () => 0;
  const round = buildRound("letter-sounds", random);
  try {
    const { stopSpeaking } = await import("../src/games/speech");
    stopSpeaking();
    await settleSpeech();
    const { storySoundsPage } = await import("../src/games/story-sounds");
    const page = storySoundsPage({
      onExit: () => undefined,
      random,
      instant: true,
      everySecond: () => () => undefined,
    });
    (win.document.body as unknown as { append: (node: Node) => void }).append(page);
    await waitFor(() => labeled(page, "Play") != null);
    labeled(page, "Play")?.click();
    await waitFor(() => page.querySelector(".story-spoken") != null);
    assert.equal(page.querySelector(".story-spoken")?.textContent, round[0]?.prompt);
    assert.match(page.textContent ?? "", /Tap the letter/);
  } finally {
    mock.restore();
    await win.happyDOM.close();
  }
});

test("a device with no speech still shows the Story Sounds prompt", async () => {
  const win = new Window({ url: "http://localhost/" });
  const previous = {
    window: globalThis.window,
    document: globalThis.document,
    Node: globalThis.Node,
    HTMLElement: globalThis.HTMLElement,
    fetch: globalThis.fetch,
  };
  globalThis.window = win as unknown as Window & typeof globalThis.window;
  globalThis.document = win.document as unknown as Document;
  globalThis.Node = win.Node as unknown as typeof Node;
  globalThis.HTMLElement = win.HTMLElement as unknown as typeof HTMLElement;
  globalThis.fetch = (async () => new Response(JSON.stringify({ progress: null }), {
    status: 200,
    headers: { "content-type": "application/json" },
  })) as typeof fetch;

  try {
    const { storySoundsPage } = await import("../src/games/story-sounds");
    const page = storySoundsPage({
      onExit: () => undefined,
      random: () => 0,
      instant: true,
      everySecond: () => () => undefined,
    });
    (win.document.body as unknown as { append: (node: Node) => void }).append(page);
    await waitFor(() => labeled(page, "Play") != null);
    assert.equal(labeled(page, "Hear it again"), null);
    assert.match(page.textContent ?? "", /Tap play/);
    labeled(page, "Play")?.click();
    const round = buildRound("letter-sounds", () => 0);
    assert.match(page.textContent ?? "", new RegExp(round[0]?.prompt.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") ?? "Which letter"));
  } finally {
    await win.happyDOM.close();
    globalThis.window = previous.window;
    globalThis.document = previous.document;
    globalThis.Node = previous.Node;
    globalThis.HTMLElement = previous.HTMLElement;
    globalThis.fetch = previous.fetch;
  }
});

function labeled(root: ParentNode, label: string): HTMLButtonElement | null {
  const found = [...root.querySelectorAll("button")].find((node) => node.textContent === label);
  if (!found || typeof (found as HTMLButtonElement).click !== "function") return null;
  return found as HTMLButtonElement;
}

async function waitFor(ready: () => boolean): Promise<void> {
  for (let i = 0; i < 40; i += 1) {
    if (ready()) return;
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  throw new Error("Timed out waiting for Story Sounds");
}
