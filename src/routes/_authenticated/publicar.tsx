import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  Check,
  CircleCheck,
  ImagePlus,
  Link2,
  Loader2,
  Play,
  Rocket,
  Timer,
  TriangleAlert,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import tutorial from "@/assets/tutorial-publicar.mp4.asset.json";
import { PageError, PageNotFound } from "@/components/store/RouteStates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { useMe } from "@/hooks/use-me";
import { supabase } from "@/integrations/supabase/client";
import { uploadImage } from "@/lib/store";
import {
  TUTORIAL_SECONDS,
  isHttpUrl,
  validatePublish,
  type PublishForm,
} from "@/lib/store-rules";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/publicar")({
  head: () => ({
    meta: [
      { title: "Publicar · Sisdb Store" },
      { name: "description", content: "Publique seu app na Sisdb Store." },
      { property: "og:title", content: "Publicar · Sisdb Store" },
      { property: "og:description", content: "Publique seu app na Sisdb Store." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PublishPage,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});

const STEPS = ["Tutorial", "Dados do app"] as const;

function PublishPage() {
  const me = useMe();
  const current = me.tutorialWatched ? 1 : 0;
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header className="overflow-hidden rounded-3xl border border-border bg-card">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 bg-linear-to-br from-primary/25 via-primary/5 to-transparent p-5">
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-neon">
            <Upload className="h-7 w-7" />
          </span>
          <div className="min-w-0">
            <h1 className="font-heading text-2xl font-bold">
              Publicar <span className="neon-text">app</span>
            </h1>
            <p className="text-sm text-muted-foreground">
              Seu app aparece na loja para todo mundo baixar.
            </p>
          </div>
        </div>
        <ol className="grid grid-cols-2 border-t border-border">
          {STEPS.map((label, index) => (
            <li
              key={label}
              aria-current={index === current ? "step" : undefined}
              className={cn(
                "flex min-w-0 items-center justify-center gap-2 px-3 py-3 text-xs font-medium",
                index === current ? "text-primary" : "text-muted-foreground",
                index > 0 && "border-l border-border",
              )}
            >
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                  index <= current ? "bg-primary text-primary-foreground" : "bg-secondary",
                )}
              >
                {index < current ? <Check className="h-3.5 w-3.5" /> : index + 1}
              </span>
              <span className="truncate">{label}</span>
            </li>
          ))}
        </ol>
      </header>
      {me.tutorialWatched ? <PublishForm_ /> : <TutorialGate />}
    </div>
  );
}

function TutorialGate() {
  const me = useMe();
  const queryClient = useQueryClient();
  const video = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [left, setLeft] = useState(TUTORIAL_SECONDS);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!started || left <= 0) return;
    const timer = setTimeout(() => setLeft((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [started, left]);

  useEffect(() => {
    if (left > 0) return;
    let active = true;
    void supabase
      .from("profiles")
      .update({ tutorial_watched: true })
      .eq("id", me.id)
      .then(({ error: failed }) => {
        if (!active) return;
        if (failed) setError("Não foi possível salvar que você viu o tutorial.");
        else void queryClient.invalidateQueries({ queryKey: ["me"] });
      });
    return () => {
      active = false;
    };
  }, [left, me.id, queryClient]);

  return (
    <div className="space-y-4">
      <section className="card-surface space-y-4 p-5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
          <div className="min-w-0 space-y-1">
            <h2 className="font-heading text-base font-semibold">
              Antes de publicar: assista ao <span className="neon-text">tutorial</span>
            </h2>
            <p className="text-sm text-muted-foreground">
              Toque no botão para começar a contagem. O vídeo continua rodando normalmente.
            </p>
          </div>
          <div
            aria-hidden
            className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-full border-2 border-primary/60 bg-primary/10 text-primary"
          >
            <span className="font-heading text-xl leading-none font-bold">{left}</span>
            <span className="text-[10px]">seg</span>
          </div>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        {left === 0 ? (
          <p className="flex items-center gap-2 text-sm text-primary">
            <Loader2 className="h-4 w-4 animate-spin" />
            Tutorial concluído, liberando o formulário...
          </p>
        ) : (
          <Button
            size="lg"
            onClick={() => {
              setStarted(true);
              void video.current?.play().catch(() => undefined);
            }}
            disabled={started}
            className="w-full rounded-full font-semibold"
          >
            <Play className="mr-1 h-4 w-4" />
            {started ? `Aguarde ${left}s` : "Começar a contagem"}
          </Button>
        )}
        <div className="space-y-2">
          <p className="flex items-start gap-2 text-xs text-muted-foreground">
            <Timer className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
            {started
              ? `Contagem em andamento: faltam ${left}s.`
              : `A contagem de ${TUTORIAL_SECONDS} segundos só começa quando você tocar no botão acima.`}
          </p>
          <Progress value={((TUTORIAL_SECONDS - left) / TUTORIAL_SECONDS) * 100} />
        </div>
      </section>
      <video
        ref={video}
        src={tutorial.url}
        controls
        playsInline
        preload="metadata"
        className="aspect-[9/20] max-h-[70vh] w-full rounded-3xl border border-border bg-card object-contain"
      />
      <div className="flex items-start gap-3 rounded-2xl border border-primary/30 bg-primary/10 p-4">
        <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <p className="text-sm text-muted-foreground">
          O link de download precisa ser criado no{" "}
          <span className="font-medium text-foreground">MediaFire</span>. Sem esse link, ninguém
          consegue baixar o app.
        </p>
      </div>
    </div>
  );
}

/** Temporary links to show the chosen photos before they are sent. */
function usePreviews(files: File[]): string[] {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    const next = files.map((file) => URL.createObjectURL(file));
    setUrls(next);
    return () => next.forEach((url) => URL.revokeObjectURL(url));
  }, [files]);
  return urls;
}

