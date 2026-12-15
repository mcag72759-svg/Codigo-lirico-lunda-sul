import Link from "next/link";
import { setPostStatusAction, resolveReportAction, removeUserAction, setUserStatusAction, verifyUserAction, warnUserAction } from "@/app/actions/admin";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { ACCOUNT_TYPE_LABELS, REPORT_REASON_LABELS, type AccountType, type ReportReason } from "@/lib/constants";
import { formatWhen, timeAgo } from "@/lib/format";
import { getReports, getWatchList, searchUsersAdmin } from "@/lib/queries/admin";
import { env } from "@/lib/env";

export async function AdminUsers({ q }: { q: string }) {
  const users = await searchUsersAdmin(q);

  return (
    <section className="stack">
      <form method="get" className="row">
        <input type="hidden" name="seccao" value="utilizadores" />
        <input name="q" defaultValue={q} placeholder="Nome ou utilizador" aria-label="Pesquisar utilizadores" style={{ flex: 1 }} />
        <button type="submit" className="btn small">Procurar</button>
      </form>

      <div className="table-wrap admin-table">
        <table>
          <thead>
            <tr><th>Nome</th><th>Estado</th><th>Contacto</th><th>Ações</th></tr>
          </thead>
          <tbody>
            {users.map((person) => (
              <tr key={person.id}>
                <td>
                  <strong>{person.displayName}</strong>
                  <div className="small muted">
                    @{person.username} · {ACCOUNT_TYPE_LABELS[person.accountType as AccountType] ?? person.accountType}
                  </div>
                  <div className="small muted">Entrou em {formatWhen(new Date(person.createdAt))}</div>
                </td>
                <td>
                  {person.status}
                  {person.suspendedUntil && <div className="small muted">até {formatWhen(new Date(person.suspendedUntil))}</div>}
                  {person.verified && <div className="small">✔ verificada</div>}
                </td>
                <td className="small">{person.contactKind}</td>
                <td>
                  <div className="admin-row">
                    {person.status === "suspenso" ? (
                      <form action={setUserStatusAction.bind(null, person.id, "reativar", 0)}>
                        <SubmitButton className="btn small">Reativar</SubmitButton>
                      </form>
                    ) : person.status === "ativo" ? (
                      <>
                        <form action={setUserStatusAction.bind(null, person.id, "suspender", 7)}>
                          <SubmitButton className="btn small danger">Suspender 7 dias</SubmitButton>
                        </form>
                        <form action={setUserStatusAction.bind(null, person.id, "suspender", 30)}>
                          <SubmitButton className="btn small danger">30 dias</SubmitButton>
                        </form>
                      </>
                    ) : null}
                    {person.status !== "removido" && (
                      <form action={verifyUserAction.bind(null, person.id, !person.verified)}>
                        <SubmitButton className="btn small">{person.verified ? "Retirar verificação" : "Verificar"}</SubmitButton>
                      </form>
                    )}
                  </div>
                  {person.status !== "removido" && (
                    <>
                      <details style={{ marginTop: 8 }}>
                        <summary className="small">Enviar aviso</summary>
                        <div style={{ marginTop: 8 }}>
                          <ActionForm action={warnUserAction} submitLabel="Enviar aviso" resetOnSuccess buttonClassName="btn small">
                            <input type="hidden" name="userId" value={person.id} />
                            <textarea name="reason" rows={2} maxLength={500} placeholder="Motivo do aviso" required />
                          </ActionForm>
                        </div>
                      </details>
                      <details style={{ marginTop: 8 }}>
                        <summary className="small danger">Remover conta e conteúdo</summary>
                        <div style={{ marginTop: 8 }}>
                          <p className="small muted">A conta perde o acesso, as sessões são terminadas e as publicações/comentários deixam de aparecer publicamente. A acção fica registada na auditoria.</p>
                          <ActionForm action={removeUserAction} submitLabel="Confirmar remoção" pendingLabel="A remover…" buttonClassName="btn small danger">
                            <input type="hidden" name="userId" value={person.id} />
                            <label className="field">
                              <span>Confirme com a sua palavra-passe</span>
                              <input name="confirmacao" type="password" autoComplete="current-password" required />
                            </label>
                          </ActionForm>
                        </div>
                      </details>
                    </>
                  )}
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr><td colSpan={4} className="muted">Nenhum utilizador encontrado.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export async function AdminWatch() {
  const items = await getWatchList();

  return (
    <section className="table-wrap admin-table">
      <table>
        <thead>
          <tr><th>Publicação</th><th>Denúncias</th><th>Colmeia</th><th>Estado</th><th>Ações</th></tr>
        </thead>
        <tbody>
          {items.map((post) => (
            <tr key={post.id}>
              <td>
                <Link href={`/publicacao/${post.id}`}>{post.title ?? (post.body.slice(0, 70) || post.kind)}</Link>
                <div className="small muted">@{post.authorUsername} · {timeAgo(post.createdAt)}</div>
              </td>
              <td>{post.denuncias}</td>
              <td>{post.sinalColmeia >= 50 ? "Possível duplicado" : "Sem sinal"}</td>
              <td>{post.status}</td>
              <td>
                <div className="admin-row">
                  {post.status !== "oculto" && (
                    <form action={setPostStatusAction.bind(null, post.id, "oculto")}>
                      <SubmitButton className="btn small">Ocultar</SubmitButton>
                    </form>
                  )}
                  {post.status !== "publicado" && (
                    <form action={setPostStatusAction.bind(null, post.id, "publicado")}>
                      <SubmitButton className="btn small">Repor</SubmitButton>
                    </form>
                  )}
                  {post.status !== "removido" && (
                    <form action={setPostStatusAction.bind(null, post.id, "removido")}>
                      <SubmitButton className="btn small danger">Remover</SubmitButton>
                    </form>
                  )}
                </div>
              </td>
            </tr>
          ))}
          {items.length === 0 && <tr><td colSpan={5} className="muted">Sem publicações recentes.</td></tr>}
        </tbody>
      </table>
    </section>
  );
}

export async function AdminReports({ fechadas }: { fechadas: boolean }) {
  const adminPath = env.adminPrivatePath() ?? "/";
  const statuses = fechadas ? ["resolvida", "rejeitada"] : ["aberta", "em_analise"];
  const reports = await getReports(statuses);

  return (
    <section className="stack">
      <nav className="tabs" aria-label="Estado das denúncias">
        <Link href={adminPath + "?seccao=denuncias"} className={`tab${fechadas ? "" : " active"}`}>Abertas</Link>
        <Link href={adminPath + "?seccao=denuncias&estado=fechadas"} className={`tab${fechadas ? " active" : ""}`}>Fechadas</Link>
      </nav>

      {reports.length === 0 && <p className="empty">Sem denúncias nesta lista.</p>}
      <ul className="list">
        {reports.map((report) => (
          <li key={report.id} className="card stack">
            <div className="row between">
              <strong>{REPORT_REASON_LABELS[report.reason as ReportReason] ?? report.reason}</strong>
              <span className="kind-badge">{report.status}</span>
            </div>
            <div className="small muted">
              Por {report.reporterName} · {timeAgo(report.createdAt)}
              {report.reportedName ? ` · Sobre ${report.reportedName}` : ""}
            </div>
            {report.reason === "fora_do_criativo" && <p className="small muted">Sinal encaminhado à equipa Código Lírico (comunicação institucional, não mensagem privada).</p>}
            {report.details && <p className="small">{report.details}</p>}
            {report.postId && (
              <p className="small">
                <Link href={`/publicacao/${report.postId}`}>
                  {report.postTitle ?? (report.postBody ?? "").slice(0, 80) ?? "Ver publicação"}
                </Link>{" "}
                <span className="muted">({report.postStatus})</span>
              </p>
            )}
            <div className="admin-row">
              {!fechadas && (
                <form action={resolveReportAction.bind(null, report.id, "em_analise")}>
                  <SubmitButton className="btn small">Em análise</SubmitButton>
                </form>
              )}
              {!fechadas && report.postId && (
                <form action={setPostStatusAction.bind(null, report.postId, "oculto")}>
                  <SubmitButton className="btn small danger">Ocultar publicação</SubmitButton>
                </form>
              )}
              {!fechadas && (
                <>
                  <form action={resolveReportAction.bind(null, report.id, "resolvida")}>
                    <SubmitButton className="btn small primary">Resolver</SubmitButton>
                  </form>
                  <form action={resolveReportAction.bind(null, report.id, "rejeitada")}>
                    <SubmitButton className="btn small">Rejeitar</SubmitButton>
                  </form>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
