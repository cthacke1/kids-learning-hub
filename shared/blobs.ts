import { getStore } from "@netlify/blobs";
import { familyStoreName } from "./ids";
import type { SetOptions, Store } from "./store";

export function openFamilyStore(): Store {
  const name = familyStoreName(Netlify.env.get("CONTEXT"), Netlify.env.get("BRANCH"));
  const blobs = getStore({ name, consistency: "strong" });
  return {
    async get<T>(key: string) {
      const entry = await blobs.getWithMetadata(key, { type: "json", consistency: "strong" });
      if (!entry || entry.data === null || entry.data === undefined) return null;
      return { value: entry.data as T, etag: entry.etag ?? "" };
    },
    async set<T>(key: string, value: T, options?: SetOptions) {
      const conditions = options?.onlyIfMatch
        ? { onlyIfMatch: options.onlyIfMatch }
        : options?.onlyIfNew
          ? { onlyIfNew: true as const }
          : {};
      const result = await blobs.setJSON(key, value, conditions);
      return { modified: result.modified, etag: result.etag ?? "" };
    },
    async delete(key: string) {
      await blobs.delete(key);
    },
    async list(prefix: string) {
      const result = await blobs.list({ prefix });
      return result.blobs.map((blob) => blob.key);
    },
  };
}
