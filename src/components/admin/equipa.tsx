import { createMiniAdminAction, grantStaffAction, revokeStaffAction, setSiteModeAction } from "@/app/actions/admin";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import {
  STAFF_PERMISSION_LABELS,
  STAFF_ROLES,
  STAFF_ROLE_LABELS,
  type StaffRole,
  type StaffPermission,
} from "@/lib/constants";
import { formatWhen } from "@/lib/format";
import { getAuditList, getStaffList } from "@/lib/queries/admin";
import { getSiteMode } from "@/lib/site-mode";

export async function AdminStaff({ currentUserId, availablePermissions, canCreateOwner }: { currentUserId: string; availablePermissions: StaffPermission[]; canCreateOwner: boolean }) {
  const team = await getStaffList();

  return (
    <section className="stack">
      <h2>Equipa</h2>
      <ul className="list">
        {team.map((member) => (
          <li key={member.userId} className="list-item">
            <div className="grow">
              <strong>{member.displayName}</strong> <span className="muted small">@{member.username}</span>
              <div className="small muted">
                {STAFF_ROLE_LABELS[member.role as StaffRole] ?? member.role}
                {member.grantedByName ? ` · atribuído por ${member.grantedByName}` : ""}
              </div>
              <div className="small muted">{(member.permissions as StaffPermission[]).map((p) => STAFF_PERMISSION_LABELS[p]).join(", ")}</div>
            </div>
            {member.role !== "proprietario" && member.userId !== currentUserId && (
              <form action={revokeStaffAction.bind(null, member.userId)}>
                <SubmitButton className="btn small danger">Retirar</SubmitButton>
              </form>
            )}
          </li>
        ))}
      </ul>

      <details className="card">
        <summary>Criar mini-administrador</summary>
        <div style={{ marginTop: 12 }}>
          <p className="small muted">Cria uma conta independente. A pessoa entra com o telemóvel ou e-mail e a palavra-passe inicial que definires. O nome de utilizador é gerado automaticamente.</p>
          <ActionForm action={createMiniAdminAction} submitLabel="Criar mini-administrador" pendingLabel="A criar conta…" resetOnSuccess>
            <label className="field">
              <span>Nome público</span>
              <input name="displayName" required minLength={2} maxLength={80} autoComplete="name" />
            </label>
            <label className="field">
              <span>Telemóvel ou e-mail para iniciar sessão</span>
              <input name="contact" required maxLength={120} autoComplete="off" placeholder="+244 9XX XXX XXX ou nome@email.com" />
            </label>
            <label className="field">
              <span>Palavra-passe inicial (mínimo 8 caracteres)</span>
              <input name="password" type="password" required minLength={8} maxLength={200} autoComplete="new-password" />
            </label>
            <fieldset className="field" style={{ border: 0, padding: 0 }}>
              <span>Permissões do mini-administrador</span>
              <div className="checks">
                {availablePermissions.map((permission) => (
                  <label key={permission} className="field inline">
                    <input type="checkbox" name="permissions" value={permission} />
                    <span>{STAFF_PERMISSION_LABELS[permission]}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="field">
              <span>Confirme a sua palavra-passe</span>
              <input name="confirmacao" type="password" autoComplete="current-password" required />
            </label>
          </ActionForm>
        </div>
      </details>

      <details className="card">
        <summary>Promover conta existente</summary>
        <div style={{ marginTop: 12 }}>
          <ActionForm action={grantStaffAction} submitLabel="Conceder" pendingLabel="A guardar…" resetOnSuccess>
            <label className="field">
              <span>Nome de utilizador</span>
              <input name="username" required minLength={3} maxLength={30} />
            </label>
            <label className="field">
              <span>Cargo</span>
              <select name="role" defaultValue="moderador">
                {STAFF_ROLES.filter((role) => canCreateOwner || role !== "proprietario").map((role) => (
                  <option key={role} value={role}>{STAFF_ROLE_LABELS[role]}</option>
                ))}
              </select>
            </label>
            <fieldset className="field" style={{ border: 0, padding: 0 }}>
              <span>Permissões (se nenhuma for marcada, usa as do cargo)</span>
              <div className="checks">
                {availablePermissions.map((permission) => (
                  <label key={permission} className="field inline">
                    <input type="checkbox" name="permissions" value={permission} />
                    <span>{STAFF_PERMISSION_LABELS[permission]}</span>
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="field">
              <span>Confirme com a sua palavra-passe</span>
              <input name="confirmacao" type="password" autoComplete="current-password" required />
            </label>
          </ActionForm>
        </div>
      </details>
    </section>
  );
}

export async function AdminAudit() {
  const entries = await getAuditList(150);

  return (
    <section className="table-wrap admin-table">
      <table>
        <thead>
          <tr><th>Quando</th><th>Quem</th><th>Ação</th><th>Alvo</th></tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.id}>
              <td className="small">{formatWhen(new Date(entry.createdAt))}</td>
              <td className="small">{entry.actorName ?? "Sistema"}</td>
              <td className="small">{entry.action}</td>
              <td className="small">
                {entry.targetType ?? "—"}
                {entry.details ? <div className="muted">{JSON.stringify(entry.details).slice(0, 120)}</div> : null}
              </td>
            </tr>
          ))}
          {entries.length === 0 && <tr><td colSpan={4} className="muted">Sem registos.</td></tr>}
        </tbody>
      </table>
    </section>
  );
}

export async function AdminSite() {
  const mode = await getSiteMode();

  return (
    <section className="card stack">
      <h2>Estado do site</h2>
      <p className="muted small">
        Atual: <strong>{mode === "manutencao" ? "Em manutenção" : "Ativo"}</strong>. Em manutenção, só a equipa
        consegue usar o site.
      </p>
      <ActionForm action={setSiteModeAction} submitLabel="Guardar estado" pendingLabel="A guardar…">
        <label className="field inline">
          <input type="radio" name="modo" value="ativo" defaultChecked={mode === "ativo"} />
          <span>Ativo</span>
        </label>
        <label className="field inline">
          <input type="radio" name="modo" value="manutencao" defaultChecked={mode === "manutencao"} />
          <span>Manutenção</span>
        </label>
        <label className="field">
          <span>Confirme com a sua palavra-passe</span>
          <input name="confirmacao" type="password" autoComplete="current-password" required />
        </label>
      </ActionForm>
    </section>
  );
}
