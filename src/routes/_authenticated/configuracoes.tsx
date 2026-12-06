import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { LogOut, Pencil, Plus, Store, Upload } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AppIcon } from "@/components/store/AppIcon";
import { EditAppDialog } from "@/components/store/EditAppDialog";
import { NewVersionDialog } from "@/components/store/NewVersionDialog";
import { DeleteOwnApp } from "@/components/store/RemoveApp";
import { PageError, PageNotFound } from "@/components/store/RouteStates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMe } from "@/hooks/use-me";
import { supabase } from "@/integrations/supabase/client";
import { appsQuery, initialOf } from "@/lib/store";

const STORE_VERSION = "8.2";

export const Route = createFileRoute("/_authenticated/configuracoes")({
  head: () => ({
    meta: [
      { title: "Configurações · Sisdb Store" },
      { name: "description", content: "Sua conta e seus apps na Sisdb Store." },
      { property: "og:title", content: "Configurações · Sisdb Store" },
      { property: "og:description", content: "Sua conta e seus apps na Sisdb Store." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(appsQuery),
  component: SettingsPage,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});

function SettingsPage() {
  const me = useMe();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: apps } = useSuspenseQuery(appsQuery);
  const mine = apps.filter((app) => app.created_by === me.id);
  const [name, setName] = useState(me.displayName);
  const [saving, setSaving] = useState(false);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  async function saveName(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: name.trim() })
      .eq("id", me.id);
    setSaving(false);
    if (error) {
      toast.error("Não foi possível salvar o nome.");
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["me"] });
    await queryClient.invalidateQueries({ queryKey: ["apps"] });
    toast.success("Nome atualizado!");
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <h1 className="font-heading text-2xl font-bold sm:text-3xl">Configurações</h1>

      <section className="card-surface space-y-4 p-5">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-primary/10 font-heading text-xl font-semibold text-primary">
            {initialOf(me.displayName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-heading text-base font-semibold">{me.displayName}</p>
            <p className="truncate text-sm text-muted-foreground">{me.email}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="shrink-0 rounded-full"
            onClick={() => void signOut()}
          >
            <LogOut className="mr-1 h-4 w-4" />
            Sair
          </Button>
        </div>
        <form onSubmit={saveName} className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-2">
            <Label htmlFor="display-name">Nome de exibição</Label>
            <Input
              id="display-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Seu nome"
            />
          </div>
          <Button type="submit" disabled={saving} className="rounded-full font-semibold">
            {saving ? "Salvando..." : "Salvar nome"}
          </Button>
        </form>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-semibold">Meus apps</h2>
          <Button asChild size="sm" className="rounded-full">
            <Link to="/publicar">
              <Upload className="mr-1 h-4 w-4" />
              Publicar
            </Link>
          </Button>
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

      <section className="card-surface space-y-1 p-5">
        <h2 className="font-heading text-base font-semibold">Sobre a Sisdb Store</h2>
        <p className="text-sm text-muted-foreground">
          Versão {STORE_VERSION} — a cada atualização da loja, uma nova versão aparece aqui.
        </p>
      </section>
    </div>
  );
}
