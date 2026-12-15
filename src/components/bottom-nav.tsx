"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DrawerMenu } from "@/components/drawer-menu";
import { Icon } from "@/components/icons";

type Props = {
  unreadMessages: number;
  unreadNotifications: number;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  accountType: string;
};

const ITEMS = [
  { href: "/", label: "Início", icon: "home" as const, match: "/" },
  { href: "/reels", label: "Reels", icon: "play" as const, match: "/reels" },
  { href: "/pessoas", label: "Artistas", icon: "users" as const, match: "/pessoas" },
  { href: "/mensagens", label: "Mensagens", icon: "message" as const, match: "/mensagens" },
];

export function BottomNav({
  unreadMessages,
  unreadNotifications,
  username,
  displayName,
  avatarUrl,
  accountType,
}: Props) {
  const pathname = usePathname();

  return (
    <nav className="bottom-nav" aria-label="Navegação principal">
      {ITEMS.map((item) => {
        const active = item.match === "/" ? pathname === "/" : pathname.startsWith(item.match);
        return (
          <Link
            key={item.label}
            href={item.href}
            className={active ? "active" : ""}
            aria-current={active ? "page" : undefined}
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
      <DrawerMenu
        compact
        displayName={displayName}
        username={username}
        avatarUrl={avatarUrl}
        accountType={accountType}
        unreadNotifications={unreadNotifications}
      />
    </nav>
  );
}
