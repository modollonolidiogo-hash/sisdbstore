import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

import { AppIcon } from "@/components/store/AppIcon";
import { AdminRemoveApp, DeleteOwnApp } from "@/components/store/RemoveApp";
import { StarRating } from "@/components/store/StarRating";
import type { RatedApp } from "@/lib/store";
import { removalMode } from "@/lib/store-rules";

type Props = { app: RatedApp; viewer?: { id: string; isAdmin: boolean } };

export function AppRow({ app, viewer }: Props) {
  const mode = viewer
    ? removalMode({ isOwner: app.created_by === viewer.id, isAdmin: viewer.isAdmin })
    : "none";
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
          <p className="truncate text-xs text-muted-foreground">
            {app.developer || "Desenvolvedor"}
          </p>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
            <StarRating value={app.rating} />
            <span>{app.rating ? app.rating.toFixed(1) : "Novo"}</span>
            {app.rating_count ? (
              <span className="truncate">
                · {app.rating_count} {app.rating_count === 1 ? "avaliação" : "avaliações"}
              </span>
            ) : null}
            <span className="shrink-0">· v{app.version || "1.0"}</span>
          </div>
        </div>
        <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
      </Link>
      {mode === "owner" && <DeleteOwnApp app={app} compact />}
      {mode === "admin" && <AdminRemoveApp app={app} compact />}
    </div>
  );
}
