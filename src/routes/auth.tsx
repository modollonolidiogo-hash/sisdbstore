import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LogIn } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import {
  AuthDivider,
  AuthError,
  AuthNotice,
  AuthPage,
  AuthSubmit,
  GoogleButton,
} from "@/components/store/AuthParts";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar · Sisdb Store" },
      { name: "description", content: "Entre na Sisdb Store para baixar, avaliar e publicar apps." },
      { property: "og:title", content: "Entrar · Sisdb Store" },
      { property: "og:description", content: "Baixe, avalie e publique aplicativos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthRoute,
});

function AuthRoute() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const goHome = () => void navigate({ to: "/", replace: true });

  // Someone already signed in has nothing to do here.
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/", replace: true });
    });
  }, [navigate]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    if (mode === "login") {
      const { error: failed } = await supabase.auth.signInWithPassword({ email, password });
      setBusy(false);
      if (failed) setError("E-mail ou senha incorretos, ou e-mail ainda não confirmado.");
      else goHome();
      return;
    }
    if (password.length < 8) {
      setBusy(false);
      setError("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }
    const { data, error: failed } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: window.location.origin, data: { display_name: name.trim() } },
    });
    setBusy(false);
    if (failed) setError("Não foi possível criar a conta. Confira o e-mail e a senha.");
    else if (data.session) goHome();
    else setSent(true);
  }

  const login = mode === "login";
  return (
    <AuthPage
      icon={<LogIn className="h-6 w-6" />}
      title={login ? "Bem-vindo de volta" : "Criar conta"}
      subtitle={login ? "Entre na sua conta Sisdb Store" : "Crie sua conta na Sisdb Store"}
    >
      {sent ? (
        <AuthNotice>
          Enviamos um link de confirmação para {email}. Abra o e-mail e toque no link para entrar.
        </AuthNotice>
      ) : (
        <>
          <GoogleButton onError={setError} onSignedIn={goHome} />
          <AuthDivider />
          <AuthError>{error}</AuthError>
          <form onSubmit={submit} className="space-y-4">
            {!login && (
              <div className="space-y-2">
                <Label htmlFor="name">Nome</Label>
                <Input
                  id="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Seu nome"
                  className="h-12"
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="email">E-mail</Label>
              <Input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="seu@email.com"
                className="h-12"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                required
                autoComplete={login ? "current-password" : "new-password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                className="h-12"
              />
            </div>
            <AuthSubmit busy={busy} busyLabel={login ? "Entrando..." : "Criando..."}>
              {login ? "Entrar" : "Criar conta"}
            </AuthSubmit>
          </form>
          <p className="mt-6 text-center text-sm text-muted-foreground">
            {login ? "Não tem uma conta? " : "Já tem uma conta? "}
            <button
              type="button"
              onClick={() => {
                setMode(login ? "register" : "login");
                setError("");
              }}
              className="font-medium text-primary hover:underline"
            >
              {login ? "Criar conta" : "Entrar"}
            </button>
          </p>
        </>
      )}
    </AuthPage>
  );
}
