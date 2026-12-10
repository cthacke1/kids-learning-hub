import type { Config, Context } from "@netlify/functions";
import { getUser } from "@netlify/identity";
import { openFamilyStore } from "../../shared/blobs";
import { createHandler } from "../../shared/http";
import { parentFromIdentity } from "../../shared/identity-profile";
import { isLocalDevContext } from "../../shared/ids";
import { devParentFromCookie } from "../../shared/tokens";

export default async (req: Request, _context: Context) => {
  const secret = Netlify.env.get("HUB_TOKEN_SECRET") ?? "";
  const isDev = isLocalDevContext(Netlify.env.get("CONTEXT"));
  const handler = createHandler({
    store: openFamilyStore(),
    secret,
    isDev,
    getParent: async (request) => {
      if (isDev) {
        const dev = devParentFromCookie(request.headers.get("cookie"), secret, Date.now());
        if (dev) return dev;
      }
      return parentFromIdentity(await getUser());
    },
  });
  return handler(req);
};

export const config: Config = {
  path: "/api/*",
};
