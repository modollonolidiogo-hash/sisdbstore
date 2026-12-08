import { Link } from "@tanstack/react-router";
import { Star } from "lucide-react";

import { AppIcon } from "@/components/store/AppIcon";
import type { RatedApp } from "@/lib/store";

type Props = { title: string; apps: RatedApp[] };

/** Play Store style ranking: numbered apps, three per column, swiped sideways. */
export function AppChart({ title, apps }: Props) {
  if (apps.length === 0) return null;
  const columns: RatedApp[][] = [];
  for (let start = 0; start < apps.length; start += 3) columns.push(apps.slice(start, start + 3));

  return (
    <section className="space-y-2">
      <h2 className="font-heading text-base font-semibold">{title}</h2>
      <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-1">
        {columns.map((column, columnIndex) => (
          <div
            key={column[0]?.id ?? columnIndex}
            className="w-[82%] shrink-0 snap-start space-y-1 sm:w-80"
          >
            {column.map((app, index) => (
              <Link
                key={app.id}
                to="/app/$appId"
                params={{ appId: app.id }}
                className="grid grid-cols-[1.25rem_auto_minmax(0,1fr)] items-center gap-3 rounded-2xl px-1 py-2 transition-colors hover:bg-secondary/60 active:bg-secondary"
              >
                <span className="text-center font-heading text-sm font-semibold text-muted-foreground">
                  {columnIndex * 3 + index + 1}
                </span>
                <AppIcon app={app} className="h-14 w-14 shrink-0" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{app.name}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {app.developer || "Desenvolvedor"}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                    {app.rating ? (
                      <>
                        {app.rating.toFixed(1)}
                        <Star className="h-3 w-3 fill-primary text-primary" />
                        <span>·</span>
                      </>
                    ) : null}
                    <span className="truncate">
                      {app.downloads} {app.downloads === 1 ? "download" : "downloads"}
                    </span>
                  </p>
                </div>
              </Link>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
