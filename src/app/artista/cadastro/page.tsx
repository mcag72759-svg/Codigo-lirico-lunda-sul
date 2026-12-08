"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";

type RegistrationResult = { phone: string; message: string };

type AccountType =
  | "membro" | "musico" | "cantor" | "rapper" | "beatmaker" | "produtor-musical"
  | "dj" | "compositor" | "banda" | "poeta" | "escritor" | "dancarino"
  | "ator" | "fotografo" | "videomaker" | "designer" | "ilustrador"
  | "criador-digital" | "jornalista" | "produtor-cultural" | "organizador-eventos"
  | "estudio" | "produtora" | "organizacao" | "selo-musical" | "outro";

type AccountTypeOption = {
  value: AccountType;
  label: string;
  description: string;
};

type AccountTypeGroup = {
  label: string;
  options: AccountTypeOption[];
};

const ACCOUNT_TYPE_GROUPS: AccountTypeGroup[] = [
  { label: "Comunidade", options: [
    { value: "membro", label: "Membro da comunidade", description: "Participa, segue artistas e conversa" },
  ] },
  { label: "Música", options: [
    { value: "musico", label: "Músico", description: "Instrumentista ou intérprete" },
    { value: "cantor", label: "Cantor / vocalista", description: "Voz principal, coros e interpretação" },
    { value: "rapper", label: "Rapper / MC", description: "Rap, trap, drill e hip-hop" },
    { value: "beatmaker", label: "Beatmaker", description: "Beats, instrumentais e produção" },
    { value: "produtor-musical", label: "Produtor musical", description: "Gravação, mistura e produção musical" },
    { value: "dj", label: "DJ", description: "DJ, selector e actuações" },
    { value: "compositor", label: "Compositor", description: "Composição, escrita e arranjos" },
    { value: "banda", label: "Banda / grupo musical", description: "Grupo, colectivo ou formação" },
  ] },
  { label: "Artes e cultura", options: [
    { value: "poeta", label: "Poeta", description: "Poesia falada e escrita" },
    { value: "escritor", label: "Escritor", description: "Livros, textos e literatura" },
    { value: "dancarino", label: "Dançarino", description: "Dança e performance" },
    { value: "ator", label: "Actor / actriz", description: "Teatro, cinema e interpretação" },
    { value: "fotografo", label: "Fotógrafo", description: "Fotografia e imagem" },
    { value: "videomaker", label: "Videomaker", description: "Filmagem e edição de vídeo" },
    { value: "designer", label: "Designer", description: "Design gráfico e identidade visual" },
    { value: "ilustrador", label: "Ilustrador", description: "Ilustração e arte visual" },
  ] },
  { label: "Criação e comunicação", options: [
    { value: "criador-digital", label: "Criador de conteúdos digitais", description: "Conteúdos para redes e plataformas" },
    { value: "jornalista", label: "Jornalista / comunicação", description: "Notícias, entrevistas e reportagem" },
    { value: "produtor-cultural", label: "Produtor cultural", description: "Projectos e iniciativas culturais" },
    { value: "organizador-eventos", label: "Organizador de eventos", description: "Concertos, festivais e actividades" },
  ] },
  { label: "Estúdios e organizações", options: [
    { value: "estudio", label: "Estúdio", description: "Estúdio de gravação ou produção" },
    { value: "produtora", label: "Produtora / editora", description: "Produtora musical ou editora" },
    { value: "organizacao", label: "Organização / associação", description: "Instituição, associação ou projecto" },
    { value: "selo-musical", label: "Selo musical", description: "Label ou colectivo independente" },
  ] },
  { label: "Outro", options: [
    { value: "outro", label: "Outro perfil criativo", description: "Outra actividade artística ou profissional" },
  ] },
];

const ACCOUNT_TYPES: AccountTypeOption[] = ACCOUNT_TYPE_GROUPS.flatMap((group) => group.options);

function toggleAccountType(current: AccountType[], value: AccountType): AccountType[] {
  if (value === "membro") return ["membro"];
  const selected = current.filter((item) => item !== "membro");
  const next = selected.includes(value)
    ? selected.filter((item) => item !== value)
    : [...selected, value];
  return next.length ? next : ["membro"];
}

