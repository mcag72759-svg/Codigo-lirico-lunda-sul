"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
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
    label: "Início e publicações",
    links: [
      { href: "/", label: "Para ti", icon: "home" as const },
      { href: "/seguindo", label: "A seguir", icon: "users" as const },
      { href: "/?vista=recentes", label: "Recentes", icon: "calendar" as const },
      { href: "/#publicar", label: "Criar publicação", icon: "plus" as const },
    ],
  },
  {
    label: "Descobrir",
    links: [
      { href: "/artistas", label: "Artistas e criadores", icon: "users" as const },
      { href: "/historias", label: "Histórias", icon: "image" as const },
      { href: "/videos", label: "Vídeos", icon: "play" as const },
      { href: "/reels", label: "Reels", icon: "play" as const },
      { href: "/oportunidades", label: "Eventos e oportunidades", icon: "calendar" as const },
    ],
  },
  {
    label: "A minha actividade",
    links: [
      { href: "/perfil", label: "O meu perfil", icon: "user" as const },
      { href: "/mensagens", label: "Mensagens", icon: "message" as const },
      { href: "/notificacoes", label: "Notificações", icon: "bell" as const },
      { href: "/guardados", label: "Guardados", icon: "bookmark" as const },
    ],
  },
  {
    label: "Área do criador",
    links: [
      { href: "/painel", label: "Painel profissional", icon: "chart" as const },
      { href: "/estudio", label: "Estúdio do Criador", icon: "chart" as const },
    ],
  },
  {
    label: "Pesquisa e preferências",
    links: [
      { href: "/pesquisa", label: "Pesquisar", icon: "search" as const },
      { href: "/preferencias-feed", label: "Preferências do Início", icon: "settings" as const },
      { href: "/definicoes", label: "Definições e privacidade", icon: "settings" as const },
      { href: "/ajuda", label: "Ajuda e regras", icon: "help" as const },
    ],
  },
];

function isActivePath(pathname: string, search: string, href: string): boolean {
  if (href === "/") return pathname === "/" && (!search || search === "para-ti");
  if (href.startsWith("/?vista=")) return pathname === "/" && search === href.split("=")[1];
  if (href.includes("?") || href.includes("#")) return false;
  return pathname === href || pathname.startsWith(href + "/");
}

export function DrawerMenu({ displayName, username, avatarUrl, unreadNotifications }: Props) {
  const [open, setOpen] = useState(false);
  const [portalReady, setPortalReady] = useState(false);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setPortalReady(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        return;
      }
      if (event.key !== "Tab") return;

      const focusable = Array.from(
        panelRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((element) => element.offsetParent !== null);
      if (focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !panelRef.current?.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !panelRef.current?.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      returnFocusRef.current?.focus();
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
        onClick={() => {
          returnFocusRef.current = document.activeElement as HTMLElement;
          setOpen(true);
        }}
      >
        <Icon name="menu" />
      </button>

      {open && portalReady && createPortal(
        <div className="drawer-root" role="presentation">
          <button type="button" className="drawer-scrim" aria-label="Fechar menu" onClick={close} />
          <aside
            ref={panelRef}
            className="drawer"
            id="clls-main-menu"
            role="dialog"
            aria-modal="true"
            aria-labelledby="clls-menu-title"
          >
            <div className="drawer-head">
              <h2 id="clls-menu-title">Menu</h2>
              <button ref={closeRef} type="button" className="icon-btn" aria-label="Fechar menu" onClick={close}>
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
                <h3 className="drawer-group-title">{group.label}</h3>
                <nav className="drawer-nav" aria-label={group.label}>
                  <ul className="drawer-list">
                    {group.links.map((link) => {
                      const active = isActivePath(pathname, searchParams.get("vista") ?? "", link.href);
                      return (
                        <li key={link.href}>
                          <Link
                            href={link.href}
                            className={"drawer-link" + (active ? " active" : "")}
                            aria-current={active ? "page" : undefined}
                            onClick={close}
                          >
                            <Icon name={link.icon} />
                            <span>{link.label}</span>
                            {link.label === "Notificações" && unreadNotifications > 0 && (
                              <span className="drawer-count">{unreadNotifications > 99 ? "99+" : unreadNotifications}</span>
                            )}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </nav>
              </section>
            ))}

            <div className="drawer-install">
              <PwaInstallButton />
            </div>

            <div className="drawer-footer">
              <form action={logoutAction}>
                <button type="submit" className="drawer-link danger">
                  <Icon name="logout" /> Terminar sessão
                </button>
              </form>
            </div>
          </aside>
        </div>,
        document.body,
      )}
    </>
  );
}
