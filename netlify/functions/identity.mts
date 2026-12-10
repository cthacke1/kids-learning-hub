import type { UserDeletedEvent, UserLoginEvent, UserSignupEvent } from "@netlify/functions";
import { openFamilyStore } from "../../shared/blobs";
import { withoutProviderProfile } from "../../shared/identity-profile";
import { Playroom } from "../../shared/service";

export default {
  // External providers copy a display name and photo into Identity. Keep the email, drop those.
  userSignup(event: UserSignupEvent) {
    const user = withoutProviderProfile(event.user);
    return user ? { user } : undefined;
  },
  userLogin(event: UserLoginEvent) {
    const user = withoutProviderProfile(event.user);
    return user ? { user } : undefined;
  },
  async userDeleted(event: UserDeletedEvent) {
    if (!event.user?.id) return;
    const hub = new Playroom(openFamilyStore(), "", {
      isDev: false,
      now: () => Date.now(),
    });
    await hub.deleteAccount(event.user.id);
  },
};
