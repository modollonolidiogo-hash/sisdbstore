import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Search, X } from "lucide-react";
import { useMemo, useState } from "react";

import { AppRow } from "@/components/store/AppRow";
import { PageError, PageNotFound } from "@/components/store/RouteStates";
import { appsQuery } from "@/lib/store";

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

function SearchPage() {
  const { data: apps } = useSuspenseQuery(appsQuery);
  const [term, setTerm] = useState("");
  const results = useMemo(() => {
    const wanted = term.trim().toLowerCase();
    if (!wanted) return apps;
    return apps.filter((app) =>
      [app.name, app.developer, app.description].some((text) =>
        text.toLowerCase().includes(wanted),
      ),
    );
  }, [apps, term]);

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
      <p className="px-1 text-xs text-muted-foreground">
        {term.trim()
          ? `${results.length} ${results.length === 1 ? "resultado" : "resultados"} para "${term.trim()}"`
          : "Todos os apps da loja"}
      </p>
      {results.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">Nenhum app encontrado.</p>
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
