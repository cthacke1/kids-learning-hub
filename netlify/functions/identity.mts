import type { UserDeletedEvent } from "@netlify/functions";
import { openFamilyStore } from "../../shared/blobs";
import { Playroom } from "../../shared/service";

export default {
  async userDeleted(event: UserDeletedEvent) {
    if (!event.user?.id) return;
    const hub = new Playroom(openFamilyStore(), "", {
      isDev: false,
      now: () => Date.now(),
    });
    await hub.deleteAccount(event.user.id);
  },
};
