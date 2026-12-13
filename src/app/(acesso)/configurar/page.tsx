import Link from "next/link";
import { eq } from "drizzle-orm";
import { createOwnerAction } from "@/app/actions/setup";
import { ActionForm } from "@/components/action-form";
import { getDb } from "@/db/client";
import { staff } from "@/db/schema";

export const dynamic = "force-dynamic";
export const metadata = { title: "Configuração inicial" };

// Cria a primeira conta proprietária. Só funciona uma vez e exige o SETUP_TOKEN do ambiente.
export default async function ConfigurarPage() {
  const [owner] = await getDb()
    .select({ userId: staff.userId })
    .from(staff)
    .where(eq(staff.role, "proprietario"))
    .limit(1);

  if (owner) {
    return (
      <section className="card stack">
        <h1>Já configurado</h1>
        <p className="muted">A conta proprietária já existe.</p>
        <Link href="/entrar" className="btn primary">Entrar</Link>
      </section>
    );
  }

  return (
    <section className="card stack">
      <h1>Configuração inicial</h1>
      <p className="muted small">Cria a conta proprietária da plataforma. Esta etapa só pode ser feita uma vez.</p>
      <ActionForm action={createOwnerAction} submitLabel="Criar proprietário" pendingLabel="A criar…">
        <label className="field">
          <span>Token de configuração</span>
          <input name="token" type="password" autoComplete="off" required />
        </label>
        <label className="field">
          <span>Nome</span>
          <input name="displayName" required maxLength={80} />
        </label>
        <label className="field">
          <span>Nome de utilizador</span>
          <input name="username" required minLength={3} maxLength={30} />
        </label>
        <label className="field">
          <span>Telemóvel ou e-mail</span>
          <input name="contact" required maxLength={120} />
        </label>
        <label className="field">
          <span>Palavra-passe</span>
          <input name="password" type="password" autoComplete="new-password" required minLength={8} />
        </label>
      </ActionForm>
    </section>
  );
}
