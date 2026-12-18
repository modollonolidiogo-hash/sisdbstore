import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

type Props = { value?: number; size?: "sm" | "lg"; className?: string };

export function StarRating({ value = 0, size = "sm", className }: Props) {
  const rating = Math.max(0, Math.min(5, Number(value) || 0));
  const starSize = size === "lg" ? "h-5 w-5" : "h-3.5 w-3.5";
  return (
    <div
      role="img"
      className={cn("flex items-center gap-0.5", className)}
      aria-label={`${rating.toLocaleString("pt-BR")} de 5 estrelas`}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const fill = Math.max(0, Math.min(1, rating - star + 1));
        return (
          <span key={star} className={cn("relative inline-flex", starSize)}>
            <Star aria-hidden="true" className={cn("absolute inset-0 h-full w-full text-muted-foreground/40")} />
            <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star aria-hidden="true" className={cn(starSize, "max-w-none star-fill")} />
            </span>
          </span>
        );
      })}
    </div>
  );
}
