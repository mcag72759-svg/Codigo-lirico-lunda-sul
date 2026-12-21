import Link from "next/link";
import { redirect } from "next/navigation";
import { registerAction } from "@/app/actions/auth";
import { ActionForm } from "@/components/action-form";
import { PasswordInput } from "@/components/password-input";
import { getCurrentUser } from "@/lib/auth/session";
import { ACCOUNT_TYPES, ACCOUNT_TYPE_LABELS } from "@/lib/constants";

export const dynamic = "force-dynamic";
export const metadata = { title: "Criar conta" };

export default async function CriarContaPage() {
  if (await getCurrentUser()) redirect("/");

  return (
    <section className="card stack register-card">
      <header className="register-heading">
        <p className="register-eyebrow">COMUNIDADE CRIATIVA · LUNDA SUL</p>
        <h1>Criar a tua conta</h1>
        <p className="register-description">
          Junta-te a músicos, beatmakers, produtores e criadores de conteúdo. A tua conta é gratuita.
        </p>
      </header>
      <ActionForm action={registerAction} submitLabel="Criar conta" pendingLabel="A criar…" autoComplete="off">
        <label className="field">
          <span>Nome</span>
          <input name="displayName" autoComplete="name" required maxLength={80} />
        </label>
        <label className="field">
          <span>Nome de utilizador</span>
          <input
            name="username"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            required
            minLength={3}
            maxLength={31}
            pattern="@?[A-Za-z0-9_]{3,30}"
            placeholder="mcageigi"
          />
          <small className="hint">O teu endereço público, por exemplo @mcageigi. Sem espaços nem acentos.</small>
        </label>
        <label className="field">
          <span>Telemóvel ou e-mail</span>
          <input name="contact" autoComplete="email" required maxLength={120} />
        </label>

        <div className="grid-two">
          <label className="field">
            <span>Município / cidade</span>
            <input name="city" defaultValue="Saurimo" autoComplete="address-level2" maxLength={80} />
          </label>
          <label className="field">
            <span>Província</span>
            <input name="province" defaultValue="Lunda Sul" autoComplete="address-level1" maxLength={80} />
          </label>
        </div>
        <label className="field">
          <span>Géneros musicais ou áreas criativas</span>
          <input name="genres" placeholder="Rap, Trap, Drill, Zouk…" maxLength={300} />
          <small className="hint">Separa por vírgulas. Podes editar esta lista no teu perfil.</small>
        </label>

        <PasswordInput name="password" label="Palavra-passe" />
        <PasswordInput name="confirmPassword" label="Confirmar palavra-passe" />

        <label className="field">
          <span>Tipo de conta</span>
          <select name="accountType" defaultValue="musico" required>
            {ACCOUNT_TYPES.map((type) => (
              <option key={type} value={type}>{ACCOUNT_TYPE_LABELS[type]}</option>
            ))}
          </select>
        </label>

        <div className="register-honeypot" aria-hidden="true">
          <label htmlFor="website">Deixa este campo vazio</label>
          <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
        </div>

        <label className="register-consent">
          <input name="termsAccepted" type="checkbox" required />
          <span>
            Li e aceito os <Link href="/termos" target="_blank">Termos de Utilização</Link> e a{" "}
            <Link href="/privacidade" target="_blank">Política de Privacidade</Link>.
          </span>
        </label>
      </ActionForm>
      <p className="small muted">
        Já tens conta? <Link href="/entrar">Entrar</Link>
      </p>
    </section>
  );
}
