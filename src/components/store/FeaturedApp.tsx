import { Link } from "@tanstack/react-router";
import { Star } from "lucide-react";

import { AppIcon } from "@/components/store/AppIcon";
import { useMe } from "@/hooks/use-me";
import type { RatedApp } from "@/lib/store";

/** Play Store style highlight card: a wide photo of the app with its name over it. */
export function FeaturedApp({ app }: { app: RatedApp }) {
  const cover = app.screenshots[0];
  const { showDeveloper, showRatings, showDownloads } = useMe().preferences;
  return (
    <Link
      to="/app/$appId"
      params={{ appId: app.id }}
      className="group relative block aspect-[16/9] overflow-hidden rounded-3xl border border-border bg-card transition-transform duration-200 active:scale-[0.98]"
    >
      {cover ? (
        <img
          src={cover}
          alt=""
          loading="eager"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-top"
        />
      ) : (
        <div className="absolute inset-0 bg-linear-to-br from-primary/30 via-card to-background" />
      )}
      <div className="absolute inset-0 bg-linear-to-t from-background via-background/60 to-transparent" />
      <span className="absolute top-3 left-3 rounded-full bg-primary px-3 py-1 text-[11px] font-semibold text-primary-foreground">
        Em destaque
      </span>
      <div className="absolute inset-x-0 bottom-0 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-4">
        <AppIcon app={app} eager className="h-14 w-14 shrink-0" />
        <div className="min-w-0">
          <p className="truncate font-heading text-base font-bold">{app.name}</p>
          {showDeveloper && (
            <p className="truncate text-xs text-muted-foreground">
              {app.developer || "Desenvolvedor"}
            </p>
          )}
          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
            {showRatings && app.rating ? (
              <>
                {app.rating.toFixed(1)}
                <Star className="h-3 w-3 star-fill" />
                {showDownloads && <span>·</span>}
              </>
            ) : null}
            {showDownloads && `${app.downloads} ${app.downloads === 1 ? "download" : "downloads"}`}
          </p>
        </div>
        <span className="shrink-0 rounded-full border border-primary/40 bg-primary/15 px-4 py-1.5 text-xs font-semibold text-primary">
          Ver
        </span>
      </div>
    </Link>
  );
}
