import { useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Bookmark, PackageOpen, Upload } from "lucide-react";
import { useMemo, useState } from "react";

import { AppCarousel } from "@/components/store/AppCarousel";
import { AppChart } from "@/components/store/AppChart";
import { AppRow } from "@/components/store/AppRow";
import { FeaturedApp } from "@/components/store/FeaturedApp";
import { PageError, PageNotFound } from "@/components/store/RouteStates";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/use-me";
import { useSavedApps } from "@/hooks/use-saved-apps";
import { appsQuery } from "@/lib/store";
import { cn } from "@/lib/utils";

const SORTS = [
  { id: "random", label: "Aleatórios" },
  { id: "rating", label: "Melhor avaliados" },
  { id: "az", label: "A-Z" },
] as const;
type SortId = (typeof SORTS)[number]["id"];

export const Route = createFileRoute("/_authenticated/")({
  head: () => ({
    meta: [
      { title: "Sisdb Store" },
      { name: "description", content: "Sisdb Store — baixe, avalie e publique aplicativos." },
      { property: "og:title", content: "Sisdb Store" },
      { property: "og:description", content: "Baixe, avalie e publique aplicativos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(appsQuery),
  component: Home,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});

function Home() {
  const me = useMe();
  const { data: apps } = useSuspenseQuery(appsQuery);
  const prefs = me.preferences;
  const { ids: savedIds } = useSavedApps();
  const savedApps = useMemo(() => apps.filter((app) => savedIds.includes(app.id)), [apps, savedIds]);
  const [sort, setSort] = useState<SortId>(prefs.defaultSort);

  // One shuffle per visit, so the list does not jump while the person reads it.
  const order = useMemo(() => new Map(apps.map((app) => [app.id, Math.random()])), [apps]);
  const mostUsed = useMemo(
    () =>
      [...apps]
        .sort((a, b) => b.downloads - a.downloads || b.rating_count - a.rating_count)
        .slice(0, 20),
    [apps],
  );
  // The most downloaded app that has a photo to show; without one, the most downloaded.
  const featured = mostUsed.find((app) => app.screenshots.length > 0) ?? mostUsed[0];
  const suggestions = useMemo(() => {
    if (sort === "rating") return [...apps].sort((a, b) => b.rating - a.rating);
    if (sort === "az") return [...apps].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    return [...apps].sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  }, [apps, sort, order]);

  const customHome = prefs.customHomeEnabled;

  return (
    <div className="space-y-4">
      {customHome ? prefs.homeLayout.map((block) => {
        if (block.type === "heading") return <h2 key={block.id} className="px-1 pt-2 font-heading text-lg font-bold">{block.title}</h2>;
        if (block.type === "text") return <section key={block.id} className="card-surface p-4"><h2 className="font-heading font-semibold">{block.title}</h2><p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{block.content}</p></section>;
        if (block.type === "featured") return featured ? <section key={block.id} className="space-y-2"><h2 className="px-1 font-heading text-lg font-semibold">{block.title}</h2><FeaturedApp app={featured} /></section> : null;
        if (block.type === "new") return <AppCarousel key={block.id} title={block.title || "Novos apps"} apps={apps.slice(0, 20)} eager />;
        if (block.type === "apps") return <section key={block.id} className="space-y-1"><h2 className="px-1 font-heading text-lg font-semibold">{block.title || "Todos os aplicativos"}</h2>{suggestions.length ? suggestions.map((app) => <AppRow key={app.id} app={app} viewer={me} />) : <p className="p-4 text-sm text-muted-foreground">Ainda não há aplicativos publicados.</p>}</section>;
        if (block.type === "saved") return savedApps.length > 0 ? <section key={block.id} className="space-y-2 rounded-2xl border border-primary/20 bg-primary/5 p-3"><h2 className="px-1 font-heading text-base font-semibold"><Bookmark className="mr-2 inline h-4 w-4 text-primary" />{block.title || "Apps salvos"}</h2>{savedApps.map((app) => <AppRow key={app.id} app={app} viewer={me} />)}</section> : null;
        if (block.type === "welcome") return <div key={block.id} className="px-1"><p className="text-xs text-muted-foreground">{block.content || "Bem-vindo de volta,"}</p><h2 className="font-heading text-xl font-bold">{me.displayName} <span className="text-primary">👋</span></h2></div>;
        if (block.type === "button") return <Link key={block.id} to={block.target ?? "/pesquisa"} className="flex min-h-12 items-center justify-center rounded-full bg-primary px-4 py-3 text-center text-sm font-semibold text-primary-foreground">{block.title || "Abrir"}</Link>;
        if (block.type === "spacer") return <div key={block.id} aria-hidden className="h-8" />;
        return null;
      }) : <>
      {featured && prefs.showFeatured && <FeaturedApp app={featured} />}
      {prefs.showNewApps && <AppCarousel title="Novos apps" apps={apps.slice(0, 20)} eager />}
      {prefs.showMostUsed && <AppChart title="Mais usados" apps={mostUsed.slice(0, 9)} />}

      {prefs.showWelcome && <div className="px-1"><p className="text-xs text-muted-foreground">Bem-vindo de volta,</p><h1 className="font-heading text-xl font-bold">{me.displayName} <span className="text-primary">👋</span></h1></div>}
      {prefs.showSavedApps && savedApps.length > 0 && (
        <section className="space-y-2 rounded-2xl border border-primary/20 bg-primary/5 p-3">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="flex items-center gap-2 font-heading text-base font-semibold"><Bookmark className="h-4 w-4 text-primary" />Salvos para depois</h2>
            <span className="text-xs text-muted-foreground">{savedApps.length} {savedApps.length === 1 ? "app" : "apps"}</span>
          </div>
          <div className={cn(prefs.showDividers && "divide-y divide-border/60")}>
            {savedApps.map((app) => <AppRow key={`saved-${app.id}`} app={app} viewer={me} />)}
          </div>
        </section>
      )}

      <div
        className={cn(
          "no-scrollbar -mx-4 gap-2 overflow-x-auto px-4 pb-1",
          prefs.showSortChips ? "flex" : "hidden",
        )}
      >
        {SORTS.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSort(item.id)}
            className={cn(
              "shrink-0 rounded-full border px-4 py-1.5 text-xs font-medium transition-colors",
              sort === item.id
                ? "border-primary/40 bg-primary/15 text-primary"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <section className="space-y-1">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="font-heading text-lg font-semibold">Sugestões para você</h1>
          {prefs.showAppCount && (
            <span className="shrink-0 text-xs text-muted-foreground">
              {suggestions.length} {suggestions.length === 1 ? "app" : "apps"}
            </span>
          )}
        </div>
        {suggestions.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-border py-16 text-center">
            <PackageOpen className="h-8 w-8 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Nenhum app publicado ainda.</p>
            <Button asChild variant="outline" className="rounded-full">
              <Link to="/publicar">
                <Upload className="mr-1 h-4 w-4" />
                Publicar o primeiro app
              </Link>
            </Button>
          </div>
        ) : (
          <div className={cn(prefs.showDividers && "divide-y divide-border/60")}>
            {suggestions.map((app) => (
              <AppRow key={app.id} app={app} viewer={me} />
            ))}
          </div>
        )}
      </section>
      </>}
    </div>
  );
}
