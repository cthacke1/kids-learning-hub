import { randomBytes, randomUUID } from "node:crypto";
import { findGame, games, originAllowed, withLaunchCode } from "../games.config";
import { HubError } from "./errors";
import { accountId } from "./ids";
import { CODE_TTL_MS, GAME_TTL_MS, MAX_KIDS, MAX_PIN_FAILS, PIN_LOCK_MS, PLAY_TTL_MS } from "./limits";
import { hashPin, verifyPin } from "./pins";
import type { Store } from "./store";
import { signClaims, verifyClaims } from "./tokens";
import type { KidRecord, ParentReport, ProgressRecord, PublicKid } from "./types";
import { parseKidWrite, parseProgressPatch } from "./validate";

type LaunchCode = {
  sub: string;
  kid: string;
  game: string;
  exp: number;
  used: boolean;
};

type PinLock = {
  fails: number;
  lockedUntil: number | null;
};

const KID_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CODE_RE = /^[A-Za-z0-9_-]{40,80}$/;

function publicKid(kid: KidRecord): PublicKid {
  return {
    id: kid.id,
    nickname: kid.nickname,
    avatar: kid.avatar,
    ageOrGrade: kid.ageOrGrade,
    hasPin: Boolean(kid.pinHash),
  };
}

export class Playroom {
  constructor(
    private readonly store: Store,
    private readonly secret: string,
    private readonly options: { isDev: boolean; now: () => number },
  ) {}

  private now(): number {
    return this.options.now();
  }

  private account(userId: string): string {
    const id = accountId(userId);
    if (!/^[A-Za-z0-9_-]{1,80}$/.test(id)) {
      throw new HubError(400, "That account can't be used.", "bad_user");
    }
    return id;
  }

  private requireKidId(kidId: string): string {
    const id = kidId.toLowerCase();
    if (!KID_ID.test(id)) throw new HubError(404, "That player isn't on this account.", "no_kid");
    return id;
  }

  private kidKey(userId: string, kidId: string): string {
    return `${this.account(userId)}/kid/${this.requireKidId(kidId)}`;
  }

  private progressKey(userId: string, kidId: string, gameId: string): string {
    if (!/^[a-z0-9-]{1,40}$/.test(gameId)) throw new HubError(404, "That game isn't on the shelf.", "no_game");
    return `${this.account(userId)}/progress/${this.requireKidId(kidId)}/${gameId}`;
  }

  private pinKey(userId: string, kidId: string): string {
    return `${this.account(userId)}/pinlock/${this.requireKidId(kidId)}`;
  }

  private async loadKid(userId: string, kidId: string): Promise<KidRecord> {
    const row = await this.store.get<KidRecord>(this.kidKey(userId, kidId));
    if (!row?.value?.id) throw new HubError(404, "That player isn't on this account.", "no_kid");
    return row.value;
  }

