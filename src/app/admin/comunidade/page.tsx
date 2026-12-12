"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";

type CommunityPost = {
  id: string; title: string; contentType: string; body: string; mediaUrl: string;
  mediaType: string; externalUrl: string; visibility: string; location: string; organizer: string;
  eventStartsAt: string | null; ticketPrice: string; ticketUrl: string;
  scheduledAt: string | null; createdAt: string; authorId: string;
  artist: string; municipality: string; status?: string;
};
type Report = {
  id: number; reporterId: string; targetType: string; targetId: string;
  reason: string; status: string; createdAt: string; reporter: string;
  targetBody?: string; parentPostId?: string;
};
type Warning = {
  id: string; artistId: string; reason: string; createdAt: string;
  artist: string; adminId: string | null;
};

const statusLabels: Record<string, string> = {
  approved: "Visível ao público",
  pending: "Estado antigo: pendente",
  rejected: "Retirada do público",
};

export default function CommunityModerationPage() {
  const [recentPosts, setRecentPosts] = useState<CommunityPost[]>([]);
  const [reports, setReports] = useState<Report[]>([]);
  const [warnings, setWarnings] = useState<Warning[]>([]);
  const [authorized, setAuthorized] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    const response = await fetch("/api/admin/community-moderation", {
      credentials: "same-origin", cache: "no-store",
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error ?? "Inicia sessão no painel administrativo.");
    setRecentPosts(data.recentPosts ?? []);
    setReports(data.reports ?? []);
    setWarnings(data.warnings ?? []);
    setAuthorized(true);
  }, []);

  useEffect(() => {
    let active = true;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carrega dados remotos da sessão administrativa após a montagem.
    load().catch((error) => {
      if (active) setMessage(error instanceof Error ? error.message : "Acesso não autorizado.");
    }).finally(() => {
      if (active) setLoaded(true);
    });
    return () => { active = false; };
  }, [load]);

  const visiblePosts = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    return recentPosts.filter((post) => {
      const matchesStatus = filter === "all" || post.status === filter;
      const haystack = [post.title, post.artist, post.body, post.contentType, post.municipality].join(" ").toLocaleLowerCase();
      return matchesStatus && (!normalized || haystack.includes(normalized));
    });
  }, [recentPosts, filter, query]);

  async function decide(type: "post" | "report", id: string, status: string) {
    setBusy(true);
    try {
      const response = await fetch("/api/admin/community-moderation", {
        method: "PATCH", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, id, status }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível guardar a decisão.");
      await load();
      setMessage(type === "post" ? "Estado da publicação actualizado." : "Estado da denúncia actualizado.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erro de moderação.");
    } finally { setBusy(false); }
  }

  async function warnArtist(post: CommunityPost) {
    const reason = window.prompt(
      "Motivo do aviso para " + post.artist + ". Regista a regra violada (por exemplo, pornografia, conteúdo sexual explícito ou conteúdo sem relação com a finalidade criativa):",
    );
    if (!reason?.trim()) return;
    setBusy(true);
    try {
      const response = await fetch("/api/admin/community-moderation", {
        method: "PATCH", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "warning", id: post.authorId, reason }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível emitir o aviso.");
      await load();
      setMessage("Aviso enviado ao artista e registado na auditoria.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erro ao emitir aviso.");
    } finally { setBusy(false); }
  }

  async function removeComment(id: string) {
    if (!window.confirm("Remover este comentário e as denúncias associadas?")) return;
    setBusy(true);
    try {
      const response = await fetch("/api/admin/community-moderation", {
        method: "DELETE", credentials: "same-origin",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ type: "comment", id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível remover o comentário.");
      await load();
      setMessage("Comentário removido e registado na auditoria.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erro ao remover comentário.");
    } finally { setBusy(false); }
  }

  async function removePost(id: string) {
    if (!window.confirm("Apagar permanentemente esta publicação e os comentários, reacções e visualizações associados?")) return;
    setBusy(true);
    try {
      const response = await fetch("/api/admin/community-moderation", {
        method: "DELETE", credentials: "same-origin",
        headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Não foi possível apagar a publicação.");
      await load();
      setMessage("Publicação removida.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Erro ao remover publicação.");
    } finally { setBusy(false); }
  }

  return (
    <main className="admin-publish-page">
      <Link className="admin-back-link" href="/admin/publicar">← Voltar ao centro de administração</Link>
      <div className="admin-publish-heading">
        <span className="section-kicker">CENTRO DE CONTROLO / SEGURANÇA DA COMUNIDADE</span>
        <h1>Vigilância <em>da comunidade.</em></h1>
        <p>As publicações dos artistas são publicadas imediatamente. A equipa acompanha o feed, responde a denúncias, emite avisos e retira conteúdos que violem as regras. Não existe aprovação prévia de publicações.</p>
      </div>

      {!loaded ? <p className="admin-security-note">A verificar sessão administrativa…</p> : !authorized ? (
        <div className="admin-publish-form">
          <h2>Sessão administrativa necessária</h2>
          <p className="admin-security-note">{message || "Inicia sessão no centro de administração."}</p>
          <Link className="button button-light" href="/admin/publicar">Entrar na administração ↗</Link>
        </div>
      ) : (
        <>
          <section className="admin-engagement-overview">
            <div><span>PUBLICAÇÕES MONITORIZADAS</span><strong>{recentPosts.length}</strong></div>
            <div><span>VISÍVEIS</span><strong>{recentPosts.filter((post) => post.status === "approved").length}</strong></div>
            <div><span>RETIRADAS</span><strong>{recentPosts.filter((post) => post.status === "rejected").length}</strong></div>
            <div><span>DENÚNCIAS PENDENTES</span><strong>{reports.length}</strong></div>
            <div><span>AVISOS REGISTADOS</span><strong>{warnings.length}</strong></div>
          </section>

          <section className="admin-publication-list">
            <div className="admin-list-heading">
              <h2>Publicações recentes</h2><span>{visiblePosts.length} resultados</span>
            </div>
            <div className="admin-form-row">
              <label>Pesquisar artista ou publicação
                <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nome, título, texto ou categoria…" />
              </label>
              <label>Estado
                <select value={filter} onChange={(event) => setFilter(event.target.value)}>
                  <option value="all">Todos os estados</option>
                  <option value="approved">Visíveis ao público</option>
                  <option value="rejected">Retiradas do público</option>
                  <option value="pending">Pendentes antigos</option>
                </select>
              </label>
            </div>
            {visiblePosts.length === 0 ? <p className="admin-security-note">Não há publicações para os filtros escolhidos.</p> : visiblePosts.map((post) => (
              <article className="admin-publication-item community-moderation-item" key={post.id}>
                <div>
                  <span>{post.contentType.toUpperCase()} · {statusLabels[post.status ?? "approved"] ?? post.status} · {post.visibility === "followers" ? "SEGUIDORES" : "PÚBLICO"} · {post.municipality}</span>
                  <h3>{post.title || post.artist}</h3>
                  <p>Por {post.artist} · {new Date(post.createdAt).toLocaleString("pt-AO")}</p>
                  {post.body && <p>{post.body}</p>}
                  {post.eventStartsAt && <p>{new Date(post.eventStartsAt).toLocaleString("pt-AO")} · {post.location} · {post.organizer}</p>}
                  {post.ticketPrice && <p>Bilhete: {post.ticketPrice}</p>}
                  {post.scheduledAt && <p>Agendamento: {new Date(post.scheduledAt).toLocaleString("pt-AO")}</p>}
                  {post.ticketUrl && <a className="download-link" href={post.ticketUrl} target="_blank" rel="noreferrer">Ver ligação de bilhetes ↗</a>}
                  {post.externalUrl && <a className="download-link" href={post.externalUrl} target="_blank" rel="noreferrer">Ver ligação externa ↗</a>}
                  {post.mediaUrl && <a className="download-link" href={post.mediaUrl} target="_blank" rel="noreferrer">Pré-visualizar anexo ↗</a>}
                </div>
                <div className="admin-item-actions">
                  <button className="admin-edit" type="button" disabled={busy} onClick={() => warnArtist(post)}>Emitir aviso</button>
                  {post.status === "approved" ? (
                    <button className="admin-delete" type="button" disabled={busy} onClick={() => decide("post", post.id, "rejected")}>Retirar do público</button>
                  ) : (
                    <button className="admin-edit" type="button" disabled={busy} onClick={() => decide("post", post.id, "approved")}>Voltar a publicar</button>
                  )}
                  <button className="admin-delete" type="button" disabled={busy} onClick={() => removePost(post.id)}>Apagar</button>
                </div>
              </article>
            ))}
          </section>

          <section className="admin-publication-list">
            <div className="admin-list-heading"><h2>Denúncias recebidas</h2><span>{reports.length} por tratar</span></div>
            {reports.length === 0 ? <p className="admin-security-note">Não há denúncias pendentes.</p> : reports.map((report) => (
              <article className="admin-publication-item community-moderation-item" key={report.id}>
                <div><span>{report.targetType.toUpperCase()} · {report.reporter} · {new Date(report.createdAt).toLocaleString("pt-AO")}</span><h3>{report.targetType === "comment" ? "Comentário denunciado" : "Alvo: " + report.targetId}</h3>{report.targetBody&&<p className="admin-reported-comment">{report.targetBody}</p>}{report.parentPostId&&<Link href={"/comunidade#"+report.parentPostId}>Abrir publicação original ↗</Link>}<p>{report.reason}</p></div>
                <div className="admin-item-actions">
                  {report.targetType === "comment" && <button className="admin-delete" type="button" disabled={busy} onClick={() => removeComment(report.targetId)}>Remover comentário</button>}
                  <button className="admin-edit" type="button" disabled={busy} onClick={() => decide("report", String(report.id), "reviewing")}>Em análise</button>
                  <button className="admin-edit" type="button" disabled={busy} onClick={() => decide("report", String(report.id), "resolved")}>Resolver</button>
                  <button className="admin-delete" type="button" disabled={busy} onClick={() => decide("report", String(report.id), "dismissed")}>Arquivar</button>
                </div>
              </article>
            ))}
          </section>

          <section className="admin-publication-list">
            <div className="admin-list-heading"><h2>Avisos enviados aos artistas</h2><span>{warnings.length} registos</span></div>
            {warnings.length === 0 ? <p className="admin-security-note">Ainda não foram emitidos avisos.</p> : warnings.map((warning) => (
              <article className="admin-publication-item" key={warning.id}>
                <div><span>{new Date(warning.createdAt).toLocaleString("pt-AO")}</span><h3>{warning.artist}</h3><p>{warning.reason}</p></div>
              </article>
            ))}
          </section>
        </>
      )}
      {message && <p className="admin-form-message" role="status">{message}</p>}
    </main>
  );
}
