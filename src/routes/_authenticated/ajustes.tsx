import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Info,
  LayoutGrid,
  Palette,
  RotateCcw,
  Sparkles,
  Type,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { PageError, PageNotFound } from "@/components/store/RouteStates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useMe } from "@/hooks/use-me";
import { supabase } from "@/integrations/supabase/client";
import { meQuery } from "@/lib/store";
import {
  ACCENTS,
  DEFAULT_PREFERENCES,
  STORE_VERSION,
  TEXT_SIZES,
  type Preferences,
} from "@/lib/store-rules";
import { cn } from "@/lib/utils";

const SECTIONS = [
  { id: "aparencia", title: "Aparência", icon: Palette, group: "Personalização" },
  { id: "texto", title: "Texto e leitura", icon: Type, group: "Personalização" },
  { id: "movimento", title: "Animações", icon: Sparkles, group: "Personalização" },
  { id: "inicio", title: "Tela inicial", icon: LayoutGrid, group: "Personalização" },
  { id: "conta", title: "Conta", icon: UserRound, group: "Conta e loja" },
  { id: "sobre", title: "Sobre a loja", icon: Info, group: "Conta e loja" },
] as const;
type SectionId = (typeof SECTIONS)[number]["id"];
const GROUPS = ["Personalização", "Conta e loja"] as const;

