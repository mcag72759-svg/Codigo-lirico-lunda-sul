"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { logoutAction } from "@/app/actions/auth";
import { Avatar } from "@/components/avatar";
import { Icon, type IconName } from "@/components/icons";

type Props = { displayName: string; username: string; avatarUrl: string | null; isStaff: boolean };

const LINKS: { href: string; label: string; icon: IconName }[] = [
  { href: "/painel", label: "Painel do criador", icon: "chart" },
  { href: "/guardados", label: "Guardados", icon: "bookmark" },
  { href: "/pesquisa", label: "Pesquisar", icon: "search" },
  { href: "/definicoes", label: "Definições e privacidade", icon: "settings" },
  { href: "/ajuda", label: "Ajuda e regras", icon: "help" },
];

export function DrawerMenu({ displayName, username, avatarUrl, isStaff }: Props) {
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
      <button type="button" className="icon-btn" aria-label="Abrir menu" aria-expanded={open} onClick={() => setOpen(true)}>
        <Icon name="menu" />
      </button>

      {open && (
        <div className="drawer-root" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="drawer-scrim" aria-label="Fechar menu" onClick={close} />
          <aside className="drawer">
            <div className="drawer-head">
              <button type="button" className="icon-btn" aria-label="Fechar" onClick={close}>
                <Icon name="x" />
              </button>
            </div>

            <Link href={`/perfil/${username}`} className="drawer-profile" onClick={close}>
              <Avatar src={avatarUrl} name={displayName} size={48} />
              <span>
                <strong>{displayName}</strong>
                <small>@{username}</small>
              </span>
            </Link>

            <nav className="drawer-nav">
              {LINKS.map((link) => (
                <Link key={link.href} href={link.href} className="drawer-link" onClick={close}>
                  <Icon name={link.icon} /> {link.label}
                </Link>
              ))}
              {isStaff && (
                <Link href="/admin" className="drawer-link" onClick={close}>
                  <Icon name="shield" /> Administração
                </Link>
              )}
            </nav>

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