export default function ArtistRegistrationPage() {
  const router = useRouter();
  const [accountTypes, setAccountTypes] = useState<AccountType[]>(["membro"]);
  const [busy, setBusy] = useState(false);
  const [activationBusy, setActivationBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<RegistrationResult | null>(null);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("tipo");
    if (requested && ACCOUNT_TYPES.some((item) => item.value === requested)) {
      setAccountTypes([requested as AccountType]);
    }
  }, []);

  const selectedAccountTypeNames = ACCOUNT_TYPES
    .filter((item) => accountTypes.includes(item.value))
    .map((item) => item.label);

  async function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values: Record<string, unknown> = Object.fromEntries(new FormData(form).entries());
    values.accountTypes = accountTypes;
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
      setMessage(data.message ?? "Conta criada com sucesso.");
      form.reset();
      setAccountTypes(["membro"]);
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
    <main className="signup-page">
      <div className="signup-shell">
        <header className="signup-topbar">
          <Link className="signup-brand" href="/">
            <span className="signup-brand-mark">CL<span>.</span></span>
            <span><strong>CÓDIGO LÍRICO</strong><small>CULTURA INDEPENDENTE · ANGOLA</small></span>
          </Link>
          <Link className="signup-return" href="/">← Voltar à entrada</Link>
        </header>

        <div className="signup-layout">
          <section className="signup-intro">
            <span className="signup-kicker">FAZ PARTE DA COMUNIDADE</span>
            <h1>O teu espaço.<br /><em>A tua expressão.</em></h1>
            <p>
              Cria a tua conta gratuita para seguir artistas, conversar, publicar e apresentar
              os teus projectos à comunidade.
            </p>
            <div className="signup-benefits">
              <span><b>01</b> Perfil próprio</span>
              <span><b>02</b> Publicações e música</span>
              <span><b>03</b> Comunidade e oportunidades</span>
            </div>
            <p className="signup-private-note">Os teus dados de acesso são protegidos. Nunca partilhes a tua palavra-passe.</p>
          </section>

          <section className="signup-form-card">
            <div className="signup-form-heading">
              <span>REGISTO GRATUITO <b>01 / 01</b></span>
              <h2>Criar a tua conta</h2>
              <p>Começa com os dados essenciais. O resto do perfil pode ser preenchido depois.</p>
            </div>

            <form className="signup-form" onSubmit={apply}>
              <fieldset className="signup-account-types">
                <legend>Tipo de perfil</legend>
                <p className="signup-field-hint">Escolhe uma ou mais áreas. Podes representar várias actividades com a mesma conta.</p>
                {ACCOUNT_TYPE_GROUPS.map((group) => (
                  <section className="signup-type-group" key={group.label}>
                    <h3>{group.label}</h3>
                    <div className="signup-type-grid">
                      {group.options.map((item) => (
                        <label className="signup-type-option" key={item.value}>
                          <input
                            type="checkbox"
                            checked={accountTypes.includes(item.value)}
                            onChange={() => setAccountTypes((current) => toggleAccountType(current, item.value))}
                          />
                          <span><strong>{item.label}</strong><small>{item.description}</small></span>
                        </label>
                      ))}
                    </div>
                  </section>
                ))}
                <p className="signup-selected-types">Perfil seleccionado: <strong>{selectedAccountTypeNames.join(" · ")}</strong></p>
              </fieldset>

              <label>Número de telefone
                <input name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={40} placeholder="+244 9XX XXX XXX" required />
              </label>

              <label>Criar palavra-passe
                <input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} placeholder="Pelo menos 8 caracteres" required />
              </label>
              <p className="signup-field-hint">Usa uma palavra-passe única. É guardada com hash seguro, nunca em texto simples.</p>

              <details className="signup-optional">
                <summary>Completar o perfil agora <span>OPCIONAL</span></summary>
                <div className="signup-optional-content">
                  <label>Nome artístico<input name="stageName" maxLength={100} autoComplete="nickname" placeholder="Como queres ser apresentado?" /></label>
                  <label>Nome completo<input name="fullName" maxLength={140} autoComplete="name" /></label>
                  <div className="signup-field-grid">
                    <label>Município<input name="municipality" maxLength={100} placeholder="Ex.: Saurimo" /></label>
                    <label>Área / género<input name="genre" maxLength={80} placeholder="Ex.: Rap, R&B, poesia" /></label>
                  </div>
                  <label>E-mail (opcional)<input name="email" type="email" maxLength={254} autoComplete="email" /></label>
                  <label>Apresentação<textarea name="bio" rows={4} maxLength={1800} placeholder="Conta à comunidade o que crias e o que gostarias de partilhar…" /></label>
                  <label>Portefólio ou rede social<input name="link" type="url" maxLength={2048} placeholder="https://…" /></label>
                </div>
              </details>

              <label className="signup-terms">
                <input name="acceptedTerms" type="checkbox" required />
                <span>Li e aceito os <Link href="/termos" target="_blank">Termos de utilização</Link> e a <Link href="/privacidade" target="_blank">Política de privacidade</Link>.</span>
              </label>

              <button className="signup-submit" type="submit" disabled={busy}>
                {busy ? "A criar a conta…" : "Criar conta gratuita ↗"}
              </button>
              <p className="signup-field-hint">O registo fica guardado na base de dados. Usa o mesmo telefone e a palavra-passe para entrar mais tarde.</p>
            </form>

            {message && <p className="signup-message" role="status">{message}</p>}
          </section>
        </div>

        {result && (
          <section className="signup-success" aria-live="polite">
            <span className="signup-success-mark" aria-hidden="true">✓</span>
            <div>
              <span className="signup-kicker">REGISTO CONFIRMADO</span>
              <h2>A tua conta foi criada.</h2>
              <p>{result.message}</p>
              <strong>{result.phone}</strong>
              <p>Guarda o número e a palavra-passe. Podes entrar no estúdio ou explorar a comunidade.</p>
              <div className="signup-success-actions">
                <Link href="/comunidade">Abrir a comunidade ↗</Link>
                <Link href="/artista">Abrir o estúdio</Link>
              </div>
            </div>
          </section>
        )}

        <details className="signup-activation">
          <summary>Já tens um código privado de activação ou recuperação?</summary>
          <p>Introduz o número associado à conta e o código único que recebeste da administração.</p>
          <form className="signup-form" onSubmit={activate}>
            <label>Número de telefone<input name="phone" type="tel" inputMode="tel" autoComplete="tel" required /></label>
            <label>Código privado de acesso<input name="activationCode" inputMode="text" autoComplete="one-time-code" minLength={48} maxLength={48} placeholder="48 caracteres" required /></label>
            <label>Nova palavra-passe<input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} required /></label>
            <button className="signup-submit" type="submit" disabled={activationBusy}>
              {activationBusy ? "A verificar…" : "Activar / recuperar acesso ↗"}
            </button>
          </form>
        </details>

        <footer className="signup-footer">
          <span>© {new Date().getFullYear()} CÓDIGO LÍRICO · LUNDA SUL</span>
          <span>Uma comunidade para a criatividade angolana.</span>
          <Link href="/">Voltar à entrada</Link>
        </footer>
      </div>
    </main>
  );
}
