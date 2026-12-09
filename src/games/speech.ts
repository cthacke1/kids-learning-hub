let active: HTMLButtonElement | null = null;

export function canSpeak(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && typeof window.speechSynthesis.speak === "function";
}

export function stopSpeaking(): void {
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  if (active) {
    active.setAttribute("aria-pressed", "false");
    active.textContent = active.dataset.label || "Read aloud";
    active = null;
  }
}

export function speakButton(label: string, text: string): HTMLButtonElement | null {
  if (!canSpeak()) return null;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "text speak";
  button.dataset.label = label;
  button.setAttribute("aria-pressed", "false");
  button.textContent = label;
  button.addEventListener("click", () => {
    if (active === button) {
      stopSpeaking();
      return;
    }
    stopSpeaking();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 0.95;
    utterance.onend = () => {
      if (active === button) stopSpeaking();
    };
    active = button;
    button.setAttribute("aria-pressed", "true");
    button.textContent = "Stop reading";
    window.speechSynthesis.speak(utterance);
  });
  return button;
}
