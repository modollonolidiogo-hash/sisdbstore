import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Bookmark, Search, X } from "lucide-react";
import { useMemo, useState } from "react";

import { AppRow } from "@/components/store/AppRow";
import { PageError, PageNotFound } from "@/components/store/RouteStates";
import { appsQuery } from "@/lib/store";
import { useSavedApps } from "@/hooks/use-saved-apps";

export const Route = createFileRoute("/_authenticated/pesquisa")({
  head: () => ({
    meta: [
      { title: "Pesquisa · Sisdb Store" },
      { name: "description", content: "Pesquise apps na Sisdb Store." },
      { property: "og:title", content: "Pesquisa · Sisdb Store" },
      { property: "og:description", content: "Pesquise apps na Sisdb Store." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(appsQuery),
  component: SearchPage,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});

const SORTS = [
  { id: "recentes", label: "Recentes" },
  { id: "downloads", label: "Mais baixados" },
  { id: "avaliados", label: "Melhor avaliados" },
  { id: "az", label: "A-Z" },
] as const;
type SortId = (typeof SORTS)[number]["id"];

function normalize(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

function SearchPage() {
  const { data: apps } = useSuspenseQuery(appsQuery);
  const [term, setTerm] = useState("");
  const [sort, setSort] = useState<SortId>("recentes");
  const [savedOnly, setSavedOnly] = useState(false);
  const { ids: savedIds } = useSavedApps();
  const results = useMemo(() => {
    const wanted = normalize(term.trim());
    const filtered = apps.filter((app) => {
      const matchesTerm = !wanted || [app.name, app.developer, app.description ?? ""].some((value) => normalize(value).includes(wanted));
      const matchesSaved = !savedOnly || savedIds.includes(app.id);
      return matchesTerm && matchesSaved;
    });

    if (sort === "downloads") filtered.sort((a, b) => b.downloads - a.downloads);
    if (sort === "avaliados") filtered.sort((a, b) => b.rating - a.rating || b.rating_count - a.rating_count);
    if (sort === "az") filtered.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
    return filtered;
  }, [apps, term, sort, savedOnly, savedIds]);

  return (
    <div className="space-y-4">
      <div className="flex h-12 items-center gap-2 rounded-full bg-secondary px-4">
        <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
        <input
          autoFocus
          value={term}
          onChange={(event) => setTerm(event.target.value)}
          placeholder="Pesquisar apps"
          aria-label="Pesquisar apps"
          className="h-full w-full min-w-0 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-hidden"
        />
        {term && (
          <button
            type="button"
            onClick={() => setTerm("")}
            aria-label="Limpar pesquisa"
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2" aria-label="Onde pesquisar">
        <button type="button" aria-pressed={!savedOnly} onClick={() => setSavedOnly(false)} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-medium transition-colors ${!savedOnly ? "border-primary/50 bg-primary/15 text-primary" : "border-border bg-secondary/40 text-muted-foreground"}`}>
          Todos os apps
        </button>
        <button type="button" aria-pressed={savedOnly} onClick={() => setSavedOnly(true)} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-medium transition-colors ${savedOnly ? "border-primary/50 bg-primary/15 text-primary" : "border-border bg-secondary/40 text-muted-foreground"}`}>
          <Bookmark className="h-3.5 w-3.5" />Só os salvos
        </button>
      </div>
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1" aria-label="Ordenar resultados">
        {SORTS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={sort === item.id}
            onClick={() => setSort(item.id)}
            className={`shrink-0 rounded-full border px-3 py-2 text-xs font-medium transition-colors ${sort === item.id ? "border-primary/50 bg-primary/15 text-primary" : "border-border bg-secondary/40 text-muted-foreground"}`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <p className="px-1 text-xs text-muted-foreground" aria-live="polite">
        {term.trim()
          ? `${results.length} ${results.length === 1 ? "resultado" : "resultados"} para "${term.trim()}"`
          : `${results.length} ${results.length === 1 ? "app disponível" : "apps disponíveis"}`}{savedOnly ? " · Favoritos" : ""}
      </p>
      {results.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border px-4 py-14 text-center">
          <Search className="mx-auto mb-3 h-7 w-7 text-muted-foreground" />
          <p className="text-sm font-medium">{savedOnly ? "Você ainda não salvou nenhum app." : "Nenhum app encontrado."}</p>
          <p className="mt-1 text-xs text-muted-foreground">{savedOnly ? "Toque no ícone de marcador em um aplicativo para guardá-lo aqui." : "Tente outro nome ou uma palavra diferente."}</p>
          {savedOnly && <button type="button" onClick={() => setSavedOnly(false)} className="mt-3 text-xs font-semibold text-primary">Ver todos os apps</button>}
        </div>
      ) : (
        <div className="divide-y divide-border/60">
          {results.map((app) => (
            <AppRow key={app.id} app={app} />
          ))}
        </div>
      )}
    </div>
  );
}
