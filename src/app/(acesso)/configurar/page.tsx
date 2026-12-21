import { createHmac } from "node:crypto";
import Link from "next/link";
import { env } from "@/lib/env";
import { eq } from "drizzle-orm";
import { createOwnerAction } from "@/app/actions/setup";
import { ActionForm } from "@/components/action-form";
import { getDb } from "@/db/client";
import { staff } from "@/db/schema";

export const dynamic = "force-dynamic";
export const metadata = { title: "Criar administrador", robots: { index: false, follow: false } };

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
        <p className="admin-setup-eyebrow">ÁREA ADMINISTRATIVA RESTRITA</p>
        <h1>Administrador já configurado</h1>
        <p className="muted">A conta principal de administração já existe. Usa a ligação privada para entrar no centro de controlo.</p>
        <Link href={env.adminPrivateUrl() ?? privatePath ?? "/entrar"} className="btn primary">Abrir administração</Link>
      </section>
    );
  }

  return (
    <section className="card stack">
      <p className="admin-setup-eyebrow">ÁREA ADMINISTRATIVA · ACESSO RESTRITO</p>
      <h1>Criar conta do administrador</h1>
      <p className="muted small">Esta é a conta principal que controla a plataforma, os utilizadores, as denúncias, a equipa e as definições. Só pode ser criada uma vez e esta página só abre pela ligação privada de administração.</p>
      <ActionForm action={createOwnerAction} submitLabel="Criar administrador" pendingLabel="A criar…">
        <input type="hidden" name="privateGate" value={privateGate} />
        <label className="field">
          <span>Nome</span>
          <input name="displayName" required maxLength={80} />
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
