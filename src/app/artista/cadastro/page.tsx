"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

type RegistrationResult = { phone: string; message: string };

const ACCOUNT_TYPES = [
  { value: "musico", label: "Músico", description: "Cantor, rapper, instrumentista ou intérprete" },
  { value: "beatmaker", label: "Beatmaker", description: "Criador de beats e instrumentais" },
  { value: "criador-digital", label: "Criador de conteúdos digitais", description: "Vídeo, fotografia, design e outros formatos digitais" },
  { value: "produtora", label: "Produtora musical", description: "Estúdio, editora ou equipa de produção" },
] as const;

export default function ArtistRegistrationPage() {
  const router = useRouter();
  const [accountType, setAccountType] = useState("musico");
  const [busy, setBusy] = useState(false);
  const [activationBusy, setActivationBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<RegistrationResult | null>(null);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("tipo");
    if (requested && ACCOUNT_TYPES.some((item) => item.value === requested)) setAccountType(requested);
  }, []);

  const selectedAccountType = ACCOUNT_TYPES.find((item) => item.value === accountType) ?? ACCOUNT_TYPES[0];

  async function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    setBusy(true);
    setMessage("");
    setResult(null);
    try {
      const response = await fetch("/api/artist/apply", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível guardar o cadastro.");
      setResult(data as RegistrationResult);
      setMessage(data.message ?? "Conta criada. A abrir o Código Lírico…");
      form.reset();
      router.replace("/");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ocorreu um erro ao guardar o cadastro.");
    } finally {
      setBusy(false);
    }
  }

  async function activate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    setActivationBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/artist/activate", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível actualizar a conta.");
      setMessage("Acesso actualizado com sucesso. A abrir o teu estúdio…");
      router.push("/artista");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível actualizar a conta.");
    } finally {
      setActivationBusy(false);
    }
  }

  return (
    <main className="artist-studio-page">
      <Link className="admin-back-link" href="/artista">← Voltar ao estúdio do artista</Link>
      <header className="artist-studio-heading">
        <span className="section-kicker">REGISTO DE CRIADORES · CÓDIGO LÍRICO</span>
        <h1>Cria o teu espaço<br /><em>no Código Lírico.</em></h1>
        <p>Regista-te como {selectedAccountType.label.toLowerCase()}. A conta fica activa depois do registo e podes participar na plataforma de imediato.</p>
      </header>

      <form className="admin-publish-form" onSubmit={apply}>
        <h2>1 / Criar conta · {selectedAccountType.label}</h2>
        <label>Tipo de conta
          <select name="accountType" value={accountType} onChange={(event) => setAccountType(event.target.value)}>
            {ACCOUNT_TYPES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <p className="admin-security-note">{selectedAccountType.description}.</p>
        <label>Número de telefone<input name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={40} placeholder="+244 9XX XXX XXX" required /></label>
        <label>Criar palavra-passe<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required /></label>
        <p className="admin-security-note">Estes são os únicos dois campos obrigatórios. A palavra-passe é guardada com hash seguro, nunca em texto simples.</p>

        <details className="artist-registration-legacy">
          <summary>Adicionar dados do perfil (opcional)</summary>
          <label>Nome artístico<input name="stageName" maxLength={100} autoComplete="nickname" placeholder="Como queres ser apresentado?" /></label>
          <label>Nome completo<input name="fullName" maxLength={140} autoComplete="name" /></label>
          <div className="admin-form-row">
            <label>Município<input name="municipality" maxLength={100} placeholder="Ex.: Saurimo" /></label>
            <label>Género artístico<input name="genre" maxLength={80} placeholder="Ex.: Rap, R&B, poesia" /></label>
          </div>
          <label>E-mail (opcional)<input name="email" type="email" maxLength={254} autoComplete="email" /></label>
          <label>Apresentação<textarea name="bio" rows={5} maxLength={1800} placeholder="Conta à comunidade o que crias e o que gostarias de partilhar…" /></label>
          <label>Portefólio ou rede social<input name="link" type="url" maxLength={2048} placeholder="https://…" /></label>
        </details>

        <label className="artist-terms-consent">
          <input name="acceptedTerms" type="checkbox" required />
          <span>Li e aceito os <Link href="/termos" target="_blank">Termos de utilização</Link> e a <Link href="/privacidade" target="_blank">Política de privacidade</Link>.</span>
        </label>
        <button className="button button-light admin-submit" type="submit" disabled={busy}>{busy ? "A guardar…" : "Criar conta ↗"}</button>
        <p className="admin-security-note">A conta fica activa assim que o registo é guardado. Podes publicar imediatamente; a equipa acompanha os conteúdos depois de estarem visíveis.</p>
      </form>

      {result && (
        <section className="artist-registration-code" aria-live="polite">
          <span>Cadastro guardado</span>
          <strong>{result.phone}</strong>
          <p>{result.message}</p>
          <p>Guarda o número e a palavra-passe. O cadastro e o perfil ficam guardados na base de dados, mesmo depois de terminares a sessão.</p>
        </section>
      )}

      <details className="artist-registration-legacy" id="ativacao-antiga">
        <summary>Já tens um código privado de activação ou recuperação da administração?</summary>
        <p className="admin-security-note">Introduz o mesmo número de telefone associado à conta e o código de utilização única recebido da administração.</p>
        <form className="admin-publish-form artist-registration-form" onSubmit={activate}>
          <label>Número de telefone<input name="phone" type="tel" inputMode="tel" autoComplete="tel" required /></label>
          <label>Código privado de acesso<input name="activationCode" inputMode="text" autoComplete="one-time-code" minLength={48} maxLength={48} placeholder="48 caracteres" required /></label>
          <label>Nova palavra-passe<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required /></label>
          <button className="button button-light admin-submit" type="submit" disabled={activationBusy}>{activationBusy ? "A verificar…" : "Activar / recuperar acesso ↗"}</button>
        </form>
      </details>

      {message && <p className="admin-form-message" role="status">{message}</p>}
      <p className="artist-register-prompt">Já tens uma conta aprovada? <Link href="/artista">Entrar no estúdio ↗</Link></p>
    </main>
  );
}
