import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";

// Ecrãs de entrada (entrar, criar conta, configurar): sem cabeçalho nem manutenção.
export default function AcessoLayout({ children }: { children: ReactNode }) {
  return (
    <main className="access-shell">
      <Link href="/" className="brand" aria-label="Página inicial">
        <Logo size={44} />
        <span className="brand-name">Código Lírico</span>
      </Link>
      {children}
    </main>
  );
}
