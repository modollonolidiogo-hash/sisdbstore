import { Link } from "@tanstack/react-router";
import { Bookmark, ChevronRight } from "lucide-react";

import { AppIcon } from "@/components/store/AppIcon";
import { AdminRemoveApp, DeleteOwnApp } from "@/components/store/RemoveApp";
import { StarRating } from "@/components/store/StarRating";
import { useMe } from "@/hooks/use-me";
import { toggleSavedApp, useSavedApps } from "@/hooks/use-saved-apps";
import type { RatedApp } from "@/lib/store";
import { removalMode } from "@/lib/store-rules";

type Props = { app: RatedApp; viewer?: { id: string; isAdmin: boolean } };

export function AppRow({ app, viewer }: Props) {
  const mode = viewer
    ? removalMode({ isOwner: app.created_by === viewer.id, isAdmin: viewer.isAdmin })
    : "none";
  const { showRatings, showDownloads, showDeveloper, showVersion } = useMe().preferences;
  const { isSaved } = useSavedApps();
  const saved = isSaved(app.id);
  const details: string[] = [];
  if (showRatings && app.rating_count) {
    details.push(`${app.rating_count} ${app.rating_count === 1 ? "avaliação" : "avaliações"}`);
  }
  if (showDownloads) details.push(`${app.downloads} ${app.downloads === 1 ? "download" : "downloads"}`);
  if (showVersion) details.push(`v${app.version || "1.0"}`);
  return (
    <div className="flex items-center gap-1 rounded-2xl transition-colors hover:bg-secondary/60">
      <Link
        to="/app/$appId"
        params={{ appId: app.id }}
        className="flex min-w-0 flex-1 items-center gap-3.5 px-2 py-3"
      >
        <AppIcon app={app} className="h-14 w-14 shrink-0 rounded-2xl" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">{app.name}</p>
          {showDeveloper && (
            <p className="truncate text-xs text-muted-foreground">
              {app.developer || "Desenvolvedor"}
            </p>
          )}
          {(showRatings || details.length > 0) && (
            <div className="mt-1 flex min-w-0 items-center gap-1.5 text-[11px] text-muted-foreground">
              {showRatings && (
                <>
                  <StarRating value={app.rating} className="shrink-0" />
                  <span className="shrink-0">{app.rating ? app.rating.toFixed(1) : "Novo"}</span>
                </>
              )}
              {details.length > 0 && (
                <span className="truncate">
                  {showRatings ? "· " : ""}
                  {details.join(" · ")}
                </span>
              )}
            </div>
          )}
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
      </Link>
      <button type="button" onClick={() => toggleSavedApp(app.id)} aria-label={saved ? `Remover ${app.name} dos salvos` : `Salvar ${app.name}`} aria-pressed={saved} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary" title={saved ? "Remover dos salvos" : "Salvar para depois"}>
        <Bookmark className={`h-5 w-5 ${saved ? "fill-primary text-primary" : ""}`} />
      </button>
      {mode === "owner" && <DeleteOwnApp app={app} compact />}
      {mode === "admin" && <AdminRemoveApp app={app} compact />}
    </div>
  );
}
