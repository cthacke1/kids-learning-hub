import { accountId } from "./ids";

/** Display fields an external provider copies in. The account id and email stay. */
const PROVIDER_PROFILE_KEYS = new Set([
  "avatar",
  "avatar_url",
  "family_name",
  "full_name",
  "given_name",
  "name",
  "picture",
]);

type ProfileUser = {
  name?: string;
  pictureUrl?: string;
  userMetadata?: Record<string, unknown>;
};

/**
 * Drop a provider name and photo from an Identity user.
 * Returns undefined when the record already has none, so email/password logins are left as they are.
 */
export function withoutProviderProfile<T extends ProfileUser>(user: T): T | undefined {
  const metadata = user.userMetadata ?? {};
  const hasProfile =
    Boolean(user.name) ||
    Boolean(user.pictureUrl) ||
    Object.keys(metadata).some((key) => PROVIDER_PROFILE_KEYS.has(key));
  if (!hasProfile) return undefined;
  const userMetadata: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(metadata)) {
    if (!PROVIDER_PROFILE_KEYS.has(key)) userMetadata[key] = value;
  }
  const next: T = { ...user, userMetadata };
  delete next.name;
  delete next.pictureUrl;
  return next;
}

/** Playroom's parent session is the Identity id and email. Provider profile fields are not copied. */
export function parentFromIdentity(
  user: { id?: string | null; email?: string | null } | null | undefined,
): { id: string; email: string } | null {
  if (!user?.id) return null;
  return { id: accountId(user.id), email: typeof user.email === "string" ? user.email : "" };
}
