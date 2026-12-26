import { bindPlaybackUnlock, unlockPlayback } from "./audio";

let active: HTMLButtonElement | null = null;
/** Chrome can garbage-collect an utterance that nothing references, which cuts speech off. */
let held: SpeechSynthesisUtterance | null = null;
let generation = 0;
let waitTimer = 0;
let cancelledAt = 0;
let voicesBound = false;

type SpeakHooks = {
  onend?: () => void;
  onerror?: () => void;
};

export function canSpeak(): boolean {
  if (typeof window === "undefined" || typeof SpeechSynthesisUtterance === "undefined") return false;
  const synth = window.speechSynthesis;
  return !!synth && typeof synth.speak === "function";
}

function synth(): SpeechSynthesis | null {
  if (!canSpeak()) return null;
  return window.speechSynthesis;
}

function busy(voice: SpeechSynthesis): boolean {
  return voice.speaking === true || voice.pending === true;
}

function warmVoices(voice: SpeechSynthesis): void {
  try {
    voice.getVoices();
  } catch {
    /* Voices can arrive later. */
  }
  if (voicesBound || typeof voice.addEventListener !== "function") return;
  voicesBound = true;
  voice.addEventListener("voiceschanged", () => {
    warmVoices(voice);
  });
}

function resumeVoice(voice: SpeechSynthesis): void {
  try {
    if (voice.paused) voice.resume();
  } catch {
    /* Resume is missing on some devices. */
  }
}

function cancelIfBusy(voice: SpeechSynthesis): void {
  if (!busy(voice)) return;
  try {
    voice.cancel();
    cancelledAt = Date.now();
  } catch {
    /* The voice can already be gone. */
  }
}

function resetButton(): void {
  if (!active) return;
  active.setAttribute("aria-pressed", "false");
  active.textContent = active.dataset.label || "Read aloud";
  active = null;
}

function englishVoice(voice: SpeechSynthesis): SpeechSynthesisVoice | null {
  let voices: SpeechSynthesisVoice[] = [];
  try {
    voices = voice.getVoices();
  } catch {
    return null;
  }
  if (!voices.length) return null;
  return voices.find((item) => item.lang.toLowerCase().startsWith("en-us") && item.localService)
    ?? voices.find((item) => item.lang.toLowerCase().startsWith("en"))
    ?? null;
}

/** iPhone can swallow the end of a very short line. A period is not spoken as a word. */
function spokenText(text: string): string {
  const trimmed = text.trim();
  if (trimmed.length > 3 || /[.!?]$/.test(trimmed)) return trimmed;
  return `${trimmed}.`;
}

function clearWait(): void {
  if (!waitTimer) return;
  if (typeof window !== "undefined") window.clearTimeout(waitTimer);
  waitTimer = 0;
}

export function stopSpeaking(): void {
  generation += 1;
  clearWait();
  const voice = synth();
  if (voice) cancelIfBusy(voice);
  held = null;
  resetButton();
}

function startUtterance(text: string, rate: number, hooks: SpeakHooks | undefined, gen: number): void {
  if (gen !== generation) return;
  const voice = synth();
  if (!voice) return;
  unlockPlayback();
  warmVoices(voice);
  resumeVoice(voice);
  try {
    const utterance = new SpeechSynthesisUtterance(spokenText(text));
    utterance.lang = "en-US";
    utterance.rate = rate;
    utterance.volume = 1;
    utterance.pitch = 1;
    const chosen = englishVoice(voice);
    if (chosen) utterance.voice = chosen;
    utterance.onend = () => {
      if (held === utterance) held = null;
      hooks?.onend?.();
    };
    utterance.onerror = () => {
      if (held === utterance) held = null;
      hooks?.onerror?.();
    };
    held = utterance;
    voice.speak(utterance);
    resumeVoice(voice);
  } catch {
    held = null;
    hooks?.onerror?.();
  }
}

export function speak(text: string, rate = 0.92, hooks?: SpeakHooks): void {
  if (!canSpeak() || !text.trim()) return;
  const voice = synth();
  if (!voice) return;
  bindPlaybackUnlock();
  unlockPlayback();
  warmVoices(voice);

  generation += 1;
  const gen = generation;
  clearWait();

  const recentlyCancelled = Date.now() - cancelledAt < 120;
  if (busy(voice) || recentlyCancelled) {
    cancelIfBusy(voice);
    waitTimer = window.setTimeout(() => {
      waitTimer = 0;
      startUtterance(text, rate, hooks, gen);
    }, 60);
    return;
  }

  startUtterance(text, rate, hooks, gen);
}

export function speakButton(label: string, text: string, options?: { className?: string; rate?: number; onerror?: () => void }): HTMLButtonElement | null {
  if (!canSpeak()) return null;
  bindPlaybackUnlock();
  const button = document.createElement("button");
  button.type = "button";
  button.className = options?.className ?? "text speak";
  button.dataset.label = label;
  button.setAttribute("aria-pressed", "false");
  button.textContent = label;
  button.addEventListener("click", () => {
    unlockPlayback();
    if (active === button) {
      stopSpeaking();
      return;
    }
    if (active) resetButton();
    active = button;
    button.setAttribute("aria-pressed", "true");
    button.textContent = "Stop reading";
    speak(text, options?.rate ?? 0.95, {
      onend: () => {
        if (active === button) stopSpeaking();
      },
      onerror: () => {
        options?.onerror?.();
        if (active === button) stopSpeaking();
      },
    });
  });
  return button;
}

export function prepareSpeech(): void {
  bindPlaybackUnlock();
  const voice = synth();
  if (voice) warmVoices(voice);
}
