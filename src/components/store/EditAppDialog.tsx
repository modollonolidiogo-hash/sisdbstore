import { useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Loader2, X } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMe } from "@/hooks/use-me";
import { supabase } from "@/integrations/supabase/client";
import { uploadImage, type StoreApp } from "@/lib/store";
import { isHttpUrl } from "@/lib/store-rules";

const dropzone =
  "flex cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-card px-4 py-4 text-center text-sm text-muted-foreground transition-colors hover:border-primary/50";

export function EditAppDialog({ app, trigger }: { app: StoreApp; trigger: ReactNode }) {
  const me = useMe();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState(app.download_url);
  const [kept, setKept] = useState(app.screenshots);
  const [icon, setIcon] = useState<File | null>(null);
  const [added, setAdded] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (next) {
      setLink(app.download_url);
      setKept(app.screenshots);
      setIcon(null);
      setAdded([]);
      setError("");
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!link.trim()) {
      setError("Informe o link do MediaFire.");
      return;
    }
    if (!isHttpUrl(link)) {
      setError("O link precisa começar com http:// ou https://");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const screenshots = [...kept];
      for (const file of added) screenshots.push(await uploadImage(file, me.id));
      const iconUrl = icon ? await uploadImage(icon, me.id) : null;
      const { error: failed } = await supabase
        .from("store_apps")
        .update({
          download_url: link.trim(),
          screenshots,
          ...(iconUrl ? { icon_url: iconUrl } : {}),
        })
        .eq("id", app.id);
      if (failed) throw new Error("Não foi possível atualizar o app.");
      setOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["apps"] });
      toast.success("App atualizado!");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível atualizar o app.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Editar {app.name}</DialogTitle>
          <DialogDescription>
            Troque a logo, as fotos e o link do MediaFire quando quiser.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="ea-link">Link do MediaFire</Label>
            <Input
              id="ea-link"
              value={link}
              onChange={(event) => setLink(event.target.value)}
              placeholder="https://www.mediafire.com/file/..."
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ea-icon">Nova logo (opcional)</Label>
            <label htmlFor="ea-icon" className={dropzone}>
              <ImagePlus className="h-5 w-5 shrink-0 text-primary" />
              <span className="min-w-0 truncate">
                {icon ? icon.name : "Toque para escolher a nova logo"}
              </span>
            </label>
            <input
              id="ea-icon"
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(event) => setIcon(event.target.files?.[0] ?? null)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="ea-shots">Fotos do app</Label>
            {kept.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {kept.map((url) => (
                  <div
                    key={url}
                    className="relative h-20 w-14 overflow-hidden rounded-lg border border-border"
                  >
                    <img src={url} alt="Foto do app" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      aria-label="Remover foto"
                      onClick={() => setKept((current) => current.filter((item) => item !== url))}
                      className="absolute top-0.5 right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-background/90 text-foreground"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            <label htmlFor="ea-shots" className={dropzone}>
              <ImagePlus className="h-5 w-5 shrink-0 text-primary" />
              {added.length ? `${added.length} foto(s) para adicionar` : "Adicionar novas fotos"}
            </label>
            <input
              id="ea-shots"
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(event) => {
                const files = Array.from(event.target.files ?? []);
                if (files.length) setAdded((current) => [...current, ...files]);
                event.target.value = "";
              }}
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={busy} className="w-full rounded-full font-semibold">
            {busy ? (
              <>
                <Loader2 className="mr-1 h-4 w-4 animate-spin" />
                Salvando...
              </>
            ) : (
              "Salvar alterações"
            )}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
