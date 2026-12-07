import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ImagePlus, Loader2, Play, Timer, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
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
import { TUTORIAL_SECONDS, validatePublish, type PublishForm } from "@/lib/store-rules";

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

const dropzone =
  "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card px-4 py-8 text-center transition-colors hover:border-primary/50";

function PublishPage() {
  const me = useMe();
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header className="space-y-2">
        <h1 className="font-heading text-2xl font-bold sm:text-3xl">
          Publicar <span className="neon-text">app</span>
        </h1>
        <p className="text-sm text-muted-foreground">
          Coloque o link do MediaFire, as fotos, a descrição e o número da versão. Seu app aparece
          na loja para todo mundo.
        </p>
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
    <div className="space-y-4 rounded-2xl border border-border bg-card p-4">
      <div className="space-y-1">
        <h2 className="font-heading text-base font-semibold">
          Antes de publicar: assista ao <span className="neon-text">tutorial</span>
        </h2>
        <p className="text-sm text-muted-foreground">
          Clique para começar a contagem. O vídeo continua rodando normalmente.
        </p>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {left === 0 ? (
        <p className="flex items-center gap-2 text-sm text-primary">
          <Loader2 className="h-4 w-4 animate-spin" />
          Tutorial concluído, liberando o formulário...
        </p>
      ) : (
        <Button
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
      <video
        ref={video}
        src={tutorial.url}
        controls
        playsInline
        preload="metadata"
        className="aspect-[9/20] max-h-[70vh] w-full rounded-xl border border-border bg-background object-contain"
      />
      <div className="space-y-2 rounded-xl border border-primary/30 bg-primary/10 p-3">
        <p className="flex items-start gap-2 text-sm">
          <Timer className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
          {started
            ? `Contagem em andamento: faltam ${left}s.`
            : `A contagem de ${TUTORIAL_SECONDS} segundos só começa quando você clicar no botão acima.`}
        </p>
        <Progress value={((TUTORIAL_SECONDS - left) / TUTORIAL_SECONDS) * 100} />
      </div>
      <div className="flex items-start gap-2 rounded-xl border border-border bg-secondary/60 p-3">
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
    <form onSubmit={submit} className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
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
        <Label htmlFor="link">Link do MediaFire</Label>
        <Input
          id="link"
          value={form.download_url}
          onChange={(event) => set("download_url", event.target.value)}
          placeholder="https://www.mediafire.com/file/..."
        />
        <p className="flex items-start gap-2 text-xs text-muted-foreground">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
          Crie o link no MediaFire: é por ele que as pessoas baixam o app.
        </p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Descrição</Label>
        <Textarea
          id="description"
          value={form.description}
          onChange={(event) => set("description", event.target.value)}
          placeholder="Explique o que o app faz, para quem serve, o que tem de novo..."
          rows={5}
          className="resize-none"
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="icon">Ícone do app</Label>
          <label htmlFor="icon" className={dropzone}>
            <ImagePlus className="h-6 w-6 text-primary" />
            <span className="max-w-full truncate text-sm text-muted-foreground">
              {icon ? icon.name : "Toque para escolher uma foto"}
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
          <Label htmlFor="shots">Fotos do app (opcional)</Label>
          <label htmlFor="shots" className={dropzone}>
            <ImagePlus className="h-6 w-6 text-primary" />
            <span className="text-sm text-muted-foreground">
              {shots.length
                ? `${shots.length} foto(s) selecionada(s)`
                : "Toque para escolher várias fotos"}
            </span>
          </label>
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
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <Button
        type="submit"
        size="lg"
        disabled={busy}
        className="w-full rounded-full font-semibold sm:w-auto"
      >
        {busy ? (
          <>
            <Loader2 className="mr-1 h-4 w-4 animate-spin" />
            Enviando...
          </>
        ) : (
          "Publicar app"
        )}
      </Button>
    </form>
  );
}
