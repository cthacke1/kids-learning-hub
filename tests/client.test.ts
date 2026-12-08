import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const source = readFileSync(new URL("../public/kids-hub.js", import.meta.url), "utf8");

type Call = { url: string; opts: { method?: string; credentials?: string; headers?: Record<string, string>; body?: string } };

function load(options: {
  search?: string;
  fetch: (url: string, opts: Call["opts"]) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;
}) {
  const calls: Call[] = [];
  let replaced = "";
  const storage = new Map<string, string>();
  const sandbox = {
    window: {} as Record<string, unknown>,
    document: { currentScript: { src: "https://hub.example/kids-hub.js" } },
    location: { search: options.search ?? "", pathname: "/game", hash: "#stage" },
    history: {
      replaceState(_state: unknown, _title: string, next: string) {
        replaced = next;
      },
    },
    sessionStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
    },
    fetch: async (url: string, opts: Call["opts"]) => {
      calls.push({ url: String(url), opts });
      return options.fetch(String(url), opts);
    },
    URL,
    URLSearchParams,
    JSON,
    Promise,
    Error,
  };
  sandbox.window = sandbox;
  vm.runInNewContext(source, sandbox, { filename: "kids-hub.js" });
  const hub = (sandbox as unknown as { KidsHub: {
    active: () => Promise<boolean>;
    load: () => Promise<unknown>;
    save: (progress: unknown) => Promise<unknown>;
  } }).KidsHub;
  return { calls, replaced, storage, hub, sandbox };
}

test("the drop-in does nothing and never calls the network when opened standalone", async () => {
  const { calls, hub, sandbox } = load({
    search: "",
    fetch: async () => {
      throw new Error("standalone should not call the hub");
    },
  });
  assert.equal(await hub.active(), false);
  assert.equal(await hub.load(), null);
  assert.equal(await hub.save({ score: 1 }), null);
  assert.equal(calls.length, 0);
  assert.equal("localStorage" in sandbox, false);
});

test("a hub launch strips the code and saves with the exchanged token", async () => {
  const { calls, replaced, storage, hub } = load({
    search: "?hub_code=abc123&keep=1",
    fetch: async (url) => {
      if (url.endsWith("/api/game/exchange")) {
        return { ok: true, status: 200, json: async () => ({ token: "tok-1" }) };
      }
      return { ok: true, status: 200, json: async () => ({ progress: { score: 4 } }) };
    },
  });
  assert.equal(replaced, "/game?keep=1#stage");
  assert.equal(calls[0]?.url, "https://hub.example/api/game/exchange");
  assert.equal(calls[0]?.opts.credentials, "omit");
  assert.equal(JSON.parse(calls[0]?.opts.body ?? "{}").code, "abc123");
  const loaded = await hub.load();
  assert.deepEqual(loaded, { progress: { score: 4 } });
  assert.equal(storage.get("playroom-token"), "tok-1");
  const progressCall = calls.find((call) => call.url.endsWith("/api/game/progress"));
  assert.equal(progressCall?.opts.headers?.authorization, "Bearer tok-1");
  await hub.save({ score: 9, badges: ["star"] });
  const save = calls.find((call) => call.opts.method === "PUT");
  assert.equal(save?.opts.credentials, "omit");
  assert.deepEqual(JSON.parse(save?.opts.body ?? "{}"), { score: 9, badges: ["star"] });
});

test("an expired hub session does not fall back silently", async () => {
  const { hub } = load({
    search: "?hub_code=abc123",
    fetch: async (url) => {
      if (url.endsWith("/api/game/exchange")) {
        return { ok: true, status: 200, json: async () => ({ token: "tok-1" }) };
      }
      return { ok: false, status: 401, json: async () => ({}) };
    },
  });
  await assert.rejects(hub.load(), /Playroom session expired/);
  assert.equal(await hub.active(), false);
});
