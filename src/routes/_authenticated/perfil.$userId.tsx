import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, ChevronRight, Download } from "lucide-react";

import { AppIcon } from "@/components/store/AppIcon";
import { EmptyState, PageError, PageNotFound } from "@/components/store/RouteStates";
import { formatDate, initialOf, profileQuery } from "@/lib/store";
import { totalDownloads } from "@/lib/store-rules";

export const Route = createFileRoute("/_authenticated/perfil/$userId")({
  head: () => ({
    meta: [
      { title: "Perfil · Sisdb Store" },
      { name: "description", content: "Apps publicados por esta conta e seus downloads." },
      { property: "og:title", content: "Perfil · Sisdb Store" },
      { property: "og:description", content: "Apps publicados por esta conta e seus downloads." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(profileQuery(params.userId)),
  component: ProfilePage,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});

function plural(count: number, one: string, many: string) {
  return count === 1 ? one : many;
}

function ProfilePage() {
  const { userId } = Route.useParams();
  const { data: profile } = useSuspenseQuery(profileQuery(userId));
  if (!profile) return <EmptyState message="Este perfil não existe." />;

  const downloads = totalDownloads(profile.apps);

  return (
    <div className="space-y-6">
      <Link
        to="/"
        aria-label="Voltar"
        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
      >
        <ArrowLeft className="h-5 w-5" />
      </Link>

      <section className="flex items-center gap-4">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center avatar rounded-full border border-primary/30 bg-primary/10 font-heading text-3xl font-bold text-primary">
          {initialOf(profile.name)}
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-heading text-2xl font-bold">{profile.name}</h1>
          <p className="text-xs text-muted-foreground">
            Na loja desde {formatDate(profile.createdAt)}
          </p>
        </div>
      </section>

      <section className="flex items-stretch divide-x divide-border rounded-2xl border border-border/70">
        <div className="flex-1 px-2 py-3 text-center">
          <p className="text-lg font-semibold">{profile.apps.length}</p>
          <p className="text-[11px] text-muted-foreground">
            {plural(profile.apps.length, "app publicado", "apps publicados")}
          </p>
        </div>
        <div className="flex-1 px-2 py-3 text-center">
          <p className="text-lg font-semibold text-primary">{downloads}</p>
          <p className="text-[11px] text-muted-foreground">
            {plural(downloads, "download no total", "downloads no total")}
          </p>
        </div>
      </section>

      <section className="space-y-1">
        <h2 className="font-heading text-base font-semibold">Apps desta conta</h2>
        {profile.apps.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
            Esta conta ainda não publicou nenhum app.
          </p>
        ) : (
          <div className="divide-y divide-border/60">
            {profile.apps.map((app) => (
              <Link
                key={app.id}
                to="/app/$appId"
                params={{ appId: app.id }}
                className="flex items-center gap-3.5 rounded-2xl px-2 py-3 transition-colors hover:bg-secondary/60"
              >
                <AppIcon app={app} className="h-14 w-14 shrink-0 rounded-2xl" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{app.name}</p>
                  <p className="truncate text-xs text-muted-foreground">v{app.version || "1.0"}</p>
                  <p className="mt-1 flex items-center gap-1 text-xs font-medium text-primary">
                    <Download className="h-3.5 w-3.5" />
                    {app.downloads} {plural(app.downloads, "download", "downloads")}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
