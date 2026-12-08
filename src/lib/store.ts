import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { displayNameOf, normalizePreferences, type Preferences } from "@/lib/store-rules";

type Tables = Database["public"]["Tables"];
export type StoreApp = Tables["store_apps"]["Row"];
export type AppVersion = Tables["app_versions"]["Row"];
export type Review = Tables["reviews"]["Row"];
export type Notice = Tables["moderation_notices"]["Row"];
export type Rating = { avg: number; count: number };
export type RatedApp = StoreApp & { rating: number; rating_count: number };
export type Me = {
  id: string;
  email: string;
  displayName: string;
  tutorialWatched: boolean;
  isAdmin: boolean;
  preferences: Preferences;
};

const MEDIA_BUCKET = "app-media";
const TEN_YEARS = 60 * 60 * 24 * 365 * 10;

function check(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

export function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("pt-BR");
}

export function initialOf(name: string): string {
  return name.trim().charAt(0).toUpperCase() || "?";
}

async function fetchNames(ids: (string | null)[]): Promise<Record<string, string>> {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  if (unique.length === 0) return {};
  const { data, error } = await supabase
    .from("profiles")
    .select("id, display_name")
    .in("id", unique);
  check(error);
  const names: Record<string, string> = {};
  for (const row of data ?? []) if (row.display_name.trim()) names[row.id] = row.display_name;
  return names;
}

async function fetchRatings(): Promise<Record<string, Rating>> {
  const { data, error } = await supabase.from("app_ratings").select("app_id, avg, count");
  check(error);
  const ratings: Record<string, Rating> = {};
  for (const row of data ?? []) {
    if (row.app_id) ratings[row.app_id] = { avg: row.avg ?? 0, count: row.count ?? 0 };
  }
  return ratings;
}

function rate(apps: StoreApp[], ratings: Record<string, Rating>, names: Record<string, string>) {
  return apps.map(
    (app): RatedApp => ({
      ...app,
      developer: (app.created_by && names[app.created_by]) || app.developer,
      rating: ratings[app.id]?.avg ?? 0,
      rating_count: ratings[app.id]?.count ?? 0,
    }),
  );
}

export const meQuery = queryOptions({
  queryKey: ["me"],
  queryFn: async (): Promise<Me> => {
    const { data: auth } = await supabase.auth.getUser();
    const user = auth.user;
    if (!user) throw new Error("Sessão expirada. Entre novamente.");
    const [profile, admin] = await Promise.all([
      supabase.from("profiles").select("display_name, tutorial_watched, preferences").eq("id", user.id).maybeSingle(),
      supabase.rpc("has_role", { _user_id: user.id, _role: "admin" }),
    ]);
    check(profile.error);
    return {
      id: user.id,
      email: user.email ?? "",
      displayName: displayNameOf({
        displayName: profile.data?.display_name ?? null,
        email: user.email ?? null,
      }),
      tutorialWatched: profile.data?.tutorial_watched ?? false,
      isAdmin: admin.data === true,
      preferences: normalizePreferences(profile.data?.preferences),
    };
  },
});

export const appsQuery = queryOptions({
  queryKey: ["apps"],
  queryFn: async (): Promise<RatedApp[]> => {
    const [apps, ratings] = await Promise.all([
      supabase.from("store_apps").select("*").order("created_at", { ascending: false }).limit(100),
      fetchRatings(),
    ]);
    check(apps.error);
    const rows = apps.data ?? [];
    return rate(rows, ratings, await fetchNames(rows.map((app) => app.created_by)));
  },
});

