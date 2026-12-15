"use client";

import Link from "next/link";
import { DrawerMenu } from "@/components/drawer-menu";
import { Icon } from "@/components/icons";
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
            <>
              <Link href="/pesquisa" className="icon-btn" aria-label="Pesquisar">
                <Icon name="search" />
              </Link>
              <Link
                href="/notificacoes"
                className="icon-btn header-notification"
                aria-label={unreadNotifications > 0 ? `Notificações, ${unreadNotifications} por ler` : "Notificações"}
              >
                <Icon name="bell" />
                {unreadNotifications > 0 && (
                  <span className="badge">{unreadNotifications > 99 ? "99+" : unreadNotifications}</span>
                )}
              </Link>
              <DrawerMenu
                displayName={user.displayName}
                username={user.username}
                avatarUrl={user.avatarUrl}
                accountType={user.accountType}
                unreadNotifications={unreadNotifications}
              />
            </>
          ) : (
            <>
              <Link href="/pesquisa" className="icon-btn" aria-label="Pesquisar">
                <Icon name="search" />
              </Link>
              <Link href="/entrar" className="btn ghost small">Entrar</Link>
              <Link href="/criar-conta" className="btn primary small">Criar conta</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
