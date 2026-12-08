"use client";

import Link from "next/link";
import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function HomeLogin() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/artist/login", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: identifier, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível iniciar sessão.");
      router.push("/comunidade");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Falha ao iniciar sessão.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="hero-login-panel" aria-label="Entrar ou criar conta">
      <div className="hero-login-eyebrow">A TUA COMUNIDADE COMEÇA AQUI</div>
      <h2>Bem-vindo de volta.</h2>
      <p className="hero-login-intro">
        Entra para acompanhar artistas, conversar e partilhar o que crias.
      </p>

      <form className="hero-login-form" onSubmit={login}>
        <label>
          Número de telefone ou e-mail
          <input
            type="text"
            inputMode="text"
            autoComplete="username"
            value={identifier}
            onChange={(event) => setIdentifier(event.target.value)}
            placeholder="+244 9XX XXX XXX"
            required
          />
        </label>
        <label>
          Palavra-passe
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder="A tua palavra-passe"
            minLength={8}
            maxLength={128}
            required
          />
        </label>
        {error && <p className="hero-login-error" role="alert">{error}</p>}
        <button className="hero-login-submit" type="submit" disabled={busy}>
          {busy ? "A verificar…" : "Entrar na conta"}
        </button>
        <Link className="hero-login-forgot" href="/recuperar-acesso">Esqueci a palavra-passe</Link>
      </form>

      <div className="hero-login-divider"><span>PRIMEIRA VEZ?</span></div>

      <Link className="hero-login-create" href="/artista/cadastro">
        <span><strong>Criar conta gratuita</strong><small>O teu perfil fica pronto em poucos passos.</small></span>
        <span className="hero-login-create-arrow" aria-hidden="true">↗</span>
      </Link>

      <Link className="hero-login-visitor" href="/comunidade">
        Explorar como visitante <span aria-hidden="true">→</span>
      </Link>
      <p className="first-visit-legal">
        Ao continuar, aceitas os <Link href="/termos">Termos de utilização</Link> e a{" "}
        <Link href="/privacidade">Política de privacidade</Link>.
      </p>
    </section>
  );
}
