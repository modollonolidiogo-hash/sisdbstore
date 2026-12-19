import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { StarRating } from "@/components/store/StarRating";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/use-me";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/app/$appId/review")({
  component: ReviewPage,
});

function ReviewPage() {
  const { appId } = Route.useParams();
  const me = useMe();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [comment, setComment] = useState("");
  const [rating, setRating] = useState(5);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Load the current user's existing review before allowing an edit.
  const [existingId, setExistingId] = useState<string | null>(null);
  useEffect(() => {
    void supabase.from("reviews").select("id, comment, rating")
      .eq("app_id", appId).eq("created_by", me.id).maybeSingle()
      .then(({ data, error }) => {
        if (error) {
          toast.error("Não foi possível carregar sua avaliação. Você ainda pode escrever um comentário novo.");
        } else if (data) {
          setExistingId(data.id);
          setComment(data.comment ?? "");
          setRating(data.rating);
        }
      })
      .catch(() => {
        toast.error("Não foi possível consultar sua avaliação. Você ainda pode escrever um comentário novo.");
      })
      .finally(() => setLoaded(true));
  }, [appId, me.id]);

  async function publish() {
    if (!loaded || saving) return;
    setSaving(true);
    try {
      const payload = { comment: comment.trim(), rating, user_name: me.displayName };
      const result = existingId
        ? await supabase.from("reviews").update(payload).eq("id", existingId)
        : await supabase.from("reviews").insert({ ...payload, app_id: appId, created_by: me.id });
      if (result.error) throw result.error;
      toast.success(existingId ? "Comentário atualizado!" : "Comentário publicado!");
      await queryClient.invalidateQueries({ queryKey: ["apps"] });
      await navigate({ to: "/app/$appId", params: { appId } });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível publicar o comentário.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-2xl space-y-6">
      <button type="button" onClick={() => void navigate({ to: `/app/${encodeURIComponent(appId)}` as never })} className="inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-secondary" aria-label="Voltar">
        <ArrowLeft className="h-5 w-5" />
      </button>
      <header className="space-y-1">
        <h1 className="font-heading text-2xl font-bold">{existingId ? "Editar comentário" : "Escrever comentário"}</h1>
        <p className="text-sm text-muted-foreground">Avalie o aplicativo e conte sua experiência.</p>
      </header>
      {!loaded ? <p className="text-sm text-muted-foreground">Carregando sua avaliação...</p> : (
        <section className="space-y-5 rounded-2xl border border-border bg-card p-5">
          <div className="space-y-3">
            <h2 className="text-sm font-semibold">Sua avaliação</h2>
            <div className="flex flex-wrap gap-2">
              {Array.from({ length: 5 }, (_, i) => i + 1).map((value) => (
                <button key={value} type="button" onClick={() => setRating(value)} aria-pressed={rating === value}
                  className={`rounded-lg px-2 py-1 text-sm ${rating === value ? "bg-primary/15 text-primary ring-1 ring-primary" : "bg-secondary"}`}>
                  {value.toLocaleString("pt-BR")}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <StarRating value={rating} size="lg" />
              <span className="text-sm font-semibold">{rating.toLocaleString("pt-BR")} / 5</span>
            </div>
          </div>
          <div className="space-y-2">
            <label htmlFor="app-review" className="text-sm font-semibold">Comentário</label>
            <textarea id="app-review" value={comment} onChange={(event) => setComment(event.target.value)}
              maxLength={1000} rows={6} placeholder="Escreva o que achou deste aplicativo..."
              className="w-full resize-y rounded-xl border border-border bg-background px-3 py-3 text-sm outline-none focus:ring-2 focus:ring-primary" />
          </div>
          <Button className="w-full rounded-full" onClick={() => void publish()} disabled={saving}>
            {saving ? "Publicando..." : "Publicar"}
          </Button>
        </section>
      )}
    </main>
  );
}
