export type SetOptions = {
  onlyIfMatch?: string;
  onlyIfNew?: boolean;
};

export type Stored<T> = {
  value: T;
  etag: string;
};

export interface Store {
  get<T>(key: string): Promise<Stored<T> | null>;
  set<T>(key: string, value: T, options?: SetOptions): Promise<{ modified: boolean; etag: string }>;
  delete(key: string): Promise<void>;
  list(prefix: string): Promise<string[]>;
}

export class MemoryStore implements Store {
  private rows = new Map<string, { value: string; etag: string }>();
  private seq = 0;

  keys(): string[] {
    return [...this.rows.keys()];
  }

  async get<T>(key: string): Promise<Stored<T> | null> {
    const row = this.rows.get(key);
    if (!row) return null;
    return { value: JSON.parse(row.value) as T, etag: row.etag };
  }

  async set<T>(key: string, value: T, options?: SetOptions): Promise<{ modified: boolean; etag: string }> {
    const existing = this.rows.get(key);
    if (options?.onlyIfNew && existing) return { modified: false, etag: existing.etag };
    if (options?.onlyIfMatch && (!existing || existing.etag !== options.onlyIfMatch)) {
      return { modified: false, etag: existing?.etag ?? "" };
    }
    const etag = String(++this.seq);
    this.rows.set(key, { value: JSON.stringify(value), etag });
    return { modified: true, etag };
  }

  async delete(key: string): Promise<void> {
    this.rows.delete(key);
  }

  async list(prefix: string): Promise<string[]> {
    return [...this.rows.keys()].filter((key) => key.startsWith(prefix)).sort();
  }
}
