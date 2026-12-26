/** Device playback helpers. Sounds are generated here. Nothing is recorded or uploaded. */

type AudioSessionNav = Navigator & { audioSession?: { type: string } };

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

let ctx: AudioContext | null = null;
let silent: HTMLAudioElement | null = null;
let bound = false;

/** Tiny silent WAV so older iPhone Safari can treat the page as media playback. */
const SILENT_WAV = "/silent.wav";

export function playbackSession(): void {
  try {
    const nav = navigator as AudioSessionNav;
    if (nav.audioSession && nav.audioSession.type !== "playback") nav.audioSession.type = "playback";
  } catch {
    /* This browser has no audio session switch. */
  }
}

export function audioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
  if (!Ctx) return null;
  try {
    if (!ctx || ctx.state === "closed") ctx = new Ctx();
    return ctx;
  } catch {
    return null;
  }
}

function playSilentLoop(): void {
  if (typeof Audio === "undefined") return;
  try {
    if (!silent) {
      silent = new Audio(SILENT_WAV);
      silent.setAttribute("playsinline", "true");
      silent.loop = true;
      silent.preload = "auto";
      silent.volume = 0.01;
    }
    const play = silent.play();
    if (play && typeof play.catch === "function") void play.catch(() => undefined);
  } catch {
    /* Autoplay can wait for the next tap. */
  }
}

/** Call from a tap so phones will play speech and game sounds, including in silent mode. */
export function unlockPlayback(): void {
  playbackSession();
  playSilentLoop();
  const audio = audioContext();
  if (audio && audio.state === "suspended") void audio.resume();
  try {
    if (typeof window !== "undefined" && window.speechSynthesis?.paused) window.speechSynthesis.resume();
  } catch {
    /* The voice can already be gone. */
  }
}

export function bindPlaybackUnlock(): void {
  if (bound || typeof window === "undefined") return;
  bound = true;
  const unlock = () => unlockPlayback();
  window.addEventListener("pointerdown", unlock, { capture: true, passive: true });
  window.addEventListener("touchend", unlock, { capture: true, passive: true });
  window.addEventListener("keydown", unlock, { capture: true });
}

export async function resumeAudio(): Promise<AudioContext | null> {
  unlockPlayback();
  const audio = audioContext();
  if (!audio) return null;
  if (audio.state === "suspended") {
    try {
      await audio.resume();
    } catch {
      return audio;
    }
  }
  return audio;
}
