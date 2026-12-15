import Link from "next/link";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { loginAction } from "@/app/actions/auth";
import { ActionForm } from "@/components/action-form";
import { getCurrentUser } from "@/lib/auth/session";
import { getStaffMember } from "@/lib/auth/guards";
import { env } from "@/lib/env";

export const metadata = {
  title: "Acesso | Código Lírico",
  robots: { index: false, follow: false },
};

export default async function EntrarPage() {
  const requestHeaders = await headers();
  const hostname = requestHeaders.get("host")?.split(":")[0]?.toLowerCase();
  const isAdminHost = hostname === env.adminPrivateHost();

  const user = await getCurrentUser();
  if (user) {
    const member = await getStaffMember(user.id);
    redirect(member ? (env.adminPrivateUrl() ?? env.adminPrivatePath() ?? "/") : env.appUrl() + "/");
  }

  return (
    <section className="card stack">
      {isAdminHost ? (
        <>
          <p className="admin-console-eyebrow">CÓDIGO LÍRICO · ÁREA RESTRITA</p>
          <h1>Acesso administrativo</h1>
          <p className="muted small">Entrada reservada ao proprietário e aos membros autorizados da equipa.</p>
        </>
      ) : (
        <h1>Entrar</h1>
      )}
      <ActionForm action={loginAction} submitLabel="Entrar" pendingLabel="A entrar…">
        <label className="field">
          <span>Telemóvel ou e-mail</span>
          <input name="contact" autoComplete="username" required />
        </label>
        <label className="field">
          <span>Palavra-passe</span>
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
      </ActionForm>
      <p className="small muted">
        {isAdminHost ? (
          <Link href="/recuperar-conta">Esqueci-me da palavra-passe</Link>
        ) : (
          <>
            Ainda não tem conta? <Link href="/criar-conta">Criar conta</Link>
            {" · "}
            <Link href="/recuperar-conta">Esqueci-me da palavra-passe</Link>
          </>
        )}
      </p>
    </section>
  );
}
