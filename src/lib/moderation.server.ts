import type { SupabaseClient } from "@supabase/supabase-js";

import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Database } from "@/integrations/supabase/types";
import { validateReason } from "@/lib/store-rules";

type Ctx = { supabase: SupabaseClient<Database>; userId: string };

const MEDIA_BUCKET = "app-media";
const MEDIA_PATH = /\/object\/sign\/app-media\/([^?]+)/;

function mediaPaths(urls: (string | null)[]): string[] {
  const paths: string[] = [];
  for (const url of urls) {
    const match = url ? MEDIA_PATH.exec(url) : null;
    if (match?.[1]) paths.push(decodeURIComponent(match[1]));
  }
  return paths;
}

async function removeMedia(apps: { icon_url: string | null; screenshots: string[] }[]) {
  const paths = mediaPaths(apps.flatMap((app) => [app.icon_url, ...app.screenshots]));
  if (paths.length > 0) await supabaseAdmin.storage.from(MEDIA_BUCKET).remove(paths);
}

async function isAdmin(ctx: Ctx): Promise<boolean> {
  const { data } = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "admin" });
  return data === true;
}

async function nameOf(userId: string): Promise<string> {
  const { data } = await supabaseAdmin
    .from("profiles")
    .select("display_name")
    .eq("id", userId)
    .maybeSingle();
  return data?.display_name.trim() || "Usuário";
}

async function wipeUserContent(userId: string) {
  const { data: apps } = await supabaseAdmin
    .from("store_apps")
    .select("icon_url, screenshots")
    .eq("created_by", userId);
  await removeMedia(apps ?? []);
  const deletedApps = await supabaseAdmin.from("store_apps").delete().eq("created_by", userId);
  if (deletedApps.error) throw new Error("Não foi possível apagar os apps.");
  const deletedReviews = await supabaseAdmin.from("reviews").delete().eq("created_by", userId);
  if (deletedReviews.error) throw new Error("Não foi possível apagar as avaliações.");
}

export async function removeApp(ctx: Ctx, appId: string, reason: string | undefined) {
  const { data: app } = await ctx.supabase
    .from("store_apps")
    .select("id, name, developer, created_by, icon_url, screenshots")
    .eq("id", appId)
    .maybeSingle();
  if (!app) throw new Error("Este app não existe mais.");

  const isOwner = app.created_by === ctx.userId;
  if (!isOwner) {
    if (!(await isAdmin(ctx))) throw new Error("Você não pode excluir este app.");
    const problem = validateReason(reason ?? "");
    if (problem) throw new Error(problem);
  }

  await removeMedia([app]);
  const deleted = await supabaseAdmin.from("store_apps").delete().eq("id", app.id);
  if (deleted.error) throw new Error("Não foi possível excluir o app.");

  if (!isOwner) {
    await supabaseAdmin.from("moderation_notices").insert({
      kind: "app_removed",
      target_user_id: app.created_by,
      target_name: app.created_by ? await nameOf(app.created_by) : app.developer,
      app_name: app.name,
      reason: (reason ?? "").trim(),
      actor_id: ctx.userId,
      actor_name: await nameOf(ctx.userId),
    });
  }
  return { notified: !isOwner && Boolean(app.created_by) };
}

export async function banUser(ctx: Ctx, userId: string, reason: string) {
  if (!(await isAdmin(ctx))) throw new Error("Só a administração pode banir contas.");
  if (userId === ctx.userId) throw new Error("Você não pode banir a própria conta.");
  const problem = validateReason(reason);
  if (problem) throw new Error(problem);

  const target = await supabaseAdmin.auth.admin.getUserById(userId);
  if (target.error || !target.data.user) throw new Error("Este perfil não existe.");

  await supabaseAdmin.from("moderation_notices").insert({
    kind: "account_banned",
    target_email: target.data.user.email ?? null,
    target_name: await nameOf(userId),
    reason: reason.trim(),
    actor_id: ctx.userId,
    actor_name: await nameOf(ctx.userId),
  });
  await wipeUserContent(userId);
  const deleted = await supabaseAdmin.auth.admin.deleteUser(userId);
  if (deleted.error) throw new Error("Não foi possível banir esta conta.");
  return { banned: true };
}

export async function deleteOwnAccount(ctx: Ctx, email: string | null, reason: string) {
  const problem = validateReason(reason);
  if (problem) throw new Error(problem);

  await supabaseAdmin.from("moderation_notices").insert({
    kind: "account_deleted",
    target_email: email,
    target_name: await nameOf(ctx.userId),
    reason: reason.trim(),
    actor_id: ctx.userId,
    actor_name: await nameOf(ctx.userId),
  });
  await wipeUserContent(ctx.userId);
  const deleted = await supabaseAdmin.auth.admin.deleteUser(ctx.userId);
  if (deleted.error) throw new Error("Não foi possível excluir a conta.");
  return { accountDeleted: true };
}
