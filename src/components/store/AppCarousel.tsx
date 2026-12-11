import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Star } from "lucide-react";
import { useRef } from "react";

import { AppIcon } from "@/components/store/AppIcon";
import { Button } from "@/components/ui/button";
import { useMe } from "@/hooks/use-me";
import type { RatedApp } from "@/lib/store";

type Props = { title: string; apps: RatedApp[]; showDownloads?: boolean; eager?: boolean };

export function AppCarousel({ title, apps, showDownloads = false, eager = false }: Props) {
  const track = useRef<HTMLDivElement>(null);
  const prefs = useMe().preferences;
  if (apps.length === 0) return null;
  const scroll = (direction: number) =>
    track.current?.scrollBy({ left: direction * 340, behavior: "smooth" });

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-heading text-base font-semibold">{title}</h2>
        <div className="flex shrink-0 gap-1">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Ver anteriores"
            onClick={() => scroll(-1)}
            className="h-7 w-7 rounded-full"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Ver próximos"
            onClick={() => scroll(1)}
            className="h-7 w-7 rounded-full"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
      <div ref={track} className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2">
        {apps.map((app) => (
          <Link
            key={app.id}
            to="/app/$appId"
            params={{ appId: app.id }}
            className="w-24 shrink-0 snap-start space-y-1.5 text-center transition-transform duration-150 active:scale-95"
          >
            <AppIcon app={app} eager={eager} className="mx-auto h-20 w-20" />
            <p className="truncate text-xs font-medium">{app.name}</p>
            <p className="flex items-center justify-center gap-0.5 truncate text-[10px] text-muted-foreground">
              {showDownloads && prefs.showDownloads ? (
                `${app.downloads} ${app.downloads === 1 ? "download" : "downloads"}`
              ) : !prefs.showRatings ? null : app.rating ? (
                <>
                  {app.rating.toFixed(1)}
                  <Star className="h-2.5 w-2.5 star-fill" />
                </>
              ) : (
                "Novo"
              )}
            </p>
          </Link>
        ))}
      </div>
    </section>
  );
}
