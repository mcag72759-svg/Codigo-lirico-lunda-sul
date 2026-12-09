"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";

type ProfileType = "member" | "artist" | "professional" | "organization";
type RoleOption = { value: string; label: string };

type RegistrationResult = { phone: string; message: string; profileId: string };

const profileOptions: { value: ProfileType; label: string; description: string; detail: string }[] = [
  { value: "member", label: "Membro", description: "Participar na comunidade", detail: "Segue perfis, publica, comenta e troca mensagens." },
  { value: "artist", label: "Artista / criador", description: "Mostrar o teu trabalho", detail: "Música, rap, poesia, fotografia, dança, vídeo e outras artes." },
  { value: "professional", label: "Profissional cultural", description: "Trabalhar na cultura", detail: "Produção cultural, jornalismo e organização de eventos." },
  { value: "organization", label: "Organização / estúdio", description: "Representar um projecto", detail: "Estúdios, produtoras, selos, associações e organizações." },
];

const roleOptions: Record<Exclude<ProfileType, "member">, RoleOption[]> = {
  artist: [
    { value: "musico", label: "Músico" }, { value: "cantor", label: "Cantor / vocalista" },
    { value: "rapper", label: "Rapper / MC" }, { value: "beatmaker", label: "Beatmaker" },
    { value: "produtor-musical", label: "Produtor musical" }, { value: "dj", label: "DJ" },
    { value: "compositor", label: "Compositor" }, { value: "banda", label: "Banda / grupo" },
    { value: "poeta", label: "Poeta" }, { value: "escritor", label: "Escritor" },
    { value: "dancarino", label: "Dançarino" }, { value: "ator", label: "Actor / actriz" },
    { value: "fotografo", label: "Fotógrafo" }, { value: "videomaker", label: "Videomaker" },
    { value: "designer", label: "Designer" }, { value: "ilustrador", label: "Ilustrador" },
    { value: "criador-digital", label: "Criador digital" }, { value: "outro", label: "Outra área artística" },
  ],
  professional: [
    { value: "produtor-cultural", label: "Produtor cultural" },
    { value: "organizador-eventos", label: "Organizador de eventos" },
    { value: "jornalista", label: "Jornalista / comunicação" },
  ],
  organization: [
    { value: "estudio", label: "Estúdio" }, { value: "produtora", label: "Produtora / editora" },
    { value: "selo-musical", label: "Selo musical" }, { value: "organizacao", label: "Associação / organização" },
  ],
};

