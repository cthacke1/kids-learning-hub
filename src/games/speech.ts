let active: HTMLButtonElement | null = null;

export function canSpeak(): boolean {
  if (typeof window === "undefined" || typeof SpeechSynthesisUtterance === "undefined") return false;
  const synth = window.speechSynthesis;
  return !!synth && typeof synth.speak === "function";
}

export function stopSpeaking(): void {
  try {
    if (typeof window !== "undefined") window.speechSynthesis?.cancel?.();
  } catch {
    /* The voice can already be gone. */
  }
  if (active) {
    active.setAttribute("aria-pressed", "false");
    active.textContent = active.dataset.label || "Read aloud";
    active = null;
  }
}

export function speak(text: string, rate = 0.92): void {
  if (!canSpeak() || !text.trim()) return;
  stopSpeaking();
  try {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = rate;
    window.speechSynthesis.speak(utterance);
  } catch {
    /* This device has no working voice. Tapping still works. */
  }
}

export function speakButton(label: string, text: string, options?: { className?: string; rate?: number }): HTMLButtonElement | null {
  if (!canSpeak()) return null;
  const button = document.createElement("button");
  button.type = "button";
  button.className = options?.className ?? "text speak";
  button.dataset.label = label;
  button.setAttribute("aria-pressed", "false");
  button.textContent = label;
  button.addEventListener("click", () => {
    if (active === button) {
      stopSpeaking();
      return;
    }
    stopSpeaking();
    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      utterance.rate = options?.rate ?? 0.95;
      utterance.onend = () => {
        if (active === button) stopSpeaking();
      };
      active = button;
      button.setAttribute("aria-pressed", "true");
      button.textContent = "Stop reading";
      window.speechSynthesis.speak(utterance);
    } catch {
      stopSpeaking();
    }
  });
  return button;
}
