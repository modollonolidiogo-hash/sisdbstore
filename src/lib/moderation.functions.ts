import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { banUser, deleteOwnAccount, removeApp } from "./moderation.server";

const reason = z.string().trim().min(5).max(2000);

export const removeAppFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) =>
    z.object({ appId: z.string().uuid(), reason: reason.optional() }).parse(data),
  )
  .handler(async ({ data, context }) => removeApp(context, data.appId, data.reason));

export const banUserFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ userId: z.string().uuid(), reason }).parse(data))
  .handler(async ({ data, context }) => banUser(context, data.userId, data.reason));

export const deleteAccountFn = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ reason }).parse(data))
  .handler(async ({ data, context }) => {
    const email = context.claims["email"];
    return deleteOwnAccount(context, typeof email === "string" ? email : null, data.reason);
  });
