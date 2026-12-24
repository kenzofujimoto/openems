import { t } from "@/lib/messages";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { ApiError } from "@/lib/api";
import { useLogin } from "@/lib/queries";

function loginMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 401) return t("Usuário ou senha inválidos.");
    if (error.status === 429) return t("Muitas tentativas. Aguarde alguns minutos.");
  }
  return t("Não foi possível entrar. Tente de novo.");
}

export function LoginPage({ expired, onAttempt }: { expired: boolean; onAttempt: () => void }) {
  const login = useLogin();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onAttempt();
    login.mutate({ username, password });
  }

  return (
    <form onSubmit={submit} className="mx-auto mt-[12dvh] max-w-sm rounded-card border border-line border-t-4 border-t-coral bg-surface p-6 shadow-sm" noValidate>
      <h1 className="text-[28px] leading-tight font-bold tracking-tight text-ink">{t("Entrar")}</h1>
      <p role="status" className="mt-1 text-sm text-ink-muted">
        {expired ? t("Sua sessão expirou. Entre novamente para continuar.") : t("Use sua conta para acessar o painel.")}
      </p>
      <label className="mt-6 block text-sm font-medium text-ink-soft" htmlFor="username">{t("Usuário")}</label>
      <input
        id="username"
        autoComplete="username"
        required
        value={username}
        onChange={(event) => setUsername(event.target.value)}
        className="mt-1.5 h-10 w-full rounded-sm border border-control bg-surface px-3 text-sm"
      />
      <label className="mt-4 block text-sm font-medium text-ink-soft" htmlFor="password">{t("Senha")}</label>
      <input
        id="password"
        type="password"
        autoComplete="current-password"
        required
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        className="mt-1.5 h-10 w-full rounded-sm border border-control bg-surface px-3 text-sm"
      />
      {login.isError ? (
        <p role="alert" className="mt-4 rounded-sm bg-danger-soft px-3 py-2 text-sm text-danger">{loginMessage(login.error)}</p>
      ) : null}
      <Button type="submit" variant="primary" className="mt-6 w-full" disabled={login.isPending} aria-busy={login.isPending}>
        {login.isPending ? t("Entrando…") : t("Entrar")}
      </Button>
    </form>
  );
}