  private async records(userId: string): Promise<KidRecord[]> {
    const prefix = `${this.account(userId)}/kid/`;
    const keys = (await this.store.list(prefix)).filter((key) => key.startsWith(prefix));
    const rows = await Promise.all(keys.map((key) => this.store.get<KidRecord>(key)));
    return rows
      .map((row) => row?.value)
      .filter((kid): kid is KidRecord => !!kid && typeof kid.id === "string" && typeof kid.nickname === "string")
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async listKids(userId: string): Promise<PublicKid[]> {
    return (await this.records(userId)).map(publicKid);
  }

  async createKid(userId: string, body: unknown): Promise<PublicKid> {
    const input = parseKidWrite(body);
    const existing = await this.records(userId);
    if (existing.length >= MAX_KIDS) {
      throw new HubError(400, "This account already has 8 players.", "too_many_kids");
    }
    const nowIso = new Date(this.now()).toISOString();
    const kid: KidRecord = {
      id: randomUUID(),
      nickname: input.nickname,
      avatar: input.avatar,
      ageOrGrade: input.ageOrGrade,
      pinHash: input.pin ? await hashPin(input.pin) : null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    await this.store.set(this.kidKey(userId, kid.id), kid);
    return publicKid(kid);
  }

  async updateKid(userId: string, kidId: string, body: unknown): Promise<PublicKid> {
    const input = parseKidWrite(body);
    const kid = await this.loadKid(userId, kidId);
    let pinHash = kid.pinHash;
    if (input.pin === null) pinHash = null;
    else if (typeof input.pin === "string") pinHash = await hashPin(input.pin);
    const next: KidRecord = {
      ...kid,
      nickname: input.nickname,
      avatar: input.avatar,
      ageOrGrade: input.ageOrGrade,
      pinHash,
      updatedAt: new Date(this.now()).toISOString(),
    };
    await this.store.set(this.kidKey(userId, kid.id), next);
    if (input.pin === null) await this.store.delete(this.pinKey(userId, kid.id));
    return publicKid(next);
  }

  async deleteKid(userId: string, kidId: string): Promise<void> {
    const kid = await this.loadKid(userId, kidId);
    const account = this.account(userId);
    const prefix = `${account}/progress/${kid.id}/`;
    const keys = (await this.store.list(prefix)).filter((key) => key.startsWith(prefix));
    await Promise.all([
      ...keys.map((key) => this.store.delete(key)),
      this.store.delete(this.kidKey(userId, kid.id)),
      this.store.delete(this.pinKey(userId, kid.id)),
    ]);
  }

  async deleteAccount(userId: string): Promise<void> {
    const prefix = `${this.account(userId)}/`;
    const keys = (await this.store.list(prefix)).filter((key) => key.startsWith(prefix));
    await Promise.all(keys.map((key) => this.store.delete(key)));
  }

  async startPlay(userId: string, kidId: string, pin: unknown): Promise<{ kid: PublicKid; token: string }> {
    const kid = await this.loadKid(userId, kidId);
    await this.checkPin(userId, kid, pin);
    const token = signClaims(
      { purpose: "play", sub: this.account(userId), kid: kid.id },
      this.secret,
      PLAY_TTL_MS,
      this.now(),
    );
    return { kid: publicKid(kid), token };
  }

  async readPlay(userId: string, token: string | null): Promise<PublicKid | null> {
    if (!token) return null;
    const claims = verifyClaims(token, this.secret, this.now(), "play");
    if (!claims?.kid || claims.sub !== this.account(userId)) return null;
    try {
      return publicKid(await this.loadKid(userId, claims.kid));
    } catch {
      return null;
    }
  }

  async parentReport(userId: string): Promise<ParentReport> {
    const kids = await this.records(userId);
    const ready = games.filter((game) => game.status === "ready");
    const reports = await Promise.all(
      kids.map(async (kid) => {
        const gameViews = await Promise.all(
          ready.map(async (game) => {
            const row = await this.store.get<ProgressRecord>(this.progressKey(userId, kid.id, game.id));
            return {
              id: game.id,
              title: game.title,
              progress: row
                ? {
                    level: row.value.level,
                    score: row.value.score,
                    badges: row.value.badges,
                    lastPlayed: row.value.lastPlayed,
                    ...(game.id === "story-sounds" ? { state: row.value.state } : {}),
                  }
                : null,
            };
          }),
        );
        return { ...publicKid(kid), games: gameViews };
      }),
    );
    return { kids: reports };
  }

  async launch(userId: string, kidId: string, gameId: unknown): Promise<{ url: string; expiresAt: string }> {
    if (typeof gameId !== "string") throw new HubError(400, "Choose a game.", "no_game");
    const game = findGame(gameId);
    if (!game || game.status !== "ready") {
      throw new HubError(404, "That game isn't ready yet.", "no_game");
    }
    if (game.placement === "here") {
      throw new HubError(404, "That game opens inside Playroom.", "no_game");
    }
    if (!game.url) {
      throw new HubError(404, "That game isn't ready yet.", "no_game");
    }
    const kid = await this.loadKid(userId, kidId);
    const code = randomBytes(32).toString("base64url");
    const exp = this.now() + CODE_TTL_MS;
    await this.store.set(`launch/${code}`, {
      sub: this.account(userId),
      kid: kid.id,
      game: game.id,
      exp,
      used: false,
    } satisfies LaunchCode);
    return { url: withLaunchCode(game.url, code), expiresAt: new Date(exp).toISOString() };
  }

  async exchange(rawCode: unknown, origin: string | null) {
    if (typeof rawCode !== "string" || !CODE_RE.test(rawCode)) {
      throw new HubError(401, "That play link isn't valid. Open the game from Playroom again.", "bad_code");
    }
    const key = `launch/${rawCode}`;
    const row = await this.store.get<LaunchCode>(key);
    if (!row) {
      throw new HubError(401, "That play link isn't valid. Open the game from Playroom again.", "bad_code");
    }
    if (row.value.used || row.value.exp <= this.now()) {
      await this.store.delete(key);
      throw new HubError(401, "That play link expired. Open the game from Playroom again.", "expired_code");
    }
    const game = findGame(row.value.game);
    if (!game || game.status !== "ready" || !origin || !originAllowed(game, origin, this.options.isDev)) {
      throw new HubError(403, "This site can't use that play link.", "origin");
    }
    if (!row.etag) {
      await this.store.delete(key);
      throw new HubError(401, "That play link was already used. Open the game from Playroom again.", "used_code");
    }
    const consumed = await this.store.set(key, { ...row.value, used: true }, { onlyIfMatch: row.etag });
    if (!consumed.modified) {
      throw new HubError(401, "That play link was already used. Open the game from Playroom again.", "used_code");
    }
    await this.store.delete(key);
    const kid = await this.loadKid(row.value.sub, row.value.kid);
    const exp = this.now() + GAME_TTL_MS;
    const token = signClaims(
      { purpose: "game", sub: row.value.sub, kid: kid.id, game: game.id },
      this.secret,
      GAME_TTL_MS,
      this.now(),
    );
    return {
      token,
      expiresAt: new Date(exp).toISOString(),
      kid: { id: kid.id, nickname: kid.nickname, avatar: kid.avatar },
      game: { id: game.id, title: game.title },
    };
  }

  async gameSession(token: string, origin: string | null) {
    const { claims, game, kid } = await this.openGame(token, origin);
    return {
      kid: { id: kid.id, nickname: kid.nickname, avatar: kid.avatar },
      game: { id: game.id, title: game.title },
      expiresAt: new Date(claims.exp).toISOString(),
    };
  }

  async gameLoad(token: string, origin: string | null) {
    const { claims } = await this.openGame(token, origin);
    return this.readProgress(this.progressKey(claims.sub, claims.kid!, claims.game!));
  }

  async gameSave(token: string, origin: string | null, body: unknown) {
    const { claims } = await this.openGame(token, origin);
    return this.writeProgress(this.progressKey(claims.sub, claims.kid!, claims.game!), body);
  }

  async playLoad(userId: string, kidId: string, gameId: string) {
    this.requireHere(gameId);
    await this.loadKid(userId, kidId);
    return this.readProgress(this.progressKey(userId, kidId, gameId));
  }

  async playSave(userId: string, kidId: string, gameId: string, body: unknown) {
    this.requireHere(gameId);
    await this.loadKid(userId, kidId);
    return this.writeProgress(this.progressKey(userId, kidId, gameId), body);
  }

  private requireHere(gameId: string) {
    const game = findGame(gameId);
    if (!game || game.placement !== "here" || game.status !== "ready") {
      throw new HubError(404, "That game isn't ready yet.", "no_game");
    }
    return game;
  }

  private async readProgress(key: string) {
    const row = await this.store.get<ProgressRecord>(key);
    if (!row) return { progress: null };
    return {
      progress: {
        level: row.value.level,
        score: row.value.score,
        badges: row.value.badges,
        lastPlayed: row.value.lastPlayed,
        state: row.value.state,
        updatedAt: row.value.updatedAt,
      },
    };
  }

  private async writeProgress(key: string, body: unknown) {
    const patch = parseProgressPatch(body);
    const prev = (await this.store.get<ProgressRecord>(key))?.value ?? null;
    const nowIso = new Date(this.now()).toISOString();
    const next: ProgressRecord = {
      level: patch.present.level ? (patch.level ?? null) : (prev?.level ?? null),
      score: patch.present.score ? (patch.score ?? null) : (prev?.score ?? null),
      badges: patch.present.badges ? (patch.badges ?? []) : (prev?.badges ?? []),
      state: patch.present.state ? (patch.state ?? null) : (prev?.state ?? null),
      lastPlayed: nowIso,
      updatedAt: nowIso,
    };
    await this.store.set(key, next);
    return { progress: next };
  }

  private async checkPin(userId: string, kid: KidRecord, pin: unknown): Promise<void> {
    if (!kid.pinHash) return;
    const key = this.pinKey(userId, kid.id);
    const lock = (await this.store.get<PinLock>(key))?.value;
    if (lock?.lockedUntil && lock.lockedUntil > this.now()) {
      throw new HubError(429, "Too many tries. Wait five minutes, or ask a grown-up.", "pin_locked");
    }
    const attempt = typeof pin === "string" ? pin : "";
    const ok = /^\d{4}$/.test(attempt) && (await verifyPin(attempt, kid.pinHash));
    if (!ok) {
      const fails = (lock?.fails ?? 0) + 1;
      const next: PinLock =
        fails >= MAX_PIN_FAILS
          ? { fails: 0, lockedUntil: this.now() + PIN_LOCK_MS }
          : { fails, lockedUntil: null };
      await this.store.set(key, next);
      throw new HubError(
        fails >= MAX_PIN_FAILS ? 429 : 401,
        fails >= MAX_PIN_FAILS ? "Too many tries. Wait five minutes, or ask a grown-up." : "That PIN isn't right.",
        fails >= MAX_PIN_FAILS ? "pin_locked" : "bad_pin",
      );
    }
    if (lock) await this.store.delete(key);
  }

  private async openGame(token: string, origin: string | null) {
    const claims = verifyClaims(token, this.secret, this.now(), "game");
    if (!claims?.kid || !claims.game) {
      throw new HubError(401, "Open this game from Playroom again.", "bad_token");
    }
    const game = findGame(claims.game);
    if (!game || !origin || !originAllowed(game, origin, this.options.isDev)) {
      throw new HubError(403, "This game isn't allowed to use that play link.", "origin");
    }
    let kid: KidRecord;
    try {
      kid = await this.loadKid(claims.sub, claims.kid);
    } catch {
      throw new HubError(401, "That player was removed. Open the game from Playroom again.", "no_kid");
    }
    return { claims, game, kid };
  }
}
