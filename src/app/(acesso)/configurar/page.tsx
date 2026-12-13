import { createHmac } from "node:crypto";
import Link from "next/link";
import { env } from "@/lib/env";
import { eq } from "drizzle-orm";
import { createOwnerAction } from "@/app/actions/setup";
import { ActionForm } from "@/components/action-form";
import { getDb } from "@/db/client";
import { staff } from "@/db/schema";

export const dynamic = "force-dynamic";
export const metadata = { title: "Configuração inicial" };

// Cria a primeira conta proprietária. Só funciona uma vez e só é acessível pela rota privada.
export default async function ConfigurarPage() {
  const [owner] = await getDb()
    .select({ userId: staff.userId })
    .from(staff)
    .where(eq(staff.role, "proprietario"))
    .limit(1);

  const privatePath = env.adminPrivatePath();
  const setupSecret = env.setupToken();
  const privateGate = privatePath && setupSecret && setupSecret.length >= 32
    ? createHmac("sha256", setupSecret).update("codigo-lirico:private-admin:" + privatePath).digest("hex")
    : "";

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
      <p className="muted small">Cria a conta proprietária da plataforma. Esta etapa só pode ser feita uma vez e só abre através da ligação privada do administrador.</p>
      <ActionForm action={createOwnerAction} submitLabel="Criar proprietário" pendingLabel="A criar…">
        <input type="hidden" name="privateGate" value={privateGate} />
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
