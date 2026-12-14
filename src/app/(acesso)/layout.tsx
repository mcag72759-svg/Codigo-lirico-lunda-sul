import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";

// Ecrãs de acesso: identidade própria, sem navegação da área social ou administrativa.
export default function AcessoLayout({ children }: { children: ReactNode }) {
  return (
    <main className="access-shell">
      <header className="access-brand-header">
        <Link href="/" className="access-brand" aria-label="Código Lírico — página inicial">
          <Logo size={46} />
          <span className="access-brand-copy">
            <strong>Código Lírico</strong>
            <small>Comunidade criativa da Lunda Sul</small>
          </span>
        </Link>
      </header>
      {children}
    </main>
  );
}
