"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { logoutAction } from "@/app/actions/auth";
import { Avatar } from "@/components/avatar";
import { Icon } from "@/components/icons";
import { PwaInstallButton } from "@/components/pwa-install-button";

type Props = {
  displayName: string;
  username: string;
  avatarUrl: string | null;
  unreadNotifications: number;
};

const GROUPS = [
  {
    label: "Comunidade",
    links: [
      { href: "/", label: "Início · Para ti", icon: "home" as const },
      { href: "/seguindo", label: "A seguir", icon: "users" as const },
      { href: "/pessoas", label: "Encontrar pessoas e artistas", icon: "users" as const },
      { href: "/historias", label: "Histórias", icon: "image" as const },
      { href: "/videos", label: "Vídeos", icon: "play" as const },
      { href: "/reels", label: "Reels", icon: "play" as const },
      { href: "/oportunidades", label: "Eventos e oportunidades", icon: "store" as const },
    ],
  },
  {
    label: "O teu espaço",
    links: [
      { href: "/perfil", label: "O meu perfil", icon: "user" as const },
      { href: "/mensagens", label: "Mensagens", icon: "message" as const },
      { href: "/notificacoes", label: "Notificações", icon: "bell" as const },
      { href: "/guardados", label: "Guardados", icon: "bookmark" as const },
    ],
  },
  {
    label: "Ferramentas do criador",
    links: [
      { href: "/painel", label: "Painel profissional", icon: "chart" as const },
      { href: "/estudio", label: "Estúdio do Criador", icon: "chart" as const },
    ],
  },
  {
    label: "Conta e preferências",
    links: [
      { href: "/pesquisa", label: "Pesquisar", icon: "search" as const },
      { href: "/preferencias-feed", label: "Preferências do feed", icon: "settings" as const },
      { href: "/definicoes", label: "Definições e privacidade", icon: "settings" as const },
      { href: "/ajuda", label: "Ajuda e regras", icon: "help" as const },
    ],
  },
];

export function DrawerMenu({ displayName, username, avatarUrl, unreadNotifications }: Props) {
  const [open, setOpen] = useState(false);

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
        className="icon-btn"
        aria-label="Abrir menu"
        aria-expanded={open}
        aria-controls="clls-main-menu"
        onClick={() => setOpen(true)}
      >
        <Icon name="menu" />
      </button>

      {open && (
        <div className="drawer-root" role="presentation">
          <button type="button" className="drawer-scrim" aria-label="Fechar menu" onClick={close} />
          <aside className="drawer" id="clls-main-menu" role="dialog" aria-modal="true" aria-label="Menu principal">
            <div className="drawer-head">
              <strong>Menu</strong>
              <button type="button" className="icon-btn" aria-label="Fechar menu" onClick={close}>
                <Icon name="x" />
              </button>
            </div>

            <Link href={"/perfil/" + username} className="drawer-profile" onClick={close}>
              <Avatar src={avatarUrl} name={displayName} size={48} />
              <span>
                <strong>{displayName}</strong>
                <small>@{username}</small>
              </span>
              <span className="drawer-profile-arrow" aria-hidden="true">›</span>
            </Link>

            {GROUPS.map((group) => (
              <section className="drawer-group" key={group.label}>
                <h2 className="drawer-group-title">{group.label}</h2>
                <nav className="drawer-nav" aria-label={group.label}>
                  {group.links.map((link) => (
                    <Link key={link.href} href={link.href} className="drawer-link" onClick={close}>
                      <Icon name={link.icon} />
                      <span>{link.label}</span>
                      {link.label === "Notificações" && unreadNotifications > 0 && (
                        <span className="drawer-count">{unreadNotifications > 99 ? "99+" : unreadNotifications}</span>
                      )}
                    </Link>
                  ))}
                </nav>
              </section>
            ))}

            <div className="drawer-install">
              <PwaInstallButton />
            </div>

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
