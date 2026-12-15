import Link from "next/link";
import { redirect } from "next/navigation";
import { loginAction } from "@/app/actions/auth";
import { ActionForm } from "@/components/action-form";
import { getCurrentUser } from "@/lib/auth/session";
import { getStaffMember } from "@/lib/auth/guards";
import { env } from "@/lib/env";

export const metadata = { title: "Entrar" };

export default async function EntrarPage() {
  const user = await getCurrentUser();
  if (user) {
    const member = await getStaffMember(user.id);
    redirect(member ? (env.adminPrivateUrl() ?? env.adminPrivatePath() ?? "/") : env.appUrl() + "/");
  }

  return (
    <section className="card stack">
      <h1>Entrar</h1>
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
        Ainda não tem conta? <Link href="/criar-conta">Criar conta</Link>
        {" · "}
        <Link href="/recuperar-conta">Esqueci-me da palavra-passe</Link>
      </p>
    </section>
  );
}
