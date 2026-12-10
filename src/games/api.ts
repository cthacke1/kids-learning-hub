import type { SavedProgress } from "../../shared/types";
import { countMastered, emptyState, parseState, type PoolItem, type ReadingState } from "./logic";

export class ProgressError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = "ProgressError";
    this.status = status;
  }
}

async function request(path: string, method: string, body?: unknown): Promise<SavedProgress | null> {
  const res = await fetch(path, {
    method,
    credentials: "same-origin",
    headers: { "content-type": "application/json", "x-playroom": "1" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string; progress?: SavedProgress | null };
  if (!res.ok) throw new ProgressError(res.status, data.error || "Couldn't save progress.");
  return data.progress ?? null;
}

export async function loadGameProgress(gameId: string): Promise<SavedProgress | null> {
  return request(`/api/play/progress/${gameId}`, "GET");
}

export async function loadReadingState(gameId: string): Promise<{ state: ReadingState; problem: string }> {
  try {
    const saved = await loadGameProgress(gameId);
    return { state: parseState(saved?.state ?? null), problem: "" };
  } catch (error) {
    const problem = error instanceof ProgressError ? error.message : "Couldn't load saved progress. You can still play.";
    return { state: emptyState(), problem };
  }
}

export async function saveHereProgress(
  gameId: string,
  progress: { level: number | string; score: number; badges: string[]; state: Record<string, unknown> },
): Promise<void> {
  await request(`/api/play/progress/${gameId}`, "PUT", progress);
}

export async function saveGameProgress(gameId: string, state: ReadingState, pool: PoolItem[], badges: string[]): Promise<void> {
  const payload = {
    level: countMastered(pool),
    score: state.stars,
    badges,
    state: JSON.parse(JSON.stringify(state)) as Record<string, unknown>,
  };
  await request(`/api/play/progress/${gameId}`, "PUT", payload);
}

