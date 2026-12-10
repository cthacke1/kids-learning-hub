/** Names of external providers Identity says are enabled. Email is the form, not a button. */
export function enabledExternalProviders(providers: Partial<Record<string, boolean>> | null | undefined): string[] {
  if (!providers) return [];
  return Object.entries(providers)
    .filter(([name, enabled]) => Boolean(enabled) && name !== "email")
    .map(([name]) => name);
}
