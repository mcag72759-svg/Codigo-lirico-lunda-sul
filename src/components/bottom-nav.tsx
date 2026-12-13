"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "@/components/icons";

type Props = { unreadMessages: number; profileHref: string };

const ITEMS = [
  { href: "/", label: "Início", icon: "home" as const, match: "/" },
  { href: "/pessoas", label: "Pessoas", icon: "users" as const, match: "/pessoas" },
  { href: "/#publicar", label: "Publicar", icon: "plus" as const, match: "/#publicar" },
  { href: "/mensagens", label: "Mensagens", icon: "message" as const, match: "/mensagens" },
  { href: "/perfil", label: "Perfil", icon: "user" as const, match: "/perfil" },
];

export function BottomNav({ unreadMessages, profileHref }: Props) {
  const pathname = usePathname();

  return (
    <nav className="bottom-nav" aria-label="Navegação principal">
      {ITEMS.map((item) => {
        const href = item.href === "/perfil" ? profileHref : item.href;
        const active = item.match === "/" ? pathname === "/" :
          item.match === "/#publicar" ? pathname === "/" :
          pathname.startsWith(item.match);
        const isCreate = item.label === "Publicar";
        return (
          <Link
            key={item.label}
            href={href}
            className={(active ? "active " : "") + (isCreate ? "nav-create" : "")}
            aria-current={active && !isCreate ? "page" : undefined}
            aria-label={item.label}
          >
            <span className="nav-icon">
              <Icon name={item.icon} size={22} />
              {item.label === "Mensagens" && unreadMessages > 0 && (
                <span className="badge">{unreadMessages > 99 ? "99+" : unreadMessages}</span>
              )}
            </span>
            <span className="nav-label">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
