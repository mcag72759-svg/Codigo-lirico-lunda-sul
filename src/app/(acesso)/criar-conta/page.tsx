import Link from "next/link";
import { redirect } from "next/navigation";
import { registerAction } from "@/app/actions/auth";
import { ActionForm } from "@/components/action-form";
import { getCurrentUser } from "@/lib/auth/session";
import { ACCOUNT_TYPES, ACCOUNT_TYPE_LABELS } from "@/lib/constants";

export const metadata = { title: "Criar conta" };

export default async function CriarContaPage() {
  if (await getCurrentUser()) redirect("/");

  return (
    <section className="card stack">
      <h1>Criar conta</h1>
      <ActionForm action={registerAction} submitLabel="Criar conta" pendingLabel="A criar…">
        <label className="field">
          <span>Nome</span>
          <input name="displayName" autoComplete="name" required maxLength={80} />
        </label>
        <label className="field">
          <span>Nome de utilizador</span>
          <input name="username" autoComplete="username" required minLength={3} maxLength={30} pattern="[a-zA-Z0-9_]+" />
          <small className="hint">Letras, números e _ (3 a 30 caracteres).</small>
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
        Já tem conta? <Link href="/entrar">Entrar</Link>
      </p>
    </section>
  );
}
