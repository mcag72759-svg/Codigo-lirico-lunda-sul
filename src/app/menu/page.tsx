import Link from "next/link";
import { getAdminSession } from "@/lib/security/admin-session";
import { hasAnyPermission } from "@/lib/security/permissions";

const groups = [
  { title: "Comunidade", items: [
    ["Início", "/comunidade", "Publicações e novidades da comunidade"],
    ["Descobrir artistas", "/explorar", "Encontrar criadores e iniciar conversas"],
    ["Mensagens", "/mensagens", "Conversas privadas e caixa de entrada"],
    ["Publicações guardadas", "/guardados", "A tua colecção privada, sincronizada entre dispositivos"],
    ["Notificações", "/notificacoes", "Avisos e actividade da tua conta"],
  ]},
  { title: "Cultura e criação", items: [
    ["Estúdio / perfil", "/artista", "Gerir o teu perfil e conteúdos"],
    ["Biblioteca", "/downloads", "Música e ficheiros disponíveis"],
    ["Temas e hashtags", "/hashtags", "Descoberta global por assunto"],
    ["Eventos", "/eventos", "Agenda e iniciativas culturais"],
    ["Oportunidades", "/oportunidades", "Chamadas, formação e parcerias"],
  ]},
  { title: "Conta e plataforma", items: [
    ["Área do proprietário e administração", "/admin/publicar", "Acesso privado para gestão, segurança, moderação e estatísticas"],
    ["Verificar identidade do proprietário", "/admin/identidade", "Confirmar a sessão administrativa e a função registada no servidor"],
    ["Termos de utilização", "/termos", "Regras da comunidade"],
    ["Privacidade", "/privacidade", "Informação sobre dados e privacidade"],
    ["Redes oficiais de MC AG EIGI", "/comunidade#redes-oficiais", "Consultar os nomes dos perfis oficiais do fundador"],
  ]},
];

export default async function MenuPage() {
  const admin=await getAdminSession();
  const canViewAdministration=hasAnyPermission(admin,["content.view","content.publish","content.manage","community.moderate","artists.view","artists.review","artists.manage","administrators.manage","site.manage"]);
  const visibleGroups=groups.map(group=>({
    ...group,
    items:group.items.filter(([,href])=>!href.startsWith("/admin")||canViewAdministration),
  })).filter(group=>group.items.length>0);

  return <main className="menu-page">
    <header className="menu-page-heading">
      <span className="social-eyebrow">CÓDIGO LÍRICO · NAVEGAÇÃO</span>
      <h1>Menu principal</h1>
      <p>Encontra cada área no seu lugar. A administração é privada e exige autenticação própria.</p>
    </header>
    <div className="menu-groups">
      {visibleGroups.map(group => <section className="menu-group" key={group.title}>
        <h2>{group.title}</h2>
        <div className="menu-items">
          {group.items.map(([title, href, description]) => <Link className={href==="/admin/publicar"?"menu-item menu-admin-item":"menu-item"} href={href} key={href}>
            <span className="menu-item-copy"><strong>{title}</strong><small>{description}</small></span>
            <span className="menu-item-arrow" aria-hidden="true">↗</span>
          </Link>)}
        </div>
      </section>)}
    </div>
    <footer className="menu-page-footer"><Link href="/comunidade">← Voltar ao início</Link><span>MC AG EIGI · Coração de prata</span></footer>
  </main>;
}
