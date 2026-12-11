import { cn } from "@/lib/utils";

type Props = {
  app: { name: string; icon_url: string | null };
  className?: string;
  rounded?: string;
  eager?: boolean;
};

export function AppIcon({ app, className, rounded = "rounded-2xl", eager = false }: Props) {
  return (
    <div
      className={cn(
        "app-icon relative flex items-center justify-center overflow-hidden border border-border bg-secondary",
        rounded,
        className,
      )}
    >
      {app.icon_url ? (
        <img
          src={app.icon_url}
          alt={app.name || "Ícone do app"}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="font-heading text-2xl font-bold text-primary/80">
          {(app.name || "?").trim().charAt(0).toUpperCase()}
        </span>
      )}
    </div>
  );
}
