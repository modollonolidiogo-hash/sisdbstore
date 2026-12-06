import { useQueryClient } from "@tanstack/react-query";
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
import { Textarea } from "@/components/ui/textarea";
import { useMe } from "@/hooks/use-me";
import { supabase } from "@/integrations/supabase/client";
import type { StoreApp } from "@/lib/store";
import { isHttpUrl } from "@/lib/store-rules";

export function NewVersionDialog({ app, trigger }: { app: StoreApp; trigger: ReactNode }) {
  const me = useMe();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [version, setVersion] = useState("");
  const [notes, setNotes] = useState("");
  const [link, setLink] = useState(app.download_url);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!version.trim()) {
      setError("Informe o número da versão.");
      return;
    }
    if (!isHttpUrl(link)) {
      setError("O link precisa começar com http:// ou https://");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const created = await supabase.from("app_versions").insert({
        app_id: app.id,
        version: version.trim(),
        notes: notes.trim(),
        download_url: link.trim(),
        created_by: me.id,
      });
      if (created.error) throw new Error("Não foi possível publicar a versão.");
      const updated = await supabase
        .from("store_apps")
        .update({ version: version.trim(), download_url: link.trim() })
        .eq("id", app.id);
      if (updated.error) throw new Error("Não foi possível publicar a versão.");
      setOpen(false);
      setVersion("");
      setNotes("");
      await queryClient.invalidateQueries({ queryKey: ["apps"] });
      toast.success("Nova versão publicada!");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível publicar a versão.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Publicar nova versão</DialogTitle>
          <DialogDescription>
            A versão nova aparece na hora para todo mundo em {app.name}.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="nv-version">Número da versão</Label>
            <Input
              id="nv-version"
              value={version}
              onChange={(event) => setVersion(event.target.value)}
              placeholder="1.1"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="nv-link">Link do MediaFire</Label>
            <Input
              id="nv-link"
              value={link}
              onChange={(event) => setLink(event.target.value)}
              placeholder="https://www.mediafire.com/..."
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="nv-notes">O que mudou</Label>
            <Textarea
              id="nv-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Correções de bugs, novidades..."
              rows={3}
              className="resize-none"
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={busy} className="w-full rounded-full font-semibold">
            {busy ? "Publicando..." : "Publicar versão"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
