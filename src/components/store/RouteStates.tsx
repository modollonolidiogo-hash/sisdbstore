import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { PackageOpen } from "lucide-react";

import { Button } from "@/components/ui/button";

export function PageError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  console.error(error);
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border py-20 text-center">
      <p className="text-sm text-muted-foreground">Não foi possível carregar esta página.</p>
      <Button
        variant="outline"
        className="rounded-full"
        onClick={async () => {
          try {
            await router.invalidate();
          } finally {
            reset();
          }
        }}
      >
        Tentar de novo
      </Button>
    </div>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-3xl border border-dashed border-border py-20 text-center">
      <PackageOpen className="h-8 w-8 text-muted-foreground" />
      <p className="text-sm text-muted-foreground">{message}</p>
      <Button asChild variant="outline" className="rounded-full">
        <Link to="/">Voltar para a loja</Link>
      </Button>
    </div>
  );
}

export function PageNotFound() {
  return <EmptyState message="Esta página não existe." />;
}
