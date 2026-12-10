"use client";
import Image from "next/image";
import Link from "next/link";
import { Compass, Home, MessageCircle, Plus, UserRound } from "lucide-react";

type Viewer = { applicationId: string; stageName: string; photoUrl: string } | null;
type Props = { viewer: Viewer; unreadMessages: number; path: string };

export default function BottomNav({ viewer, unreadMessages, path }: Props) {
  const items = [
    { href: "/comunidade", label: "Início", Icon: Home },
    { href: "/explorar", label: "Explorar", Icon: Compass },
    { href: viewer ? "/comunidade?composer=1" : "/artista", label: "Publicar", Icon: Plus, create: true },
    { href: "/mensagens", label: "Mensagens", Icon: MessageCircle },
    { href: viewer ? "/perfil/" + viewer.applicationId : "/artista", label: "Perfil", Icon: UserRound },
  ];
  return <nav className="cl-mobile-nav" aria-label="Navegação principal">
    {items.map(item => {
      const active = !item.create && path.startsWith(item.href.split("?")[0]);
      return <Link key={item.label} href={item.href}
        className={(active ? "active" : "") + (item.create ? " cl-mobile-create" : "")}
        aria-current={active ? "page" : undefined}
        aria-label={item.label}>
        <span className="cl-nav-icon" aria-hidden="true">
          {item.label === "Perfil" && viewer?.photoUrl
            ? <Image src={viewer.photoUrl} alt="" width={24} height={24} unoptimized />
            : <item.Icon size={item.create ? 24 : 21} strokeWidth={item.create ? 2.6 : 2} />}
        </span>
        <small>{item.label}</small>
        {item.label === "Mensagens" && unreadMessages > 0 && <i className="cl-nav-count">{unreadMessages > 99 ? "99+" : unreadMessages}</i>}
      </Link>;
    })}
  </nav>;
}
