"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/icons";

type Item = { href: string; label: string; icon: IconName; match: string };

// Seis separadores, como pedido no desenho: início, vídeos, pessoas, ofertas, avisos e perfil.
const ITEMS: Item[] = [
  { href: "/", label: "Início", icon: "home", match: "/" },
  { href: "/videos", label: "Vídeos", icon: "play", match: "/videos" },
  { href: "/pessoas", label: "Pessoas", icon: "users", match: "/pessoas" },
  { href: "/oportunidades", label: "Ofertas", icon: "store", match: "/oportunidades" },
  { href: "/notificacoes", label: "Avisos", icon: "bell", match: "/notificacoes" },
  { href: "/perfil", label: "Perfil", icon: "user", match: "/perfil" },
];

type Props = { unread: number; profileHref: string };

export function BottomNav({ unread, profileHref }: Props) {
  const pathname = usePathname();

  return (
    <nav className="bottom-nav" aria-label="Navegação principal">
      {ITEMS.map((item) => {
        const href = item.href === "/perfil" ? profileHref : item.href;
        const active = item.match === "/" ? pathname === "/" : pathname.startsWith(item.match);
        return (
          <Link key={item.label} href={href} className={active ? "active" : undefined} aria-current={active ? "page" : undefined}>
            <span className="nav-icon">
              <Icon name={item.icon} size={22} />
              {item.icon === "bell" && unread > 0 && <span className="badge">{unread > 99 ? "99+" : unread}</span>}
            </span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
