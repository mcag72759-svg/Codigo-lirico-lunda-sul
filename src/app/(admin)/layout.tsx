import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { logoutAction } from "@/app/actions/auth";
import { env } from "@/lib/env";

export const metadata = { robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="admin-console-shell">
      <header className="admin-console-header">
        <div className="admin-console-header-inner">
          <Link href={env.adminPrivateUrl() ?? env.adminPrivatePath() ?? "/"} className="brand admin-console-brand" aria-label="Voltar à administração">
            <Logo size={38} />
            <span>
              <strong>Código Lírico</strong>
              <small>Centro de controlo</small>
            </span>
          </Link>
          <div className="admin-console-header-label">
            <span>ACESSO RESTRITO</span>
            <strong>ADMINISTRAÇÃO</strong>
            <form action={logoutAction}>
              <button type="submit" className="btn ghost small">Terminar sessão</button>
            </form>
          </div>
        </div>
      </header>
      <main className="admin-console-main">{children}</main>
      <footer className="admin-console-footer">Código Lírico Lunda Sul · Área administrativa privada</footer>
    </div>
  );
}
