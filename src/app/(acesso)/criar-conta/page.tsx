import Link from "next/link";
import { redirect } from "next/navigation";
import { registerAction } from "@/app/actions/auth";
import { ActionForm } from "@/components/action-form";
import { getCurrentUser } from "@/lib/auth/session";
import { ACCOUNT_TYPES, ACCOUNT_TYPE_LABELS } from "@/lib/constants";

export const dynamic = "force-dynamic";
export const metadata = { title: "Criar conta | Código Lírico" };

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
          <span>Nome artístico (opcional)</span>
          <input name="artisticName" maxLength={80} placeholder="Nome que será mostrado nas publicações" />
        </label>
        <label className="field">
          <span>Identificador público (opcional)</span>
          <input name="username" placeholder="ex.: mc_ag_eigi" maxLength={80} autoComplete="username" />
          <small className="hint">Só letras sem acentos e _; sem números. Não aparece nas publicações. Se deixares vazio, será criado a partir do teu nome.</small>
        </label>
        <label className="field">
          <span>Telemóvel ou e-mail</span>
          <input name="contact" autoComplete="email" required maxLength={120} />
        </label>
        <label className="field">
          <span>Palavra-passe</span>
          <input name="password" type="password" autoComplete="new-password" required minLength={8} maxLength={200} />
          <small className="hint">Mínimo de 8 caracteres.</small>
        </label>
        <label className="field">
          <span>Tipo de conta</span>
          <select name="accountType" defaultValue="musico" required>
            {ACCOUNT_TYPES.map((type) => (
              <option key={type} value={type}>{ACCOUNT_TYPE_LABELS[type]}</option>
            ))}
          </select>
        </label>
      </ActionForm>
      <p className="small muted">
        Já tens conta? <Link href="/entrar">Entrar</Link>
      </p>
    </section>
  );
}