function Step(props: { number: number; title: string; hint: string; children: ReactNode }) {
  return (
    <section className="card-surface space-y-4 p-5">
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 font-heading text-sm font-bold text-primary">
          {props.number}
        </span>
        <div className="min-w-0">
          <h2 className="font-heading text-base font-semibold">{props.title}</h2>
          <p className="text-xs text-muted-foreground">{props.hint}</p>
        </div>
      </div>
      {props.children}
    </section>
  );
}

function PublishForm_() {
  const me = useMe();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<PublishForm>({
    name: "",
    version: "1.0",
    download_url: "",
    description: "",
  });
  const [icon, setIcon] = useState<File | null>(null);
  const [shots, setShots] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key: keyof PublishForm, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));

  const iconFiles = useMemo(() => (icon ? [icon] : []), [icon]);
  const iconPreview = usePreviews(iconFiles)[0];
  const shotPreviews = usePreviews(shots);
  const linkOk = isHttpUrl(form.download_url);
  const checklist = [
    { label: "Nome", done: form.name.trim() !== "" },
    { label: "Versão", done: form.version.trim() !== "" },
    { label: "Link", done: linkOk },
    { label: "Ícone", done: icon !== null },
  ];
  const doneCount = checklist.filter((item) => item.done).length;

  async function submit(event: FormEvent) {
    event.preventDefault();
    const problem = validatePublish(form, icon !== null);
    if (problem || !icon) {
      setError(problem ?? "");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const iconUrl = await uploadImage(icon, me.id);
      const screenshots: string[] = [];
      for (const file of shots) screenshots.push(await uploadImage(file, me.id));
      const created = await supabase
        .from("store_apps")
        .insert({
          name: form.name.trim(),
          version: form.version.trim(),
          download_url: form.download_url.trim(),
          description: form.description.trim(),
          icon_url: iconUrl,
          screenshots,
          developer: me.displayName,
          created_by: me.id,
        })
        .select("id")
        .single();
      if (created.error) throw new Error("Não foi possível publicar o app.");
      await supabase.from("app_versions").insert({
        app_id: created.data.id,
        version: form.version.trim(),
        notes: "Primeira versão publicada.",
        download_url: form.download_url.trim(),
        created_by: me.id,
      });
      await queryClient.invalidateQueries({ queryKey: ["apps"] });
      toast.success("App publicado!");
      await navigate({ to: "/app/$appId", params: { appId: created.data.id } });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível publicar o app.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <section className="space-y-2">
        <h2 className="px-1 text-xs font-semibold tracking-wide text-primary uppercase">
          Como vai aparecer na loja
        </h2>
        <div className="card-surface grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 p-4">
          {iconPreview ? (
            <img
              src={iconPreview}
              alt=""
              className="h-16 w-16 shrink-0 rounded-2xl border border-border object-cover"
            />
          ) : (
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-dashed border-border bg-secondary text-muted-foreground">
              <ImagePlus className="h-6 w-6" />
            </span>
          )}
          <div className="min-w-0">
            <p className="truncate font-heading text-base font-semibold">
              {form.name.trim() || "Nome do app"}
            </p>
            <p className="truncate text-xs text-primary">{me.displayName}</p>
            <p className="truncate text-xs text-muted-foreground">
              Versão {form.version.trim() || "1.0"}
            </p>
          </div>
        </div>
      </section>

      <Step number={1} title="Sobre o app" hint="O nome, a versão e o que ele faz.">
        <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <div className="space-y-2">
            <Label htmlFor="name">Nome do app</Label>
            <Input
              id="name"
              value={form.name}
              onChange={(event) => set("name", event.target.value)}
              placeholder="Meu app incrível"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="version">Versão</Label>
            <Input
              id="version"
              value={form.version}
              onChange={(event) => set("version", event.target.value)}
              placeholder="1.0"
            />
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-3">
            <Label htmlFor="description">Descrição</Label>
            <span className="shrink-0 text-[11px] text-muted-foreground">
              {form.description.length} letras
            </span>
          </div>
          <Textarea
            id="description"
            value={form.description}
            onChange={(event) => set("description", event.target.value)}
            placeholder="Explique o que o app faz, para quem serve, o que tem de novo..."
            rows={5}
            className="resize-none"
          />
        </div>
      </Step>

      <Step number={2} title="Link de download" hint="É por ele que as pessoas baixam o app.">
        <div className="space-y-2">
          <Label htmlFor="link">Link do MediaFire</Label>
          <div className="relative">
            <Link2 className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="link"
              inputMode="url"
              value={form.download_url}
              onChange={(event) => set("download_url", event.target.value)}
              placeholder="https://www.mediafire.com/file/..."
              className="pr-9 pl-9"
            />
            {linkOk && (
              <CircleCheck className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-primary" />
            )}
          </div>
          <p className="flex items-start gap-2 text-xs text-muted-foreground">
            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
            Crie o link no MediaFire e cole aqui. Ele precisa começar com http:// ou https://
          </p>
        </div>
      </Step>

      <Step number={3} title="Imagens" hint="O ícone é obrigatório; as fotos são opcionais.">
        <div className="space-y-2">
          <Label htmlFor="icon">Ícone do app</Label>
          <label
            htmlFor="icon"
            className="grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] items-center gap-4 rounded-2xl border border-dashed border-border bg-secondary/40 p-4 transition-colors hover:border-primary/50"
          >
            {iconPreview ? (
              <img
                src={iconPreview}
                alt="Ícone escolhido"
                className="h-16 w-16 shrink-0 rounded-2xl object-cover"
              />
            ) : (
              <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary">
                <ImagePlus className="h-6 w-6" />
              </span>
            )}
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">
                {icon ? icon.name : "Toque para escolher uma foto"}
              </span>
              <span className="block text-xs text-muted-foreground">
                {icon ? "Toque para trocar" : "De preferência uma foto quadrada"}
              </span>
            </span>
          </label>
          <input
            id="icon"
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => setIcon(event.target.files?.[0] ?? null)}
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-3">
            <Label htmlFor="shots">Fotos do app</Label>
            <span className="shrink-0 text-[11px] text-muted-foreground">
              {shots.length} {shots.length === 1 ? "foto" : "fotos"}
            </span>
          </div>
          <div className="no-scrollbar -mx-1 flex gap-3 overflow-x-auto px-1 pb-1">
            {shots.map((file, index) => (
              <div key={`${file.name}-${index}`} className="relative shrink-0">
                <img
                  src={shotPreviews[index]}
                  alt={`Foto ${index + 1}`}
                  className="h-40 w-24 rounded-xl border border-border bg-secondary object-cover"
                />
                <button
                  type="button"
                  aria-label={`Remover foto ${index + 1}`}
                  onClick={() => setShots((current) => current.filter((_, i) => i !== index))}
                  className="absolute top-1 right-1 flex h-7 w-7 items-center justify-center rounded-full bg-background/90 text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ))}
            <label
              htmlFor="shots"
              className="flex h-40 w-24 shrink-0 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-secondary/40 px-2 text-center transition-colors hover:border-primary/50"
            >
              <ImagePlus className="h-6 w-6 text-primary" />
              <span className="text-[11px] text-muted-foreground">Adicionar fotos</span>
            </label>
          </div>
          <input
            id="shots"
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              if (files.length) setShots((current) => [...current, ...files]);
              event.target.value = "";
            }}
          />
        </div>
      </Step>

      <section className="card-surface space-y-4 p-5">
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-heading text-base font-semibold">Tudo pronto?</h2>
            <span className="shrink-0 text-xs text-muted-foreground">
              {doneCount} de {checklist.length}
            </span>
          </div>
          <Progress value={(doneCount / checklist.length) * 100} />
          <ul className="flex flex-wrap gap-2 pt-1">
            {checklist.map((item) => (
              <li
                key={item.label}
                className={cn(
                  "flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium",
                  item.done
                    ? "border-primary/40 bg-primary/15 text-primary"
                    : "border-border text-muted-foreground",
                )}
              >
                {item.done && <Check className="h-3.5 w-3.5" />}
                {item.label}
              </li>
            ))}
          </ul>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button
          type="submit"
          size="lg"
          disabled={busy}
          className="w-full rounded-full font-semibold"
        >
          {busy ? (
            <>
              <Loader2 className="mr-1 h-4 w-4 animate-spin" />
              Enviando...
            </>
          ) : (
            <>
              <Rocket className="mr-1 h-4 w-4" />
              Publicar app
            </>
          )}
        </Button>
      </section>
    </form>
  );
}
