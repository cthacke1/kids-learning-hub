import { createHash } from "node:crypto";

const SAFE_ID = /^[A-Za-z0-9_-]{1,80}$/;

/** Blob keys only ever contain this shape, so one account cannot prefix another. */
export function accountId(id: string): string {
  if (SAFE_ID.test(id)) return id;
  return `u_${createHash("sha256").update(id).digest("hex").slice(0, 40)}`;
}

export function isLocalDevContext(context: string | undefined): boolean {
  return context === "dev";
}

/**
 * Site-wide blob stores are shared across deploy contexts.
 * Production gets its own name so a preview cannot read or overwrite family data.
 */
export function familyStoreName(context: string | undefined, branch: string | undefined): string {
  if (context === "production") return "playroom-production";
  if (context === "dev") return "playroom-dev";
  const slug = (branch || context || "preview")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 32);
  return `playroom-${slug || "preview"}`;
}

export function devAccountId(email: string): string {
  return `dev_${createHash("sha256").update(email).digest("hex").slice(0, 32)}`;
}