export const Route = createFileRoute("/_authenticated/ajustes")({
  validateSearch: (search: Record<string, unknown>): { secao?: string } => {
    const value = search["secao"];
    return typeof value === "string" && value ? { secao: value } : {};
  },
  head: () => ({
    meta: [
      { title: "Ajustes · Sisdb Store" },
      { name: "description", content: "Personalize a cor, o texto e as animações da Sisdb Store." },
      { property: "og:title", content: "Ajustes · Sisdb Store" },
      { property: "og:description", content: "Personalize a cor, o texto e as animações da loja." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdjustPage,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});

type Change = (patch: Partial<Preferences>) => void;

function IconBadge({ icon: Icon }: { icon: LucideIcon }) {
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
      <Icon className="h-5 w-5" />
    </span>
  );
}

function Panel(props: { title?: string; hint?: string; children: ReactNode }) {
  return (
    <section className="card-surface space-y-4 p-5">
      {props.title && (
        <div className="min-w-0">
          <h2 className="font-heading text-base font-semibold">{props.title}</h2>
          {props.hint && <p className="text-xs text-muted-foreground">{props.hint}</p>}
        </div>
      )}
      {props.children}
    </section>
  );
}

function ToggleRow(props: {
  id: string;
  title: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
      <label htmlFor={props.id} className="min-w-0 cursor-pointer">
        <span className="block text-sm font-medium">{props.title}</span>
        <span className="block text-xs text-muted-foreground">{props.hint}</span>
      </label>
      <Switch id={props.id} checked={props.checked} onCheckedChange={props.onChange} />
    </div>
  );
}

function AdjustPage() {
  const me = useMe();
  const queryClient = useQueryClient();
  const { secao } = Route.useSearch();
  const section = SECTIONS.find((item) => item.id === secao);
  const prefs = me.preferences;

  const save = useMutation({
    mutationFn: async (next: Preferences) => {
      const { error } = await supabase
        .from("profiles")
        .update({ preferences: next })
        .eq("id", me.id);
      if (error) throw new Error(error.message);
    },
    // Show the new look right away; undo it if saving fails.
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

  const accentLabel = ACCENTS.find((item) => item.id === prefs.accent)?.label ?? "";
  const sizeLabel = TEXT_SIZES.find((item) => item.id === prefs.textSize)?.label ?? "";
  const hints: Record<SectionId, string> = {
    aparencia: `${accentLabel} · ${prefs.blackBackground ? "fundo preto" : "fundo escuro"}`,
    texto: `Tamanho ${sizeLabel.toLowerCase()}`,
    movimento: prefs.animations ? "Ligadas" : "Desligadas",
    inicio: prefs.showFeatured ? "Com o cartão Em destaque" : "Sem o cartão Em destaque",
    conta: me.displayName,
    sobre: `Versão ${STORE_VERSION}`,
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        {section ? (
          <Link
            to="/ajustes"
            search={{}}
            aria-label="Voltar para Ajustes"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
        ) : (
          <Link
            to="/configuracoes"
            aria-label="Voltar"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
        )}
        <div className="min-w-0">
          {section && <p className="text-xs text-muted-foreground">Ajustes</p>}
          <h1 className="truncate font-heading text-2xl font-bold">
            {section ? section.title : "Ajustes"}
          </h1>
        </div>
      </div>

      {!section &&
        GROUPS.map((group) => (
          <section key={group} className="space-y-2">
            <h2 className="px-1 text-xs font-semibold tracking-wide text-primary uppercase">
              {group}
            </h2>
            <div className="divide-y divide-border/60 overflow-hidden rounded-3xl border border-border bg-card">
              {SECTIONS.filter((item) => item.group === group).map((item) => (
                <Link
                  key={item.id}
                  to="/ajustes"
                  search={{ secao: item.id }}
                  className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-secondary/60 active:bg-secondary"
                >
                  <IconBadge icon={item.icon} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{item.title}</span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {hints[item.id]}
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </Link>
              ))}
            </div>
          </section>
        ))}

      {section?.id === "aparencia" && <AppearanceSection prefs={prefs} change={change} />}
      {section?.id === "texto" && <TextSection prefs={prefs} change={change} />}
      {section?.id === "movimento" && (
        <Panel>
          <ToggleRow
            id="animations"
            title="Mostrar animações"
            hint="Os movimentos ao tocar nos botões, trocar de aba e abrir janelas."
            checked={prefs.animations}
            onChange={(checked) => {
              change({ animations: checked });
              toast.success(checked ? "Animações ligadas" : "Animações desligadas");
            }}
          />
          <div className="rounded-2xl border border-border bg-secondary/50 p-4">
            <p className="mb-3 text-xs text-muted-foreground">
              Toque no botão abaixo para testar: com as animações ligadas ele encolhe um pouco, com
              elas desligadas ele fica parado.
            </p>
            <button
              type="button"
              className="h-11 w-full rounded-full bg-primary text-sm font-semibold text-primary-foreground transition-transform duration-200 active:scale-90"
            >
              Botão de teste
            </button>
          </div>
        </Panel>
      )}
      {section?.id === "inicio" && (
        <Panel>
          <ToggleRow
            id="featured"
            title="Cartão “Em destaque”"
            hint="O cartão grande com a foto do app mais baixado, no topo da tela inicial."
            checked={prefs.showFeatured}
            onChange={(checked) => change({ showFeatured: checked })}
          />
        </Panel>
      )}
      {section?.id === "conta" && <AccountSection />}
      {section?.id === "sobre" && (
        <>
          <Panel>
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
              <div className="min-w-0">
                <p className="text-sm font-medium">Sisdb Store</p>
                <p className="text-xs text-muted-foreground">
                  A cada atualização da loja, uma nova versão aparece aqui.
                </p>
              </div>
              <span className="shrink-0 rounded-full border border-primary/40 bg-primary/15 px-3 py-1 font-heading text-sm font-semibold text-primary">
                v{STORE_VERSION}
              </span>
            </div>
          </Panel>
          <Panel
            title="Visual padrão"
            hint="Volta para o verde neon, fundo escuro, texto normal, animações ligadas e cartão Em destaque."
          >
            <Button
              type="button"
              variant="outline"
              className="w-full rounded-full"
              onClick={() => {
                save.mutate(DEFAULT_PREFERENCES);
                toast.success("Visual padrão restaurado");
              }}
            >
              <RotateCcw className="mr-1 h-4 w-4" />
              Voltar ao visual padrão
            </Button>
          </Panel>
        </>
      )}
    </div>
  );
}

function AppearanceSection({ prefs, change }: { prefs: Preferences; change: Change }) {
  return (
    <>
      <Panel title="Cor da loja" hint="Muda a cor dos botões e dos destaques.">
        <div role="radiogroup" aria-label="Cor da loja" className="grid grid-cols-5 gap-2">
          {ACCENTS.map((item) => {
            const selected = prefs.accent === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={selected}
                data-accent={item.id}
                onClick={() => change({ accent: item.id })}
                className="flex min-w-0 flex-col items-center gap-1.5 rounded-2xl py-2 transition-transform duration-150 active:scale-95"
              >
                <span
                  className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground ring-offset-2 ring-offset-card transition-shadow",
                    selected && "shadow-neon ring-2 ring-primary",
                  )}
                >
                  {selected && <Check className="h-5 w-5" />}
                </span>
                <span
                  className={cn(
                    "w-full truncate text-center text-[11px]",
                    selected ? "font-semibold text-foreground" : "text-muted-foreground",
                  )}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </Panel>
      <Panel>
        <ToggleRow
          id="black"
          title="Fundo preto"
          hint="Deixa o fundo da loja totalmente preto em vez de cinza escuro."
          checked={prefs.blackBackground}
          onChange={(checked) => change({ blackBackground: checked })}
        />
      </Panel>
    </>
  );
}

function TextSection({ prefs, change }: { prefs: Preferences; change: Change }) {
  return (
    <>
      <Panel title="Tamanho do texto" hint="Deixa as letras maiores para ler melhor.">
        <div
          role="radiogroup"
          aria-label="Tamanho do texto"
          className="grid grid-cols-3 gap-1 rounded-full bg-secondary p-1"
        >
          {TEXT_SIZES.map((item) => {
            const selected = prefs.textSize === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => change({ textSize: item.id })}
                className={cn(
                  "min-w-0 truncate rounded-full px-2 py-2 text-sm font-medium transition-colors",
                  selected ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </Panel>
      <Panel title="Exemplo" hint="É assim que os textos da loja ficam.">
        <div className="rounded-2xl border border-border bg-secondary/50 p-4">
          <p className="font-heading text-base font-semibold">Nome do app</p>
          <p className="text-sm text-muted-foreground">
            Este app serve para mostrar como as descrições aparecem na loja.
          </p>
        </div>
      </Panel>
    </>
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
        <IconBadge icon={UserRound} />
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">Meu perfil público</span>
          <span className="block truncate text-xs text-muted-foreground">
            Veja como as outras pessoas veem a sua conta
          </span>
        </span>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
      </Link>
    </>
  );
}