export const appDetailQuery = (appId: string) =>
  queryOptions({
    queryKey: ["apps", "detail", appId],
    queryFn: async () => {
      const [app, versions, reviews] = await Promise.all([
        supabase.from("store_apps").select("*").eq("id", appId).maybeSingle(),
        supabase
          .from("app_versions")
          .select("*")
          .eq("app_id", appId)
          .order("created_at", { ascending: false })
          .limit(50),
        supabase
          .from("reviews")
          .select("*")
          .eq("app_id", appId)
          .order("created_at", { ascending: false })
          .limit(50),
      ]);
      // An id that is not a valid UUID is simply an app that does not exist.
      if (app.error) return { app: null, versions: [], reviews: [], names: {} };
      check(versions.error);
      check(reviews.error);
      const reviewRows = reviews.data ?? [];
      const names = await fetchNames([
        app.data?.created_by ?? null,
        ...reviewRows.map((review) => review.created_by),
      ]);
      return { app: app.data, versions: versions.data ?? [], reviews: reviewRows, names };
    },
  });

export const versionsQuery = queryOptions({
  queryKey: ["apps", "versions"],
  queryFn: async (): Promise<AppVersion[]> => {
    const { data, error } = await supabase
      .from("app_versions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    check(error);
    return data ?? [];
  },
});

export const noticesQuery = queryOptions({
  queryKey: ["notices"],
  queryFn: async (): Promise<Notice[]> => {
    const { data, error } = await supabase
      .from("moderation_notices")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);
    check(error);
    return data ?? [];
  },
});

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const profileQuery = (userId: string) =>
  queryOptions({
    queryKey: ["apps", "profile", userId],
    queryFn: async () => {
      // Apps brought over from the original store have no account here, only the old owner's id.
      if (!UUID.test(userId)) {
        const [apps, ratings] = await Promise.all([
          supabase
            .from("store_apps")
            .select("*")
            .eq("legacy_owner_id", userId)
            .is("created_by", null)
            .order("created_at", { ascending: false }),
          fetchRatings(),
        ]);
        check(apps.error);
        const rows = apps.data ?? [];
        const oldest = rows[rows.length - 1];
        if (!oldest) return null;
        return {
          id: userId,
          name: rows[0]?.developer.trim() || "Desenvolvedor",
          createdAt: oldest.created_at,
          apps: rate(rows, ratings, {}),
          reviewCount: 0,
        };
      }
      const [profile, apps, reviews, ratings] = await Promise.all([
        supabase.from("profiles").select("id, display_name, created_at").eq("id", userId).maybeSingle(),
        supabase
          .from("store_apps")
          .select("*")
          .eq("created_by", userId)
          .order("created_at", { ascending: false }),
        supabase.from("reviews").select("id", { count: "exact", head: true }).eq("created_by", userId),
        fetchRatings(),
      ]);
      if (profile.error || !profile.data) return null;
      check(apps.error);
      const name = profile.data.display_name.trim() || "Usuário";
      return {
        id: profile.data.id,
        name,
        createdAt: profile.data.created_at,
        apps: rate(apps.data ?? [], ratings, { [userId]: name }),
        reviewCount: reviews.count ?? 0,
      };
    },
  });

export function averageOf(reviews: Review[]): Rating {
  if (reviews.length === 0) return { avg: 0, count: 0 };
  const total = reviews.reduce((sum, review) => sum + review.rating, 0);
  return { avg: total / reviews.length, count: reviews.length };
}

/** Uploads an image to the caller's own folder and returns a long-lived link to it. */
export async function uploadImage(file: File, userId: string): Promise<string> {
  const ext = (file.name.split(".").pop() || "png").toLowerCase().replace(/[^a-z0-9]/g, "") || "png";
  const path = `${userId}/${crypto.randomUUID()}.${ext}`;
  const upload = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
    contentType: file.type || "image/png",
  });
  if (upload.error) throw new Error("Não foi possível enviar a imagem. Use fotos de até 10 MB.");
  const signed = await supabase.storage.from(MEDIA_BUCKET).createSignedUrl(path, TEN_YEARS);
  if (signed.error || !signed.data) throw new Error("Não foi possível salvar a imagem.");
  return signed.data.signedUrl;
}
