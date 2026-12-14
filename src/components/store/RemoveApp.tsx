import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { removeAppFn } from "@/lib/moderation.functions";
import { validateReason } from "@/lib/store-rules";

type Props = { app: { id: string; name: string }; compact?: boolean };

function errorText(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

function useRemoveApp() {
  const queryClient = useQueryClient();
  const removeApp = useServerFn(removeAppFn);
  return async (appId: string, reason?: string) => {
    const result = await removeApp({ data: reason ? { appId, reason } : { appId } });
    await queryClient.invalidateQueries({ queryKey: ["apps"] });
    await queryClient.invalidateQueries({ queryKey: ["notices"] });
    return result;
  };
}

/** The owner deleting their own app: a confirmation is enough. */
export function DeleteOwnApp({ app, compact = false }: Props) {
  const remove = useRemoveApp();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function confirm() {
    setBusy(true);
    try {
      await remove(app.id);
      setOpen(false);
      toast.success("App excluído.");
    } catch (error) {
      toast.error(errorText(error, "Não foi possível excluir o app."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogTrigger asChild>
        {compact ? (
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Excluir ${app.name}`}
            className="shrink-0 rounded-full !bg-transparent text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            className="rounded-full !bg-transparent text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="mr-1 h-4 w-4 text-destructive" />
            Excluir
          </Button>
        )}
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir {app.name}?</AlertDialogTitle>
          <AlertDialogDescription>
            O app, as fotos, as versões e as avaliações serão apagados. Não dá para desfazer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            disabled={busy}
            onClick={(event) => {
              event.preventDefault();
              void confirm();
            }}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {busy ? "Excluindo..." : "Excluir app"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

/** An administrator removing someone else's app: a reason is required. */
export function AdminRemoveApp({ app, compact = false }: Props) {
  const remove = useRemoveApp();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    const problem = validateReason(reason);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await remove(app.id, reason.trim());
      setOpen(false);
      setReason("");
      toast.success(
        result.notified ? "App removido. O autor verá o motivo nos avisos dele." : "App removido.",
      );
    } catch (caught) {
      setError(errorText(caught, "Não foi possível remover o app."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setReason("");
          setError("");
        }
      }}
    >
      <DialogTrigger asChild>
        {compact ? (
          <Button
            variant="ghost"
            size="icon"
            aria-label={`Remover ${app.name}`}
            className="shrink-0 rounded-full !bg-transparent text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            className="shrink-0 rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="mr-1 h-4 w-4 text-destructive" />
            Remover
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Remover {app.name}</DialogTitle>
          <DialogDescription>
            O app, as fotos, as versões e as avaliações serão apagados. O autor vê o motivo nos
            avisos dele.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor={`ra-reason-${app.id}`}>Motivo da remoção</Label>
            <Textarea
              id={`ra-reason-${app.id}`}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Explique por que este app está sendo removido..."
              rows={4}
              className="resize-none"
            />
            {error && <p className="text-sm text-destructive">{error}</p>}
          </div>
          <Button
            type="submit"
            variant="destructive"
            disabled={busy}
            className="w-full rounded-full font-semibold"
          >
            {busy ? "Removendo..." : "Remover app"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
