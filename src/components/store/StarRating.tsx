import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

type Props = { value?: number; size?: "sm" | "lg"; className?: string };

export function StarRating({ value = 0, size = "sm", className }: Props) {
  const rounded = Math.round(Number(value) || 0);
  const starSize = size === "lg" ? "h-5 w-5" : "h-3.5 w-3.5";
  return (
    <div
      role="img"
      className={cn("flex items-center gap-0.5", className)}
      aria-label={`${rounded} de 5 estrelas`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          aria-hidden="true"
          className={cn(
            starSize,
            star <= rounded ? "fill-primary text-primary" : "text-muted-foreground/40",
          )}
        />
      ))}
    </div>
  );
}
