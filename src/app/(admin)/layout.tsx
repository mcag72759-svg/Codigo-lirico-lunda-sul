import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <div className="admin-console-shell">
      <header className="admin-console-header">
        <div className="admin-console-header-inner">
          <Link href="/" className="brand admin-console-brand" aria-label="Código Lírico">
            <Logo size={38} />
            <span>
              <strong>Código Lírico</strong>
              <small>Centro de controlo</small>
            </span>
          </Link>
          <div className="admin-console-header-label">
            <span>ACESSO RESTRITO</span>
            <strong>ADMINISTRAÇÃO</strong>
          </div>
        </div>
      </header>
      <main className="admin-console-main">{children}</main>
      <footer className="admin-console-footer">Código Lírico Lunda Sul · Área administrativa privada</footer>
    </div>
  );
}
