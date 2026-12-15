import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminReports, AdminUsers, AdminWatch } from "@/components/admin/pessoas";
import { AdminAudit, AdminSite, AdminStaff } from "@/components/admin/equipa";
import { AdminAlgorithms } from "@/components/admin/algoritmos";
import { can, getStaffMember, requireUser } from "@/lib/auth/guards";
import type { StaffPermission } from "@/lib/constants";
import { formatCount } from "@/lib/format";
import { getAdminOverview } from "@/lib/queries/admin";
import { env } from "@/lib/env";

type Section = { id: string; label: string; permission: StaffPermission | null };

const SECTIONS: Section[] = [
  { id: "visao", label: "Visão geral", permission: null },
  { id: "utilizadores", label: "Utilizadores", permission: "gerir_utilizadores" },
  { id: "vigilancia", label: "Vigilância", permission: "moderar_conteudo" },
  { id: "denuncias", label: "Denúncias", permission: "moderar_conteudo" },
  { id: "equipa", label: "Equipa", permission: "gerir_equipa" },
  { id: "auditoria", label: "Auditoria", permission: "ver_auditoria" },
  { id: "site", label: "Site", permission: "gerir_site" },
  { id: "algoritmos", label: "Algoritmos", permission: "ver_auditoria" },
];

type Params = { seccao?: string; q?: string; estado?: string };

export const metadata = { title: "Administração | Código Lírico" };

export default async function AdminPage({ searchParams }: { searchParams: Promise<Params> }) {
  const user = await requireUser();
  const member = await getStaffMember(user.id);
  if (!member) redirect(env.appUrl() + "/");

  const params = await searchParams;
  const adminPath = env.adminPrivatePath();
  if (!adminPath) redirect(env.appUrl() + "/");
  const adminBasePath = env.adminPrivateHost() ? "/admin" : adminPath;
  const visible = SECTIONS.filter((section) => section.permission === null || can(member, section.permission));
  const current = visible.find((section) => section.id === params.seccao) ?? visible[0];

  return (
    <>
      <section className="admin-console-intro">
        <div>
          <p className="admin-console-eyebrow">CENTRO DE CONTROLO · ÁREA ADMINISTRATIVA</p>
          <h1>Administração</h1>
          <p className="muted">Gestão central da plataforma, dos utilizadores, da moderação e da equipa.</p>
        </div>
        <span className="admin-console-private">Acesso privado</span>
      </section>

      <nav className="tabs admin-console-tabs" aria-label="Secções de administração">
        {visible.map((section) => (
          <Link key={section.id} href={adminBasePath + "?seccao=" + section.id} className={`tab${section.id === current.id ? " active" : ""}`}>
            {section.label}
          </Link>
        ))}
      </nav>

      {current.id === "visao" && <Overview />}
      {current.id === "utilizadores" && <AdminUsers q={params.q ?? ""} />}
      {current.id === "vigilancia" && <AdminWatch />}
      {current.id === "denuncias" && <AdminReports fechadas={params.estado === "fechadas"} />}
      {current.id === "equipa" && <AdminStaff currentUserId={user.id} availablePermissions={member.permissions as StaffPermission[]} canCreateOwner={member.role === "proprietario"} />}
      {current.id === "auditoria" && <AdminAudit />}
      {current.id === "site" && <AdminSite />}
      {current.id === "algoritmos" && <AdminAlgorithms />}
    </>
  );
}

async function Overview() {
  const overview = await getAdminOverview();
  const tiles: { label: string; value: number }[] = [
    { label: "Utilizadores ativos", value: overview.utilizadores },
    { label: "Suspensos", value: overview.suspensos },
    { label: "Publicações", value: overview.publicacoes },
    { label: "Ocultas", value: overview.ocultas },
    { label: "Denúncias abertas", value: overview.denunciasAbertas },
    { label: "Equipa", value: overview.equipa },
  ];

  return (
    <div className="stat-grid">
      {tiles.map((tile) => (
        <div key={tile.label} className="stat-tile">
          <strong>{formatCount(tile.value)}</strong>
          <span>{tile.label}</span>
        </div>
      ))}
    </div>
  );
}
