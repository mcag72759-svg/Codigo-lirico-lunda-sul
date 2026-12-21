import Link from "next/link";
import { Icon } from "@/components/icons";
import type { CurrentUser } from "@/lib/auth/session";

type Props = { user: CurrentUser | null };

export function DesktopSidebar({ user }: Props) {
  const profileHref = user ? `/perfil/${encodeURIComponent(user.username)}` : "/entrar";

  return (
    <aside className="desktop-sidebar" aria-label="Navegação lateral do Código Lírico">
      <p className="desktop-sidebar-eyebrow">EXPLORAR</p>
      <nav className="desktop-sidebar-nav" aria-label="Explorar">
        <Link href="/" className="desktop-sidebar-link">
          <Icon name="home" size={20} /><span>Início</span>
        </Link>
        <Link href="/artistas" className="desktop-sidebar-link">
          <Icon name="users" size={20} /><span>Artistas</span>
        </Link>
        <Link href="/pesquisa" className="desktop-sidebar-link">
          <Icon name="search" size={20} /><span>Pesquisar</span>
        </Link>
        <Link href="/oportunidades" className="desktop-sidebar-link">
          <Icon name="calendar" size={20} /><span>Oportunidades</span>
        </Link>
        <Link href="/eventos" className="desktop-sidebar-link">
          <Icon name="calendar" size={20} /><span>Eventos</span>
        </Link>
        <Link href="/historias" className="desktop-sidebar-link">
          <Icon name="image" size={20} /><span>Histórias</span>
        </Link>
        <Link href="/videos" className="desktop-sidebar-link">
          <Icon name="play" size={20} /><span>Vídeos</span>
        </Link>
        <Link href="/reels" className="desktop-sidebar-link">
          <Icon name="play" size={20} /><span>Reels</span>
        </Link>
      </nav>

      <p className="desktop-sidebar-eyebrow">A TUA ACTIVIDADE</p>
      <nav className="desktop-sidebar-nav" aria-label="A tua actividade">
        <Link href={profileHref} className="desktop-sidebar-link">
          <Icon name="user" size={20} /><span>Perfil</span>
        </Link>
        {user ? (
          <>
            <Link href="/mensagens" className="desktop-sidebar-link">
              <Icon name="message" size={20} /><span>Mensagens</span>
            </Link>
            <Link href="/notificacoes" className="desktop-sidebar-link">
              <Icon name="bell" size={20} /><span>Notificações</span>
            </Link>
            <Link href="/guardados" className="desktop-sidebar-link">
              <Icon name="bookmark" size={20} /><span>Guardados</span>
            </Link>
          </>
        ) : (
          <>
            <Link href="/entrar" className="desktop-sidebar-link">
              <Icon name="lock" size={20} /><span>Entrar</span>
            </Link>
            <Link href="/criar-conta" className="desktop-sidebar-link desktop-sidebar-primary">
              <Icon name="plus" size={20} /><span>Criar conta</span>
            </Link>
          </>
        )}
      </nav>
      <p className="desktop-sidebar-footnote">Música · Cultura · Oportunidades</p>
    </aside>
  );
}
