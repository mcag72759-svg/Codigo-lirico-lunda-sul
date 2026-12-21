"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/icons";

type Props = { profileHref: string; unreadMessages?: number };

const ITEMS = [
  { href: "/", label: "Início", icon: "home" as const, match: "/" },
  { href: "/pesquisa", label: "Pesquisar", icon: "search" as const, match: "/pesquisa" },
  { href: "/#publicar", label: "Publicar", icon: "plus" as const, match: "/#publicar" },
  { href: "/oportunidades", label: "Oportunidades", icon: "calendar" as const, match: "/oportunidades" },
  { href: "/perfil", label: "Perfil", icon: "user" as const, match: "/perfil" },
];

export function BottomNav({ profileHref }: Props) {
  const canPublish = profileHref !== "/entrar";
  const pathname = usePathname();

  return (
    <nav className="bottom-nav" aria-label="Navegação principal">
      {ITEMS.map((item) => {
        const href = item.href === "/perfil"
          ? profileHref
          : item.href === "/#publicar" && !canPublish
            ? "/entrar"
            : item.href;
        const active = item.match === "/"
          ? pathname === "/"
          : item.match === "/#publicar"
            ? false
            : pathname === item.match || pathname.startsWith(item.match + "/");
        return (
          <Link
            key={item.label}
            href={href}
            className={active ? "active" : ""}
            aria-current={active ? "page" : undefined}
            aria-label={item.label === "Pesquisar" ? "Pesquisar na navegação inferior" : item.label}
          >
            <span className="nav-icon">
              <Icon name={item.icon} size={22} />
            </span>
            <span className="nav-label">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
