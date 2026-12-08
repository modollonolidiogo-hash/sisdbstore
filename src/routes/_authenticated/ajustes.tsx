import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, Check, Palette, Sparkles, Type, UserRound } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { PageError, PageNotFound } from "@/components/store/RouteStates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useMe } from "@/hooks/use-me";
import { supabase } from "@/integrations/supabase/client";
import { meQuery } from "@/lib/store";
import { ACCENTS, DEFAULT_PREFERENCES, TEXT_SIZES, type Preferences } from "@/lib/store-rules";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/ajustes")({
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

function Block(props: { icon: ReactNode; title: string; hint: string; children: ReactNode }) {
  return (
    <section className="card-surface space-y-4 p-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary">
          {props.icon}
        </div>
        <div className="min-w-0">
          <h2 className="font-heading text-base font-semibold">{props.title}</h2>
          <p className="text-xs text-muted-foreground">{props.hint}</p>
        </div>
      </div>
      {props.children}
    </section>
  );
}

function AdjustPage() {
  const me = useMe();
  const queryClient = useQueryClient();
  const prefs = me.preferences;
  const [name, setName] = useState(me.displayName);
  const [savingName, setSavingName] = useState(false);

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
  const change = (patch: Partial<Preferences>) => save.mutate({ ...prefs, ...patch });

  async function saveName(event: FormEvent) {
    event.preventDefault();
    setSavingName(true);
    const { error } = await supabase
      .from("profiles")
      .update({ display_name: name.trim() })
      .eq("id", me.id);
    setSavingName(false);
    if (error) {
      toast.error("Não foi possível salvar o nome.");
      return;
    }
    await queryClient.invalidateQueries({ queryKey: ["me"] });
    await queryClient.invalidateQueries({ queryKey: ["apps"] });
    toast.success("Nome atualizado!");
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <Link
          to="/configuracoes"
          aria-label="Voltar"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="font-heading text-2xl font-bold">Ajustes</h1>
      </div>

      <Block
        icon={<Palette className="h-5 w-5" />}
        title="Cor da loja"
        hint="Muda a cor dos botões e dos destaques."
      >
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
      </Block>

      <Block
        icon={<Type className="h-5 w-5" />}
        title="Tamanho do texto"
        hint="Deixa as letras maiores para ler melhor."
      >
        <div
          role="radiogroup"
          aria-label="Tamanho do texto"
          className="grid grid-cols-2 gap-1 rounded-full bg-secondary p-1"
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
                  "rounded-full py-2 text-sm font-medium transition-colors",
                  selected ? "bg-primary text-primary-foreground" : "text-muted-foreground",
                )}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </Block>

      <Block
        icon={<Sparkles className="h-5 w-5" />}
        title="Animações"
        hint="Os movimentos ao tocar nos botões e trocar de aba."
      >
        <div className="flex items-center justify-between gap-3">
          <Label htmlFor="animations" className="text-sm">
            Mostrar animações
          </Label>
          <Switch
            id="animations"
            checked={prefs.animations}
            onCheckedChange={(checked) => change({ animations: checked })}
          />
        </div>
      </Block>

      <Block
        icon={<UserRound className="h-5 w-5" />}
        title="Nome de exibição"
        hint="É o nome que aparece nos seus apps e comentários."
      >
        <form onSubmit={saveName} className="flex flex-col gap-2 sm:flex-row">
          <Input
            aria-label="Nome de exibição"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Seu nome"
            className="flex-1"
          />
          <Button type="submit" disabled={savingName} className="rounded-full font-semibold">
            {savingName ? "Salvando..." : "Salvar nome"}
          </Button>
        </form>
      </Block>

      <Button
        type="button"
        variant="outline"
        className="w-full rounded-full"
        onClick={() => save.mutate(DEFAULT_PREFERENCES)}
      >
        Voltar ao visual padrão
      </Button>
    </div>
  );
}
