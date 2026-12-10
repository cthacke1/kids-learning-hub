import assert from "node:assert/strict";
import { test } from "node:test";
import { parentFromIdentity, withoutProviderProfile } from "../shared/identity-profile";
import { enabledExternalProviders } from "../shared/providers";

test("a Google login keeps the email and drops the name and photo", () => {
  const stored = withoutProviderProfile({
    id: "11111111-1111-4111-8111-111111111111",
    email: "parent@example.com",
    provider: "google",
    name: "Profile Name",
    pictureUrl: "https://example.invalid/photo.png",
    userMetadata: {
      full_name: "Profile Name",
      avatar_url: "https://example.invalid/photo.png",
      email: "parent@example.com",
      sub: "provider-subject",
    },
  });
  assert.ok(stored);
  assert.equal(stored.email, "parent@example.com");
  assert.equal("name" in stored, false);
  assert.equal("pictureUrl" in stored, false);
  assert.deepEqual(stored.userMetadata, { email: "parent@example.com", sub: "provider-subject" });
  assert.equal(JSON.stringify(stored).includes("Profile Name"), false);
  assert.equal(JSON.stringify(stored).includes("photo"), false);
});

test("an email login with no provider profile is left unchanged", () => {
  const user = { id: "22222222-2222-4222-8222-222222222222", email: "parent@example.com", userMetadata: {} };
  assert.equal(withoutProviderProfile(user), undefined);
});

test("the parent session stores the id and email from any Identity provider", () => {
  const signedIn = {
    id: "11111111-1111-4111-8111-111111111111",
    email: "parent@example.com",
    name: "Profile Name",
    pictureUrl: "https://example.invalid/photo.png",
  };
  const parent = parentFromIdentity(signedIn);
  assert.deepEqual(parent, {
    id: "11111111-1111-4111-8111-111111111111",
    email: "parent@example.com",
  });
  assert.equal(JSON.stringify(parent).includes("Profile"), false);
  assert.equal(parentFromIdentity(null), null);
  assert.equal(parentFromIdentity({ id: "", email: "parent@example.com" }), null);
});

test("Continue with Google is offered only when Google is enabled", () => {
  const base = { email: true, github: false, gitlab: false, bitbucket: false, facebook: false };
  assert.deepEqual(enabledExternalProviders({ ...base, google: true }), ["google"]);
  assert.deepEqual(enabledExternalProviders({ ...base, google: false }), []);
  assert.deepEqual(enabledExternalProviders(undefined), []);
});
