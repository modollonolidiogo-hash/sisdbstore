import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, ChevronRight, Info, RotateCcw, UserRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PageError, PageNotFound } from "@/components/store/RouteStates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useMe } from "@/hooks/use-me";
import { supabase } from "@/integrations/supabase/client";
import { meQuery } from "@/lib/store";
import {
  DEFAULT_PREFERENCES,
  PREFERENCE_OPTIONS,
  PREFERENCE_SECTIONS,
  STORE_VERSION,
  type Preferences,
  type PreferenceSectionId,
} from "@/lib/store-rules";

export const Route = createFileRoute("/_authenticated/ajustes")({
  validateSearch: (search: Record<string, unknown>): { secao?: string } => {
    const value = search["secao"];
    return typeof value === "string" && value ? { secao: value } : {};
  },
  head: () => ({
    meta: [
      { title: "Ajustes · Sisdb Store" },
      { name: "description", content: "Personalize todos os detalhes da Sisdb Store." },
      { property: "og:title", content: "Ajustes · Sisdb Store" },
      { property: "og:description", content: "Mais de 45 opções para personalizar a loja." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdjustPage,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});

type Change = (patch: Partial<Preferences>) => void;

function Panel({ children, title, hint }: {
  children: React.ReactNode;
  title?: string;
  hint?: string;
}) {
  return (
    <section className="card-surface space-y-4 p-4 sm:p-5">
      {title && (
        <div>
          <h2 className="font-heading text-base font-semibold">{title}</h2>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

function AdjustPage() {
  const me = useMe();
  const queryClient = useQueryClient();
  const { secao } = Route.useSearch();
  const section = PREFERENCE_SECTIONS.find((item) => item.id === secao);
  const isAccount = secao === "conta";
  const isAbout = secao === "sobre";
  const prefs = me.preferences;

  const save = useMutation({
    mutationFn: async (next: Preferences) => {
      const { error } = await supabase
        .from("profiles")
        .update({ preferences: next })
        .eq("id", me.id);
      if (error) throw new Error(error.message);
    },
    onMutate: (next) => {
      const previous = queryClient.getQueryData(meQuery.queryKey);
      queryClient.setQueryData(meQuery.queryKey, (old) =>
        old ? { ...old, preferences: next } : old,
      );
      return { previous };
    },
    onError: (_error, _next, context) => {
      if (context?.previous) queryClient.setQueryData(meQuery.queryKey, context.previous);
      toast.error("Não foi possível salvar o ajuste.");
    },
  });

  const change: Change = (patch) => save.mutate({ ...prefs, ...patch });
  const count = PREFERENCE_OPTIONS.length;

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Link
          to="/ajustes"
          search={{}}
          aria-label="Voltar para Ajustes"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Personalização</p>
          <h1 className="truncate font-heading text-2xl font-bold">
            {section?.title ?? (isAccount ? "Conta" : isAbout ? "Sobre a loja" : "Ajustes")}
          </h1>
        </div>
      </div>

      {!section && !isAccount && !isAbout && (
        <>
          <Panel title="Sua loja, do seu jeito" hint={`${count} opções para mudar aparência, tamanhos, bordas, botões, textos e muito mais. As alterações são salvas na sua conta.`}>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-xl bg-secondary/70 p-3">
                <p className="font-heading text-xl font-bold">{count}</p>
                <p className="text-[11px] text-muted-foreground">personalizações</p>
              </div>
              <div className="rounded-xl bg-secondary/70 p-3">
                <p className="font-heading text-xl font-bold">9</p>
                <p className="text-[11px] text-muted-foreground">categorias</p>
              </div>
              <div className="rounded-xl bg-secondary/70 p-3">
                <p className="font-heading text-xl font-bold">∞</p>
                <p className="text-[11px] text-muted-foreground">combinações</p>
              </div>
            </div>
          </Panel>
          <div className="space-y-2">
            {PREFERENCE_SECTIONS.map((item) => {
              const total = PREFERENCE_OPTIONS.filter((option) => option.section === item.id).length;
              return (
                <Link
                  key={item.id}
                  to="/ajustes"
                  search={{ secao: item.id }}
                  className="card-surface grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-4 transition-colors hover:bg-secondary/60 active:bg-secondary"
                >
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">{item.title}</span>
                    <span className="block text-xs text-muted-foreground">{total} opções de personalização</span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </Link>
              );
            })}
          </div>
          <div className="space-y-2 pt-2">
            <p className="px-1 text-xs font-semibold uppercase tracking-wide text-primary">Conta e loja</p>
            <Link to="/ajustes" search={{ secao: "conta" }} className="card-surface flex items-center justify-between gap-3 px-4 py-4">
              <span className="flex items-center gap-3"><UserRound className="h-5 w-5 text-primary" /><span><span className="block text-sm font-medium">Conta</span><span className="block text-xs text-muted-foreground">Nome e informações da conta</span></span></span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </Link>
            <Link to="/ajustes" search={{ secao: "sobre" }} className="card-surface flex items-center justify-between gap-3 px-4 py-4">
              <span className="flex items-center gap-3"><Info className="h-5 w-5 text-primary" /><span><span className="block text-sm font-medium">Sobre a loja</span><span className="block text-xs text-muted-foreground">Versão e restaurar aparência</span></span></span>
              <ChevronRight className="h-4 w-4 text-muted-foreground" />
            </Link>
          </div>
        </>
      )}

      {section && (
        <div className="space-y-3">
          {PREFERENCE_OPTIONS.filter((option) => option.section === section.id).map((option) => (
            <Panel key={option.id}>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{option.title}</p>
                  <p className="text-xs text-muted-foreground">{option.hint}</p>
                </div>
                {option.kind === "toggle" ? (
                  <Switch
                    checked={Boolean(prefs[option.id as keyof Preferences])}
                    onCheckedChange={(checked) => change({ [option.id]: checked } as Partial<Preferences>)}
                    aria-label={option.title}
                  />
                ) : null}
              </div>
              {option.kind === "choice" && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {option.values.map((value) => {
                    const selected = prefs[option.id as keyof Preferences] === value.id;
                    return (
                      <button
                        key={value.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => change({ [option.id]: value.id } as Partial<Preferences>)}
                        className={`min-h-10 rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${selected ? "border-primary bg-primary/15 text-primary" : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"}`}
                      >
                        {value.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </Panel>
          ))}
        </div>
      )}

      {isAccount && <AccountSection />}
      {isAbout && (
        <>
          <Panel title="Sisdb Store" hint="A versão atual da loja.">
            <p className="font-heading text-2xl font-bold text-primary">v{STORE_VERSION}</p>
          </Panel>
          <Panel title="Restaurar personalização" hint="Volta todas as opções para o visual original.">
            <Button
              type="button"
              variant="outline"
              className="w-full rounded-full"
              onClick={() => {
                save.mutate(DEFAULT_PREFERENCES);
                toast.success("Personalização padrão restaurada");
              }}
            >
              <RotateCcw className="mr-1 h-4 w-4" />
              Restaurar todas as opções
            </Button>
          </Panel>
        </>
      )}
    </div>
  );
}

function AccountSection() {
  const me = useMe();
  const queryClient = useQueryClient();
  const [name, setName] = useState(me.displayName);
  const [saving, setSaving] = useState(false);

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
    <>
      <Panel title="Nome de exibição" hint="É o nome que aparece nos seus apps e comentários.">
        <form onSubmit={saveName} className="flex flex-col gap-2 sm:flex-row">
          <Input
            aria-label="Nome de exibição"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Seu nome"
            className="flex-1"
          />
          <Button type="submit" disabled={saving} className="rounded-full font-semibold">
            {saving ? "Salvando..." : "Salvar nome"}
          </Button>
        </form>
      </Panel>
      <Panel title="E-mail da conta" hint="É o e-mail que você usa para entrar.">
        <p className="truncate rounded-xl bg-secondary px-3 py-2.5 text-sm">{me.email}</p>
      </Panel>
      <Link
        to="/perfil/$userId"
        params={{ userId: me.id }}
        className="card-surface grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 transition-colors hover:bg-secondary/60"
      >
        <UserRound className="h-5 w-5 text-primary" />
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">Meu perfil público</span>
          <span className="block truncate text-xs text-muted-foreground">Veja como as outras pessoas veem sua conta</span>
        </span>
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
      </Link>
    </>
  );
}