export default function ArtistRegistrationPage() {
  const router = useRouter();
  const [profileType, setProfileType] = useState<ProfileType>("member");
  const [role, setRole] = useState("");
  const [busy, setBusy] = useState(false);
  const [activationBusy, setActivationBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<RegistrationResult | null>(null);

  function chooseProfile(value: ProfileType) {
    setProfileType(value);
    setRole(value === "member" ? "" : roleOptions[value][0].value);
  }

  async function apply(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values: Record<string, unknown> = Object.fromEntries(new FormData(form).entries());
    values.profileType = profileType;
    values.accountTypes = profileType === "member" ? ["membro"] : [role || roleOptions[profileType][0].value];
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
      if (!response.ok) throw new Error(data.error ?? "Não foi possível criar a conta.");
      setResult(data as RegistrationResult);
      setMessage(data.message ?? "Conta criada com sucesso.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Ocorreu um erro ao criar a conta.");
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
      if (!response.ok) throw new Error(data.error ?? "Não foi possível recuperar o acesso.");
      setMessage("Acesso actualizado. Já podes entrar na comunidade.");
      router.push("/comunidade");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Não foi possível actualizar a conta.");
    } finally {
      setActivationBusy(false);
    }
  }

  return (
    <main className="signup-page signup-page-compact">
      <div className="signup-shell">
        <header className="signup-topbar">
          <Link className="signup-brand" href="/">
            <span className="signup-brand-mark">CL<span>.</span></span>
            <span><strong>CÓDIGO LÍRICO</strong><small>COMUNIDADE CRIATIVA · ANGOLA</small></span>
          </Link>
          <Link className="signup-return" href="/">Voltar</Link>
        </header>

        <div className="signup-layout signup-layout-compact">
          <section className="signup-intro signup-intro-compact">
            <span className="signup-kicker">ENTRA NA COMUNIDADE</span>
            <h1>O teu perfil.<br/><em>A tua voz.</em></h1>
            <p>Uma conta para descobrir talento, partilhar trabalho e criar ligações na cultura angolana.</p>
            <div className="signup-benefits">
              <span><b>01</b> Perfil público</span>
              <span><b>02</b> Publicações e mensagens</span>
              <span><b>03</b> Música, arte e oportunidades</span>
            </div>
          </section>

          <section className="signup-form-card signup-form-card-compact">
            <div className="signup-form-heading">
              <span>REGISTO GRATUITO <b>01 / 01</b></span>
              <h2>Criar conta</h2>
              <p>Escolhe como queres participar. Podes completar o perfil mais tarde.</p>
            </div>

            <form className="signup-form" onSubmit={apply}>
              <fieldset className="signup-profile-picker">
                <legend>Que tipo de perfil vais criar?</legend>
                <div className="signup-profile-grid">
                  {profileOptions.map(option => (
                    <button
                      type="button"
                      key={option.value}
                      className={"signup-profile-option" + (profileType === option.value ? " is-selected" : "")}
                      aria-pressed={profileType === option.value}
                      onClick={() => chooseProfile(option.value)}
                    >
                      <strong>{option.label}</strong>
                      <span>{option.description}</span>
                      <small>{option.detail}</small>
                    </button>
                  ))}
                </div>
              </fieldset>

              {profileType !== "member" && (
                <label>Área principal
                  <select value={role} onChange={event => setRole(event.target.value)} required>
                    {roleOptions[profileType].map(option => <option value={option.value} key={option.value}>{option.label}</option>)}
                  </select>
                </label>
              )}

              <div className="signup-core-fields">
                <label>Número de telefone
                  <input name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={40} placeholder="+244 9XX XXX XXX" required/>
                </label>
                <label>Palavra-passe
                  <input name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} placeholder="Pelo menos 8 caracteres" required/>
                </label>
              </div>

              <details className="signup-optional">
                <summary>Personalizar perfil <span>OPCIONAL</span></summary>
                <div className="signup-optional-content">
                  <label>Nome do perfil<input name="stageName" maxLength={100} autoComplete="nickname" placeholder="Nome que será mostrado publicamente"/></label>
                  <label>Apresentação curta<input name="headline" maxLength={160} placeholder="Ex.: Rapper e compositor de Saurimo"/></label>
                  <div className="signup-field-grid">
                    <label>Município<input name="municipality" maxLength={100} placeholder="Ex.: Saurimo"/></label>
                    <label>Área / estilo<input name="genre" maxLength={80} placeholder="Ex.: Rap, poesia, produção"/></label>
                  </div>
                  <label>E-mail<input name="email" type="email" maxLength={254} autoComplete="email" placeholder="Opcional"/></label>
                  <label>Biografia<textarea name="bio" rows={3} maxLength={1800} placeholder="Uma breve apresentação…"/></label>
                  <label>Website / portefólio<input name="link" type="url" maxLength={2048} placeholder="https://…"/></label>
                </div>
              </details>

              <label className="signup-terms">
                <input name="acceptedTerms" type="checkbox" required/>
                <span>Aceito os <Link href="/termos" target="_blank">Termos</Link> e a <Link href="/privacidade" target="_blank">Política de privacidade</Link>.</span>
              </label>

              <button className="signup-submit" type="submit" disabled={busy}>
                {busy ? "A criar conta…" : "Criar conta ↗"}
              </button>
              <p className="signup-field-hint">Usa o mesmo telefone e palavra-passe para entrar mais tarde.</p>
            </form>

            {message && <p className="signup-message" role="status">{message}</p>}
          </section>
        </div>

        {result && (
          <section className="signup-success" aria-live="polite">
            <span className="signup-success-mark" aria-hidden="true">✓</span>
            <div>
              <span className="signup-kicker">REGISTO CONFIRMADO</span>
              <h2>Conta criada.</h2>
              <p>{result.message}</p>
              <strong>{result.phone}</strong>
              <div className="signup-success-actions">
                <Link href="/comunidade">Abrir comunidade ↗</Link>
                <Link href={"/perfil/" + result.profileId}>Ver o meu perfil</Link>
              </div>
            </div>
          </section>
        )}

        <details className="signup-activation">
          <summary>Recuperar acesso com código privado</summary>
          <p>Usa o telefone da conta e o código emitido pela administração.</p>
          <form className="signup-form" onSubmit={activate}>
            <label>Número de telefone<input name="phone" type="tel" inputMode="tel" required/></label>
            <label>Código de recuperação<input name="activationCode" minLength={48} maxLength={48} required/></label>
            <label>Nova palavra-passe<input name="password" type="password" minLength={8} maxLength={128} required/></label>
            <button className="signup-submit" type="submit" disabled={activationBusy}>{activationBusy ? "A verificar…" : "Actualizar acesso"}</button>
          </form>
        </details>

        <footer className="signup-footer">
          <span>© {new Date().getFullYear()} CÓDIGO LÍRICO · LUNDA SUL</span>
          <Link href="/">Entrada principal</Link>
        </footer>
      </div>
    </main>
  );
}
