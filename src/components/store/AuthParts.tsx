import { Loader2 } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

import logo from "@/assets/sisdb-logo.png.asset.json";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable";

export function AuthPage({
  icon,
  title,
  subtitle,
  children,
}: {
  icon?: ReactNode;
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          {icon ? (
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
              {icon}
            </div>
          ) : (
            <img
              src={logo.url}
              alt="Sisdb Store"
              width={56}
              height={56}
              className="mb-4 h-14 w-14 rounded-2xl"
            />
          )}
          <h1 className="font-heading text-2xl font-bold sm:text-3xl">{title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">{children}</div>
      </div>
    </main>
  );
}

export function AuthError({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <div role="alert" className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
      {children}
    </div>
  );
}

export function AuthNotice({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="rounded-lg bg-primary/10 p-3 text-sm text-foreground">
      {children}
    </div>
  );
}

export function AuthSubmit({
  busy,
  busyLabel,
  children,
  ...props
}: { busy: boolean; busyLabel: string } & ComponentProps<typeof Button>) {
  return (
    <Button type="submit" className="h-12 w-full font-medium" disabled={busy} {...props}>
      {busy ? (
        <>
          <Loader2 className="mr-1 h-4 w-4 animate-spin" aria-hidden="true" />
          {busyLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}

export function GoogleButton({
  onError,
  onSignedIn,
}: {
  onError: (message: string) => void;
  onSignedIn: () => void;
}) {
  async function signIn() {
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      onError("Não foi possível entrar com o Google");
      return;
    }
    if (result.redirected) return;
    onSignedIn();
  }
  return (
    <button
      type="button"
      onClick={() => void signIn()}
      className="mb-6 flex h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-google-border bg-google-bg px-3 text-sm font-medium text-google-foreground transition-opacity hover:opacity-90"
    >
      <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
        <path
          fill="#4285F4"
          d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
        />
        <path
          fill="#34A853"
          d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
        />
        <path
          fill="#FBBC05"
          d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
        />
        <path
          fill="#EA4335"
          d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
        />
      </svg>
      Continuar com Google
    </button>
  );
}

export function AuthDivider() {
  return (
    <div className="relative mb-6">
      <div className="absolute inset-0 flex items-center">
        <div className="w-full border-t border-border" />
      </div>
      <div className="relative flex justify-center text-xs uppercase">
        <span className="bg-card px-3 text-muted-foreground">ou</span>
      </div>
    </div>
  );
}
