import Link from "next/link";
import { startConversationAction } from "@/app/actions/messages";
import { ActionForm } from "@/components/action-form";
import { Avatar } from "@/components/avatar";
import { Icon } from "@/components/icons";
import { getStaffMember, requireUser } from "@/lib/auth/guards";
import { CONVERSATION_KINDS } from "@/lib/constants";
import { timeAgo } from "@/lib/format";
import { getConversations, type InboxTab } from "@/lib/queries/inbox";

const TABS: { id: InboxTab; label: string }[] = [
  { id: "entrada", label: "Caixa de entrada" },
  { id: "nao_lidas", label: "Não lidas" },
  { id: "negociacoes", label: "Negociações" },
];

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Mensagens",
  robots: { index: false, follow: false },
};

export default async function MensagensPage({
  searchParams,
}: {
  searchParams: Promise<{ aba?: string; q?: string }>;
}) {
  const user = await requireUser();
  if (await getStaffMember(user.id)) {
    return (
      <>
        <header className="inbox-heading">
          <div>
            <p className="eyebrow">Canal institucional</p>
            <h1>Comunicação do Código Lírico</h1>
          </div>
        </header>
        <section className="card stack">
          <h2>A equipa não recebe mensagens privadas</h2>
          <p className="muted">Para sinalizar uma publicação fora do âmbito musical, artístico ou cultural do Código Lírico Lunda Sul, abra a publicação, escolha Denunciar e seleccione “Fora do âmbito criativo”. O sinal chega à equipa como comunicação oficial do Código Lírico.</p>
        </section>
      </>
    );
  }
  const { aba = "entrada", q = "" } = await searchParams;
  const tab: InboxTab = aba === "nao_lidas" || aba === "negociacoes" ? aba : "entrada";
  const query = q.trim().slice(0, 80);
  const rows = await getConversations(user.id, tab, query);

  return (
    <>
      <header className="inbox-heading">
        <div>
          <p className="eyebrow">Liga-te à comunidade</p>
          <h1>Conversas</h1>
        </div>
        <details className="inbox-new-conversation">
          <summary className="icon-btn" aria-label="Nova conversa">＋</summary>
          <div className="card inbox-new-panel">
            <h2>Nova conversa</h2>
            <ActionForm action={startConversationAction} submitLabel="Abrir conversa" pendingLabel="A abrir…">
              <label className="field">
                <span>Nome de utilizador da pessoa</span>
                <input name="username" required minLength={3} maxLength={30} placeholder="ex.: nome_artista" />
              </label>
              <label className="field">
                <span>Tipo</span>
                <select name="kind" defaultValue="direta">
                  {CONVERSATION_KINDS.map((kind) => (
                    <option key={kind} value={kind}>{kind === "direta" ? "Conversa" : "Negociação"}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Assunto (para negociações)</span>
                <input name="subject" maxLength={140} placeholder="ex.: Concerto em Saurimo" />
              </label>
            </ActionForm>
          </div>
        </details>
      </header>

      <form action="/mensagens" method="get" className="inbox-search">
        <span aria-hidden="true"><Icon name="search" size={20} /></span>
        <input
          type="search"
          name="q"
          defaultValue={query}
          maxLength={80}
          placeholder="Pesquisar pessoas ou conversas…"
          aria-label="Pesquisar pessoas ou conversas"
        />
        <input type="hidden" name="aba" value={tab} />
        <button type="submit" aria-label="Pesquisar conversas">
          <Icon name="search" size={20} />
        </button>
      </form>

      <nav className="tabs inbox-tabs" aria-label="Caixas de mensagens">
        {TABS.map((item) => (
          <Link
            key={item.id}
            href={`/mensagens?aba=${item.id}${query ? "&q=" + encodeURIComponent(query) : ""}`}
            className={`tab${tab === item.id ? " active" : ""}`}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {rows.length === 0 && (
        <section className="card empty-feed">
          <h2>{query ? "Não encontrámos conversas" : "A tua caixa está vazia"}</h2>
          <p className="muted">
            {query ? "Experimenta outro nome, assunto ou palavra da conversa." : "Quando começares uma conversa, ela aparecerá aqui."}
          </p>
        </section>
      )}

      <ul className="list inbox-list">
        {rows.map((conversation) => (
          <li key={conversation.id}>
            <Link
              href={`/mensagens/${conversation.id}`}
              className={`list-item inbox-conversation${conversation.naoLidas > 0 ? " unread" : ""}`}
            >
              <Avatar
                src={conversation.avatarUrl}
                name={conversation.titulo ?? conversation.username ?? "Conversa"}
                size={50}
              />
              <div className="grow inbox-conversation-copy">
                <div className="row inbox-conversation-title">
                  <strong className="truncate">{conversation.titulo ?? "Conversa"}</strong>
                  {conversation.kind === "negociacao" && <span className="kind-badge">Negociação</span>}
                </div>
                <div className="muted small truncate">{conversation.ultima ?? "Sem mensagens ainda"}</div>
              </div>
              <div className="inbox-conversation-meta">
                <span className="small muted">{timeAgo(new Date(conversation.ultimaEm))}</span>
                {conversation.naoLidas > 0 && <span className="count">{conversation.naoLidas}</span>}
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
