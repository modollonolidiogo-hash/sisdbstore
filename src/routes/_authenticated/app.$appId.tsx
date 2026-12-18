import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, Bookmark, Download, History, MessageSquare, Plus, Share2, Star } from "lucide-react";

import { AppIcon } from "@/components/store/AppIcon";
import { NewVersionDialog } from "@/components/store/NewVersionDialog";
import { EmptyState, PageError, PageNotFound } from "@/components/store/RouteStates";
import { StarRating } from "@/components/store/StarRating";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/use-me";
import { toggleSavedApp, useSavedApps } from "@/hooks/use-saved-apps";
import { supabase } from "@/integrations/supabase/client";
import { appDetailQuery, averageOf, formatDate, initialOf } from "@/lib/store";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/app/$appId")({
  head: () => ({
    meta: [
      { title: "App · Sisdb Store" },
      { name: "description", content: "Detalhes, fotos, avaliações e versões do app." },
      { property: "og:title", content: "App · Sisdb Store" },
      { property: "og:description", content: "Detalhes, fotos, avaliações e versões do app." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(appDetailQuery(params.appId)),
  component: AppPage,
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
});

function AppPage() {
  const { appId } = Route.useParams();
  const me = useMe();
  const { isSaved } = useSavedApps();
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery(appDetailQuery(appId));
  const { app, versions, reviews, names } = data;
  const myReview = reviews.find((review) => review.created_by === me.id) ?? null;
  const [reviewText, setReviewText] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [savingReview, setSavingReview] = useState(false);
  useEffect(() => {
    setReviewText(myReview?.comment ?? "");
    setReviewRating(myReview?.rating ?? 5);
  }, [myReview?.id, myReview?.comment, myReview?.rating]);
  if (!app) return <EmptyState message="Este app não existe mais." />;

  const prefs = me.preferences;
  const photoSize = { pequenas: "h-48 w-24 sm:w-28", normais: "h-64 w-32 sm:w-40", grandes: "h-96 w-48 sm:w-56" }[
    prefs.screenshotSize
  ];
  const rating = averageOf(reviews);
  const isOwner = app.created_by === me.id;
  const saved = isSaved(app.id);
  async function saveReview() {
    if (savingReview) return;
    setSavingReview(true);
    try {
      const { data: existing, error: lookupError } = await supabase
        .from("reviews")
        .select("id")
        .eq("app_id", app.id)
        .eq("created_by", me.id)
        .maybeSingle();
      if (lookupError) throw lookupError;
      const payload = { comment: reviewText.trim(), rating: reviewRating, user_name: me.displayName };
      const result = existing
        ? await supabase.from("reviews").update(payload).eq("id", existing.id)
        : await supabase.from("reviews").insert({ ...payload, app_id: app.id, created_by: me.id });
      if (result.error) throw result.error;
      await queryClient.invalidateQueries({ queryKey: ["apps"] });
      toast.success(existing ? "Comentário atualizado!" : "Comentário enviado!");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível salvar sua avaliação.");
    } finally {
      setSavingReview(false);
    }
  }
  async function shareApp() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: app.name, text: `Confira ${app.name} na Sisdb Store`, url });
      } else {
        await navigator.clipboard.writeText(url);
        toast.success("Link do aplicativo copiado!");
      }
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") toast.error("Não foi possível compartilhar o link.");
    }
  }
  const ownerId = app.created_by ?? app.legacy_owner_id;
  const developer = (app.created_by && names[app.created_by]) || app.developer || "Desenvolvedor";

  return (
    <div className="space-y-6">
      <Link
        to="/"
        aria-label="Voltar"
        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
      >
        <ArrowLeft className="h-5 w-5" />
      </Link>

      <section className="flex items-center gap-4">
        <AppIcon app={app} eager className="h-24 w-24 shrink-0 rounded-3xl" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-heading text-2xl font-bold">{app.name}</h1>
          {ownerId ? (
            <Link
              to="/perfil/$userId"
              params={{ userId: ownerId }}
              className="block truncate text-sm font-medium text-primary underline-offset-4 hover:underline"
            >
              {developer}
            </Link>
          ) : (
            <p className="truncate text-sm font-medium text-primary">{developer}</p>
          )}
          <p className="mt-1 text-xs text-muted-foreground">Versão {app.version}</p>
        </div>
      </section>

      <section
        className={cn(
          "items-stretch divide-x divide-border rounded-2xl border border-border/70",
          prefs.showStats ? "flex" : "hidden",
        )}
      >
        <div className="flex-1 px-2 py-3 text-center">
          <p className="flex items-center justify-center gap-1 text-sm font-semibold">
            {rating.count ? rating.avg.toFixed(1) : "—"}
            <Star className="h-3.5 w-3.5 star-fill" />
          </p>
          <p className="text-[11px] text-muted-foreground">
            {rating.count} {rating.count === 1 ? "avaliação" : "avaliações"}
          </p>
        </div>
        <div className="flex-1 px-2 py-3 text-center">
          <p className="flex items-center justify-center gap-1 text-sm font-semibold">
            <Download className="h-3.5 w-3.5 text-primary" />
            {app.downloads}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {app.downloads === 1 ? "download" : "downloads"}
          </p>
        </div>
        <div className="min-w-0 flex-1 px-2 py-3 text-center">
          <p className="truncate text-sm font-semibold">{app.version || "1.0"}</p>
          <p className="text-[11px] text-muted-foreground">versão</p>
        </div>
      </section>

      <section className="space-y-2">
        <a
          href={app.download_url}
          target="_blank"
          rel="noreferrer"
          onClick={() => {
            void (async () => {
              const { error } = await supabase.rpc("increment_downloads", { _app_id: app.id });
              if (error) {
                toast.error("Não foi possível atualizar a quantidade de downloads.");
                return;
              }
              await queryClient.invalidateQueries({ queryKey: ["apps"] });
            })();
          }}
          className="download-button flex h-12 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-semibold text-primary-foreground transition-[background-color,transform] duration-150 hover:bg-primary/90 active:scale-[0.97]"
        >
          <Download className="h-4 w-4" />
          Baixar
        </a>
        <p className="text-center text-[11px] text-muted-foreground">Download pelo MediaFire</p>
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="outline" className="rounded-full" onClick={() => toggleSavedApp(app.id)} aria-pressed={saved}>
            <Bookmark className={`mr-2 h-4 w-4 ${saved ? "fill-primary text-primary" : ""}`} />
            {saved ? "Salvo" : "Salvar"}
          </Button>
          <Button type="button" variant="outline" className="rounded-full" onClick={() => void shareApp()}>
            <Share2 className="mr-2 h-4 w-4" />Compartilhar
          </Button>
        </div>
        {isOwner && (
          <div className="flex justify-center pt-1">
            <NewVersionDialog
              app={app}
              trigger={
                <Button variant="outline" size="sm" className="rounded-full">
                  <Plus className="mr-1 h-4 w-4" />
                  Nova versão
                </Button>
              }
            />
          </div>
        )}
      </section>

      {prefs.showScreenshots && app.screenshots.length > 0 && (
        <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1">
          {app.screenshots.map((url, index) => (
            <div
              key={`${url}-${index}`}
              className={cn(
                "shrink-0 snap-start overflow-hidden rounded-xl border border-border bg-card",
                photoSize,
              )}
            >
              <img
                src={url}
                alt={`Foto ${index + 1} do app`}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>
          ))}
        </div>
      )}

      <section className="space-y-2">
        <h2 className="font-heading text-base font-semibold">Sobre este app</h2>
        <p className="text-sm leading-relaxed whitespace-pre-line text-muted-foreground">
          {app.description || "Sem descrição."}
        </p>
      </section>

      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-heading text-base font-semibold">Notas e avaliações</h2>
          <span className="text-xs text-muted-foreground">
            {rating.count ? `${rating.avg.toFixed(1)} de 5` : "Sem nota"}
          </span>
        </div>
        {prefs.showRatingSummary && rating.count > 0 && (
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-5">
            <div className="text-center">
              <p className="font-heading text-5xl leading-none font-bold">
                {rating.avg.toFixed(1)}
              </p>
              <StarRating value={rating.avg} className="mt-2 justify-center" />
              <p className="mt-1 text-[11px] text-muted-foreground">
                {rating.count} {rating.count === 1 ? "avaliação" : "avaliações"}
              </p>
            </div>
            <div className="space-y-1.5">
              {[5, 4, 3, 2, 1].map((stars) => {
                const share =
                  reviews.filter((review) => Math.round(review.rating) === stars).length /
                  reviews.length;
                return (
                  <div key={stars} className="flex items-center gap-2">
                    <span className="w-2 text-[11px] text-muted-foreground">{stars}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-secondary">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${share * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
        <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">{myReview ? "Editar seu comentário" : "Deixe sua avaliação"}</h3>
            {myReview && <span className="text-xs text-muted-foreground">Você já avaliou este app</span>}
          </div>
          <label className="block text-xs font-medium text-muted-foreground" htmlFor="review-rating">Sua nota (meias estrelas também)</label>
          <div className="flex flex-wrap items-center gap-1">
            {Array.from({ length: 10 }, (_, index) => (index + 1) / 2).map((value) => (
              <button
                key={value}
                type="button"
                aria-label={`${value} estrelas`}
                aria-pressed={reviewRating === value}
                onClick={() => setReviewRating(value)}
                className={cn("rounded-lg p-1 transition-transform active:scale-90", reviewRating === value ? "bg-primary/15 ring-1 ring-primary" : "hover:bg-secondary")}
              >
                <span className="text-xs font-medium">{value}</span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <StarRating value={reviewRating} size="lg" />
            <span className="text-sm font-semibold">{reviewRating.toFixed(1).replace(".", ",")} / 5</span>
          </div>
          <textarea
            value={reviewText}
            onChange={(event) => setReviewText(event.target.value)}
            maxLength={1000}
            rows={3}
            placeholder="Conte o que achou deste aplicativo..."
            className="w-full resize-y rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-primary"
          />
          <Button type="button" className="w-full rounded-full" onClick={() => void saveReview()} disabled={savingReview}>
            {savingReview ? "Salvando..." : myReview ? "Editar comentário" : "Enviar comentário"}
          </Button>
        </div>
        {!prefs.showComments ? null : reviews.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border py-10 text-center">
            <MessageSquare className="h-6 w-6 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Nenhum comentário ainda.</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {reviews.map((review) => {
              const name =
                (review.created_by && names[review.created_by]) || review.user_name || "Usuário";
              return (
                <li key={review.id} className="rounded-2xl border border-border bg-card p-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center avatar rounded-full border border-primary/30 bg-primary/10 font-heading text-sm font-semibold text-primary">
                      {initialOf(name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatDate(review.created_at)}
                      </p>
                    </div>
                    <StarRating value={review.rating} className="shrink-0" />
                  </div>
                  {review.comment && (
                    <p className="mt-3 text-sm whitespace-pre-line text-muted-foreground">
                      {review.comment}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className={cn("space-y-3", !prefs.showVersionHistory && "hidden")}>
        <h2 className="flex items-center gap-2 font-heading text-lg font-semibold">
          <History className="h-4 w-4 text-primary" />
          Versões
        </h2>
        {versions.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma versão registrada.</p>
        ) : (
          <ol className="relative space-y-3 border-l border-border pl-4">
            {versions.map((version) => (
              <li key={version.id} className="relative">
                <span className="absolute top-2 -left-[21px] h-2.5 w-2.5 rounded-full bg-primary shadow-neon" />
                <div className="rounded-xl border border-border bg-card px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="min-w-0 truncate font-heading text-sm font-semibold">
                      v{version.version}
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatDate(version.created_at)}
                    </span>
                  </div>
                  {version.notes && (
                    <p className="mt-1 text-sm whitespace-pre-line text-muted-foreground">
                      {version.notes}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
