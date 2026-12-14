import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  ChevronRight,
  LogOut,
  Pencil,
  Plus,
  Settings2,
  ShieldCheck,
  Store,
  Upload,
  UserRound,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";

import { AppIcon } from "@/components/store/AppIcon";
import { EditAppDialog } from "@/components/store/EditAppDialog";
import { NewVersionDialog } from "@/components/store/NewVersionDialog";
import { DeleteOwnApp } from "@/components/store/RemoveApp";
import { PageError, PageNotFound } from "@/components/store/RouteStates";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/use-me";
import { supabase } from "@/integrations/supabase/client";
import { appsQuery, initialOf } from "@/lib/store";
import { STORE_VERSION, totalDownloads } from "@/lib/store-rules";

export const Route = createFileRoute("/_authenticated/configuracoes")({
  head: () => ({
    meta: [
      { title: "Você · Sisdb Store" },
      { name: "description", content: "Sua conta e seus apps na Sisdb Store." },
      { property: "og:title", content: "Você · Sisdb Store" },
      { property: "og:description", content: "Sua conta e seus apps na Sisdb Store." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SettingsPage,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});

const ROW =
  "grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-secondary/60 active:bg-secondary";

function RowBody(props: { icon: ReactNode; title: string; hint: string }) {
  return (
    <>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
        {props.icon}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium">{props.title}</span>
        <span className="block truncate text-xs text-muted-foreground">{props.hint}</span>
      </span>
      <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
    </>
  );
}

function SettingsPage() {
  const me = useMe();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [signingOut, setSigningOut] = useState(false);
  const { data: apps = [] } = useQuery(appsQuery);
  const mine = apps.filter((app) => app.created_by === me.id);
  const ratings = mine.reduce((sum, app) => sum + app.rating_count, 0);
  const stats = [
    { label: mine.length === 1 ? "app" : "apps", value: mine.length },
    { label: "downloads", value: totalDownloads(mine) },
    { label: ratings === 1 ? "avaliação" : "avaliações", value: ratings },
  ];

  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await queryClient.cancelQueries();
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      queryClient.clear();
      await navigate({ to: "/auth", replace: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível sair da conta. Tente novamente.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="sr-only">Você</h1>

      <section className="overflow-hidden rounded-3xl border border-border bg-card">
        <div className="bg-linear-to-br from-primary/25 via-primary/5 to-transparent px-5 pt-7 pb-5 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center avatar rounded-full border-2 border-primary/60 bg-background font-heading text-3xl font-bold text-primary shadow-neon">
            {initialOf(me.displayName)}
          </div>
          <p className="mt-3 truncate font-heading text-xl font-bold">{me.displayName}</p>
          <p className="truncate text-sm text-muted-foreground">{me.email}</p>
          {me.isAdmin && (
            <span className="mt-2 inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/15 px-3 py-1 text-[11px] font-semibold text-primary">
              <ShieldCheck className="h-3.5 w-3.5" />
              Administrador
            </span>
          )}
        </div>
        <div className="grid grid-cols-3 divide-x divide-border border-t border-border">
          {stats.map((item) => (
            <div key={item.label} className="min-w-0 px-2 py-3 text-center">
              <p className="font-heading text-lg font-bold">{item.value}</p>
              <p className="truncate text-[11px] text-muted-foreground">{item.label}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="divide-y divide-border/60 overflow-hidden rounded-3xl border border-border bg-card">
        <Link to="/ajustes" className={ROW}>
          <RowBody
            icon={<Settings2 className="h-5 w-5" />}
            title="Ajustes"
            hint="Cores, formas, botões, texto, barras e muito mais"
          />
        </Link>
        <Link to="/perfil/$userId" params={{ userId: me.id }} className={ROW}>
          <RowBody
            icon={<UserRound className="h-5 w-5" />}
            title="Meu perfil público"
            hint="Veja como as outras pessoas veem a sua conta"
          />
        </Link>
        <Link to="/publicar" className={ROW}>
          <RowBody
            icon={<Upload className="h-5 w-5" />}
            title="Publicar um app"
            hint="Envie um app novo para a loja"
          />
        </Link>
        <button type="button" onClick={() => void signOut()} className={ROW}>
          <RowBody icon={<LogOut className="h-5 w-5" />} title="Sair" hint="Sair desta conta" />
        </button>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-semibold">Meus apps</h2>
          <span className="shrink-0 text-xs text-muted-foreground">
            {mine.length} {mine.length === 1 ? "app" : "apps"}
          </span>
        </div>
        {mine.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border py-12 text-center">
            <Store className="mx-auto mb-2 h-6 w-6 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Você ainda não publicou nenhum app.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {mine.map((app) => (
              <li key={app.id} className="card-surface p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <AppIcon app={app} className="h-12 w-12 shrink-0" rounded="rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <Link
                      to="/app/$appId"
                      params={{ appId: app.id }}
                      className="block truncate font-heading text-sm font-semibold hover:text-primary"
                    >
                      {app.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">Versão atual: v{app.version}</p>
                  </div>
                  <div className="ml-auto flex shrink-0 flex-wrap items-center gap-1">
                    <EditAppDialog
                      app={app}
                      trigger={
                        <Button variant="outline" size="sm" className="rounded-full">
                          <Pencil className="mr-1 h-4 w-4" />
                          Editar
                        </Button>
                      }
                    />
                    <NewVersionDialog
                      app={app}
                      trigger={
                        <Button variant="outline" size="sm" className="rounded-full">
                          <Plus className="mr-1 h-4 w-4" />
                          Nova versão
                        </Button>
                      }
                    />
                    <DeleteOwnApp app={app} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card-surface grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 p-5">
        <div className="min-w-0">
          <h2 className="font-heading text-base font-semibold">Sobre a Sisdb Store</h2>
          <p className="text-sm text-muted-foreground">
            A cada atualização da loja, uma nova versão aparece aqui.
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-primary/40 bg-primary/15 px-3 py-1 font-heading text-sm font-semibold text-primary">
          v{STORE_VERSION}
        </span>
      </section>
    </div>
  );
}
