import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/security/admin-session";

export const dynamic = "force-dynamic";

export default async function AdminIdentityPage() {
  const admin = await getAdminSession();
  if (!admin) redirect("/admin/publicar");
  const ownerRole = admin.id === "root" || ["owner", "platform_owner", "super_admin", "proprietario", "proprietário"].includes(admin.role.toLowerCase());
  return <main className="admin-publish-page">
    <Link className="admin-back-link" href="/admin/publicar">← Voltar ao centro de administração</Link>
    <div className="admin-publish-heading">
      <span className="section-kicker">IDENTIDADE ADMINISTRATIVA VERIFICADA</span>
      <h1>Conta de <em>controlo.</em></h1>
      <p>Esta página só é apresentada quando o servidor confirma uma sessão administrativa activa na base de dados.</p>
    </div>
    <section className="admin-publish-form">
      <p><strong>Estado:</strong> Sessão autenticada e activa</p>
      <p><strong>Identidade:</strong> {ownerRole ? "Proprietário principal reconhecido pelo registo interno" : "Administrador autenticado"}</p>
      <p><strong>ID interno:</strong> {admin.id}</p>
      <p><strong>Nome registado:</strong> {admin.displayName}</p>
      <p><strong>E-mail registado:</strong> {admin.email}</p>
      <p><strong>Função registada:</strong> {admin.role}</p>
      <p><strong>Permissões:</strong> {admin.permissions.includes("*") ? "Acesso total" : admin.permissions.join(" · ") || "Sem permissões atribuídas"}</p>
      <p className="admin-security-note">{ownerRole ? "A função registada identifica esta conta como proprietária / administradora principal." : "A sessão é válida, mas a função registada não está identificada como proprietária. A propriedade não é presumida nem concedida pela interface."}</p>
    </section>
  </main>;
}
