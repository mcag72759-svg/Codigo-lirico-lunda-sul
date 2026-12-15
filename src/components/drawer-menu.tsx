"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { logoutAction } from "@/app/actions/auth";
import { Avatar } from "@/components/avatar";
import { Icon } from "@/components/icons";
import { PwaInstallButton } from "@/components/pwa-install-button";
import { displayUsername } from "@/lib/display-username";

type Props = {
  displayName: string;
  username: string;
  avatarUrl: string | null;
  accountType: string;
  unreadNotifications: number;
  compact?: boolean;
};

export function DrawerMenu({
  displayName,
  username,
  avatarUrl,
  accountType,
  unreadNotifications,
  compact = false,
}: Props) {
  const [open, setOpen] = useState(false);
  const menuId = compact ? "clls-bottom-menu" : "clls-header-menu";
  const isCreator = accountType !== "visitante";

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        className={compact ? "bottom-nav-menu-trigger" : "icon-btn"}
        aria-label="Abrir menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen(true)}
      >
        <Icon name="menu" size={22} />
        {compact && <span className="nav-label">Menu</span>}
      </button>

      {open && (
        <div className="drawer-root" role="presentation">
          <button type="button" className="drawer-scrim" aria-label="Fechar menu" onClick={close} />
          <aside
            className="drawer"
            id={menuId}
            role="dialog"
            aria-modal="true"
            aria-label="Menu principal"
          >
            <div className="drawer-head">
              <strong>Menu</strong>
              <button type="button" className="icon-btn" aria-label="Fechar menu" onClick={close}>
                <Icon name="x" />
              </button>
            </div>

            <Link href={`/perfil/${username}`} className="drawer-profile" onClick={close}>
              <Avatar src={avatarUrl} name={displayName} size={48} />
              <span>
                <strong>{displayName}</strong>
                <small>@{displayUsername(username)}</small>
              </span>
              <span className="drawer-profile-arrow" aria-hidden="true">›</span>
            </Link>

            <section className="drawer-group">
              <h2 className="drawer-group-title">A tua conta</h2>
              <nav className="drawer-nav" aria-label="A tua conta">
                <Link href={`/perfil/${username}`} className="drawer-link" onClick={close}>
                  <Icon name="user" /> <span>Perfil</span>
                </Link>
                <Link href="/guardados" className="drawer-link" onClick={close}>
                  <Icon name="bookmark" /> <span>Guardados</span>
                </Link>
                <Link href="/downloads" className="drawer-link" onClick={close}>
                  <Icon name="download" /> <span>Downloads</span>
                </Link>
                <Link href="/definicoes" className="drawer-link" onClick={close}>
                  <Icon name="settings" /> <span>Definições</span>
                </Link>
                <Link href="/ajuda" className="drawer-link" onClick={close}>
                  <Icon name="help" /> <span>Ajuda</span>
                </Link>
              </nav>
            </section>

            <section className="drawer-group">
              <h2 className="drawer-group-title">Descobrir</h2>
              <nav className="drawer-nav" aria-label="Descobrir">
                <Link href="/oportunidades?tipo=evento" className="drawer-link" onClick={close}>
                  <Icon name="calendar" /> <span>Eventos</span>
                </Link>
                <Link href="/oportunidades" className="drawer-link" onClick={close}>
                  <Icon name="briefcase-business" /> <span>Oportunidades</span>
                </Link>
              </nav>
            </section>

            {isCreator && (
              <section className="drawer-group">
                <h2 className="drawer-group-title">Espaço do artista</h2>
                <nav className="drawer-nav" aria-label="Espaço do artista">
                  <Link href="/#publicar" className="drawer-link" onClick={close}>
                    <Icon name="music" /> <span>Carregar música</span>
                  </Link>
                  <Link href={`/perfil/${username}#publicacoes`} className="drawer-link" onClick={close}>
                    <Icon name="disc-3" /> <span>Os meus lançamentos</span>
                  </Link>
                  <Link href="/estudio" className="drawer-link" onClick={close}>
                    <Icon name="chart-no-axes-combined" /> <span>Estatísticas</span>
                  </Link>
                </nav>
              </section>
            )}

            <div className="drawer-install">
              <PwaInstallButton />
            </div>

            {unreadNotifications > 0 && (
              <p className="drawer-note muted small">
                Tens {unreadNotifications > 99 ? "mais de 99" : unreadNotifications} notificações por ler. Consulta o sino no cabeçalho.
              </p>
            )}

            <form action={logoutAction}>
              <button type="submit" className="drawer-link danger">
                <Icon name="logout" /> Terminar sessão
              </button>
            </form>
          </aside>
        </div>
      )}
    </>
  );
}
