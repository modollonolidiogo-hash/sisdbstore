import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowDown, ArrowLeft, ArrowUp, ChevronRight, Copy, GripVertical, Image as ImageIcon, Images, Info, LayoutGrid, Plus, RotateCcw, Search, Trash2, Upload, UserRound, X } from "lucide-react";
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
  type HomeBlock,
  type HomeBlockType,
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

function NavigationStylePicker({ selected, onSelect }: { selected: string; onSelect: (value: string) => void }) {
  const [preview, setPreview] = useState<string | null>(null);
  const styles = [
    { id: "fixa", title: "Barra fixa", description: "Ocupa toda a largura e fica presa embaixo." },
    { id: "flutuante", title: "Barra flutuante", description: "Fica suspensa com espaço nas laterais." },
    { id: "galeria", title: "Estilo Galeria", description: "Cápsula escura, abas azuis e pesquisa separada." },
    { id: "compacta", title: "Barra minimalista", description: "Mais discreta, baixa e compacta." },
  ];
  const drawing = (id: string, large = false) => (
    <div className={`w-full rounded-xl bg-[#252525] ${large ? "p-5" : "p-2"}`}>
      <div className={`flex items-center gap-1.5 ${id === "galeria" ? "justify-center" : ""}`}>
        {id === "galeria" ? (
          <>
            <div className={`flex min-w-0 flex-1 items-center justify-around rounded-full bg-black ${large ? "gap-2 p-2" : "gap-1 p-1"}`}>
              <span className={`flex flex-1 items-center justify-center gap-1 rounded-full bg-[#087eb8] text-white ${large ? "min-h-12 text-sm" : "min-h-8 text-[9px]"}`}><LayoutGrid className={large ? "h-4 w-4" : "h-3 w-3"}/>Apps</span>
              <span className={`flex flex-1 items-center justify-center gap-1 text-white ${large ? "text-sm" : "text-[9px]"}`}><Upload className="h-3 w-3"/>Publicar</span>
              <span className={`flex flex-1 items-center justify-center gap-1 text-white ${large ? "text-sm" : "text-[9px]"}`}><UserRound className="h-3 w-3"/>Você</span>
            </div>
            <span className={`flex shrink-0 items-center justify-center rounded-full bg-black text-white ${large ? "h-12 w-12" : "h-9 w-9"}`}><Search className="h-4 w-4"/></span>
          </>
        ) : (
          <div className={`flex w-full items-center justify-around ${id === "fixa" ? "rounded-none border-t border-white/20 bg-[#111]" : id === "flutuante" ? "rounded-full border border-white/15 bg-[#111] shadow-lg" : "rounded-2xl border border-white/10 bg-[#111]"} ${large ? "min-h-16 px-3" : "min-h-11 px-1"}`}>
            {[{ label: "Apps", Icon: LayoutGrid }, { label: "Pesquisa", Icon: Search }, { label: "Publicar", Icon: Upload }, { label: "Você", Icon: UserRound }].map(({ label, Icon }, index) => (
              <span key={String(label)} className={`flex flex-col items-center justify-center gap-0.5 ${large ? "min-w-14 text-xs" : "min-w-10 text-[8px]"} ${index === 0 ? "text-sky-400" : "text-white/65"}`}>
                <Icon className={large ? "h-5 w-5" : "h-3.5 w-3.5"}/>{label as string}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        {styles.map((style) => (
          <button key={style.id} type="button" onClick={() => setPreview(style.id)} aria-pressed={selected === style.id}
            className={`rounded-2xl border p-2 text-left transition-colors ${selected === style.id ? "border-primary bg-primary/10" : "border-border bg-secondary/20 hover:bg-secondary/50"}`}>
            {drawing(style.id)}
            <span className="mt-2 flex items-center justify-between gap-1">
              <span className="text-xs font-semibold">{style.title}</span>
              {selected === style.id && <span className="text-[10px] font-bold text-primary">✓ Ativa</span>}
            </span>
            <span className="mt-1 block text-[10px] text-muted-foreground">Toque para conferir</span>
          </button>
        ))}
      </div>
      {preview && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4" role="dialog" aria-modal="true" aria-label="Conferir estilo da barra" onClick={() => setPreview(null)}>
          <div className="w-full max-w-md space-y-4 rounded-3xl border border-white/10 bg-[#151515] p-4 text-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div><p className="text-xs text-white/55">PRÉVIA DA BARRA</p><h3 className="text-lg font-semibold">{styles.find((item) => item.id === preview)?.title}</h3></div>
              <button type="button" onClick={() => setPreview(null)} aria-label="Fechar prévia" className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10"><X className="h-5 w-5"/></button>
            </div>
            <div className="rounded-2xl bg-[#303030] p-3">
              <div className="mb-14 h-24 rounded-xl bg-gradient-to-br from-[#315c72] via-[#333d69] to-[#171717]"/>
              {drawing(preview, true)}
            </div>
            <button type="button" onClick={() => { onSelect(preview); setPreview(null); }}
              className="min-h-12 w-full rounded-full bg-primary px-4 py-3 text-sm font-bold text-primary-foreground">
              ✓ Conferir e escolher esta barra
            </button>
            <p className="text-center text-xs text-white/55">Você pode trocar de estilo quando quiser.</p>
          </div>
        </div>
      )}
    </>
  );
}

function AdjustPage() {
  const me = useMe();
  const queryClient = useQueryClient();
  const { secao } = Route.useSearch();
  const section = PREFERENCE_SECTIONS.find((item) => item.id === secao);
  const isAccount = secao === "conta";
  const isAbout = secao === "sobre";
  const isEditor = secao === "editor";
  const prefs = me.preferences;

  const save = useMutation({
    scope: { id: `profile-preferences-${me.id}` },
    mutationFn: async (next: Preferences) => {
      const { data, error } = await supabase
        .from("profiles")
        .update({ preferences: next })
        .eq("id", me.id)
        .select("id")
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!data) throw new Error("A conta não autorizou a gravação das preferências. Confira a sessão e as permissões do perfil.");
    },
    retry: 1,
    onMutate: (next) => {
      const previous = queryClient.getQueryData(meQuery.queryKey);
      queryClient.setQueryData(meQuery.queryKey, (old) =>
        old ? { ...old, preferences: next } : old,
      );
      return { previous };
    },
    onError: (error, _next, context) => {
      if (context?.previous) queryClient.setQueryData(meQuery.queryKey, context.previous);
      toast.error(`Não foi possível salvar o ajuste: ${error.message}`);
    },
  });

  const change: Change = (patch) => {
    const current = queryClient.getQueryData(meQuery.queryKey)?.preferences ?? prefs;
    save.mutate({ ...current, ...patch });
  };
  const count = PREFERENCE_OPTIONS.length;

  return (
    <div className="adjust-page space-y-5">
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
            {section?.title ?? (isEditor ? "Editor da tela inicial" : isAccount ? "Conta" : isAbout ? "Sobre a loja" : "Ajustes")}
          </h1>
        </div>
      </div>

      {!section && !isAccount && !isAbout && !isEditor && (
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
          <Panel title="Editor da tela inicial" hint="Monte sua própria página: adicione blocos reais, arraste para ordenar, duplique e edite os textos.">
            <Link to="/ajustes" search={{ secao: "editor" }} className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground">
              <LayoutGrid className="h-4 w-4" /> Personalizar tela inicial
            </Link>
          </Panel>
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
          <Panel title="Tema do aplicativo" hint="No padrão do dispositivo, a loja acompanha automaticamente o modo claro ou escuro do seu celular.">
            <div className="grid grid-cols-3 gap-2">
              {([{ id: "system", label: "Padrão do dispositivo" }, { id: "light", label: "Claro" }, { id: "dark", label: "Escuro" }] as const).map((theme) => (
                <button key={theme.id} type="button" aria-pressed={prefs.themeMode === theme.id}
                  onClick={() => change({ themeMode: theme.id })}
                  className={`min-h-12 rounded-xl border px-2 py-2 text-xs font-semibold transition-colors ${prefs.themeMode === theme.id ? "border-primary bg-primary/15 text-primary" : "border-border bg-secondary/40 text-muted-foreground hover:text-foreground"}`}>
                  {theme.label}
                  {prefs.themeMode === theme.id && <span className="mt-1 block text-[10px]">✓ Ativo</span>}
                </button>
              ))}
            </div>
          </Panel>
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
              {option.kind === "choice" && option.id === "navStyle" && (
                <NavigationStylePicker
                  selected={String(prefs.navStyle)}
                  onSelect={(value) => change({ navStyle: value as Preferences["navStyle"] })}
                />
              )}
              {option.kind === "choice" && option.id !== "navStyle" && (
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

      {isEditor && <HomeEditor initial={prefs.homeLayout} enabled={prefs.customHomeEnabled} onSave={(homeLayout) => save.mutate({ ...prefs, homeLayout, customHomeEnabled: true }, { onSuccess: () => toast.success("Sua tela inicial foi salva!") })} onReset={() => save.mutate({ ...prefs, homeLayout: [], customHomeEnabled: false }, { onSuccess: () => toast.success("Tela inicial original restaurada!") })} />}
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
                save.mutate(DEFAULT_PREFERENCES, {
                  onSuccess: () => toast.success("Personalização padrão restaurada"),
                });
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


const BLOCK_TEMPLATES: { type: HomeBlockType; title: string; content?: string; target?: HomeBlock["target"] }[] = [
  { type: "heading", title: "Título da seção" },
  { type: "text", title: "Novidades da loja", content: "Escreva aqui um aviso ou uma descrição." },
  { type: "featured", title: "App em destaque" },
  { type: "new", title: "Novos aplicativos" },
  { type: "apps", title: "Todos os aplicativos" },
  { type: "button", title: "Explorar aplicativos", target: "/pesquisa" },
  { type: "spacer", title: "Espaço" },
  { type: "saved", title: "Aplicativos salvos" },
  { type: "welcome", title: "Boas-vindas", content: "Bem-vindo de volta," },
];

function HomeEditor({ initial, enabled, onSave, onReset }: { initial: HomeBlock[]; enabled: boolean; onSave: (blocks: HomeBlock[]) => void; onReset: () => void }) {
  const [blocks, setBlocks] = useState<HomeBlock[]>(() => enabled ? initial : [
    { id: crypto.randomUUID(), type: "featured", title: "Em destaque" },
    { id: crypto.randomUUID(), type: "new", title: "Novos apps" },
    { id: crypto.randomUUID(), type: "apps", title: "Sugestões para você" },
  ]);
  const [dragging, setDragging] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const update = (next: HomeBlock[]) => { setBlocks(next); setDirty(true); };
  const add = (template: typeof BLOCK_TEMPLATES[number]) => update([...blocks, { ...template, id: crypto.randomUUID() }]);
  const move = (from: number, to: number) => {
    if (to < 0 || to >= blocks.length) return;
    const next = [...blocks]; const [item] = next.splice(from, 1); next.splice(to, 0, item); update(next);
  };
  const duplicate = (index: number) => {
    const copy = { ...blocks[index], id: crypto.randomUUID(), title: blocks[index].title + " (cópia)" };
    const next = [...blocks]; next.splice(index + 1, 0, copy); update(next);
  };
  const changeBlock = (id: string, patch: Partial<HomeBlock>) => update(blocks.map((block) => block.id === id ? { ...block, ...patch } : block));
  const typeLabel = (type: HomeBlockType) => BLOCK_TEMPLATES.find((item) => item.type === type)?.title ?? type;

  return (
    <div className="space-y-4">
      <Panel title="Adicionar blocos" hint="Cada bloco abaixo aparece de verdade na tela inicial.">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {BLOCK_TEMPLATES.map((item) => (
            <button key={item.type} type="button" onClick={() => add(item)} className="flex min-h-12 items-center gap-2 rounded-xl border border-border bg-secondary/40 px-3 py-2 text-left text-xs font-semibold hover:border-primary">
              <Plus className="h-4 w-4 shrink-0 text-primary" /> {item.title}
            </button>
          ))}
        </div>
      </Panel>
      <Panel title="Sua tela inicial" hint="Segure e arraste um bloco para mudar a ordem. No celular, também use as setas.">
        <div className="space-y-3">
          {blocks.map((block, index) => (
            <div key={block.id} data-home-block={block.id} draggable onDragStart={() => setDragging(block.id)} onDragOver={(event) => event.preventDefault()} onDrop={() => {
              if (!dragging || dragging === block.id) return;
              const from = blocks.findIndex((item) => item.id === dragging);
              const to = blocks.findIndex((item) => item.id === block.id);
              move(from, to); setDragging(null);
            }} onDragEnd={() => setDragging(null)}
              className={`rounded-2xl border p-3 space-y-2 ${dragging === block.id ? "border-primary bg-primary/10 opacity-70" : "border-border bg-secondary/20"}`}>
              <div className="flex items-center gap-2">
                <div
                  className="touch-none cursor-grab rounded-lg p-1 active:cursor-grabbing"
                  role="button"
                  aria-label={`Arrastar bloco ${index + 1}`}
                  onTouchStart={() => setDragging(block.id)}
                  onTouchMove={(event) => {
                    if (!dragging) return;
                    event.preventDefault();
                    const touch = event.touches[0];
                    if (!touch) return;
                    const target = event.currentTarget.ownerDocument
                      .elementFromPoint(touch.clientX, touch.clientY)
                      ?.closest<HTMLElement>("[data-home-block]");
                    const targetId = target?.dataset.homeBlock;
                    if (!targetId || targetId === dragging) return;
                    const from = blocks.findIndex((item) => item.id === dragging);
                    const to = blocks.findIndex((item) => item.id === targetId);
                    if (from >= 0 && to >= 0) move(from, to);
                  }}
                  onTouchEnd={() => setDragging(null)}
                  onTouchCancel={() => setDragging(null)}
                >
                  <GripVertical className="h-5 w-5 shrink-0 text-muted-foreground" />
                </div>
                <span className="min-w-0 flex-1 text-xs font-semibold text-primary">{typeLabel(block.type)} · Bloco {index + 1}</span>
                <button type="button" aria-label="Mover para cima" disabled={index === 0} onClick={() => move(index, index - 1)} className="rounded-lg p-1.5 hover:bg-secondary disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
                <button type="button" aria-label="Mover para baixo" disabled={index === blocks.length - 1} onClick={() => move(index, index + 1)} className="rounded-lg p-1.5 hover:bg-secondary disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
                <button type="button" aria-label="Duplicar bloco" onClick={() => duplicate(index)} className="rounded-lg p-1.5 hover:bg-secondary"><Copy className="h-4 w-4" /></button>
                <button type="button" aria-label="Excluir bloco" onClick={() => update(blocks.filter((item) => item.id !== block.id))} className="rounded-lg p-1.5 text-destructive hover:bg-destructive/10"><Trash2 className="h-4 w-4" /></button>
              </div>
              {block.type !== "spacer" && (
                <Input value={block.title} onChange={(event) => changeBlock(block.id, { title: event.target.value })} placeholder="Nome do bloco" aria-label="Nome do bloco" />
              )}
              {block.type === "text" && <textarea value={block.content ?? ""} onChange={(event) => changeBlock(block.id, { content: event.target.value })} placeholder="Escreva o conteúdo..." className="min-h-20 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm" />}
              {block.type === "button" && (
                <select value={block.target ?? "/pesquisa"} onChange={(event) => changeBlock(block.id, { target: event.target.value as HomeBlock["target"] })} className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm">
                  <option value="/pesquisa">Abrir pesquisa</option><option value="/publicar">Abrir publicar</option><option value="/configuracoes">Abrir meu perfil</option><option value="/ajustes">Abrir ajustes</option>
                </select>
              )}
            </div>
          ))}
          {blocks.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">Sua tela está vazia. Adicione um bloco acima.</p>}
        </div>
      </Panel>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button type="button" variant="outline" className="flex-1 rounded-full" onClick={onReset}>Usar tela original</Button>
        <Button type="button" variant="outline" className="flex-1 rounded-full" onClick={() => update([])}>Limpar blocos</Button>
        <Button type="button" className="flex-1 rounded-full" disabled={!dirty} onClick={() => onSave(blocks)}>Salvar tela inicial</Button>
      </div>
      <p className="text-center text-xs text-muted-foreground">As alterações só aparecem para sua conta depois de salvar. Você pode voltar aqui e editar quando quiser.</p>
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
