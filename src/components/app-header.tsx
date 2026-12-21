"use client";

import Link from "next/link";
import { DrawerMenu } from "@/components/drawer-menu";
import { Logo } from "@/components/logo";
import type { CurrentUser } from "@/lib/auth/session";

type Props = { user: CurrentUser | null; unreadNotifications: number };

export function AppHeader({ user, unreadNotifications }: Props) {
  return (
    <header className="app-header">
      <div className="app-header-inner">
        <Link href="/" className="brand" aria-label="Código Lírico — Início">
          <Logo size={28} />
          <span className="brand-name">Código Lírico</span>
        </Link>
        <div className="header-actions">
          {user ? (
            <DrawerMenu
              displayName={user.displayName}
              username={user.username}
              avatarUrl={user.avatarUrl}
              unreadNotifications={unreadNotifications}
            />
          ) : (
            <>
              <nav className="guest-nav" aria-label="Explorar o Código Lírico">
                <Link href="/artistas">Artistas</Link>
                <Link href="/oportunidades">Oportunidades</Link>
                <Link href="/pesquisa">Pesquisar</Link>
              </nav>
              <Link href="/entrar" className="btn ghost small">Entrar</Link>
              <Link href="/criar-conta" className="btn primary small">Criar conta</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
