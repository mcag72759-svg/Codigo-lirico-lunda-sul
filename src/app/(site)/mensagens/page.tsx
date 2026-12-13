import Link from "next/link";
import { startConversationAction } from "@/app/actions/messages";
import { ActionForm } from "@/components/action-form";
import { requireUser } from "@/lib/auth/guards";
import { CONVERSATION_KINDS } from "@/lib/constants";
import { timeAgo } from "@/lib/format";
import { getConversations, type InboxTab } from "@/lib/queries/inbox";

const TABS: { id: InboxTab; label: string }[] = [
  { id: "entrada", label: "Caixa de entrada" },
  { id: "nao_lidas", label: "Não lidas" },
  { id: "negociacoes", label: "Negociações" },
];

export default async function MensagensPage({ searchParams }: { searchParams: Promise<{ aba?: string }> }) {
  const user = await requireUser();
  const { aba = "entrada" } = await searchParams;
  const tab: InboxTab = aba === "nao_lidas" || aba === "negociacoes" ? aba : "entrada";
  const rows = await getConversations(user.id, tab);

  return (
    <>
      <h1>Mensagens</h1>

      <nav className="tabs" aria-label="Caixas de mensagens">
        {TABS.map((item) => (
          <Link key={item.id} href={`/mensagens?aba=${item.id}`} className={`tab${tab === item.id ? " active" : ""}`}>
            {item.label}
          </Link>
        ))}
      </nav>

      <details className="card">
        <summary>Nova conversa</summary>
        <div style={{ marginTop: 12 }}>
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

      {rows.length === 0 && <p className="empty">Sem conversas nesta caixa.</p>}
      <ul className="list">
        {rows.map((conversation) => (
          <li key={conversation.id}>
            <Link href={`/mensagens/${conversation.id}`} className={`list-item${conversation.naoLidas > 0 ? " unread" : ""}`}>
              <div className="grow">
                <div className="row" style={{ gap: 6 }}>
                  <strong className="truncate">{conversation.titulo ?? "Conversa"}</strong>
                  {conversation.kind === "negociacao" && <span className="kind-badge">Negociação</span>}
                </div>
                <div className="muted small truncate">{conversation.ultima ?? "Sem mensagens ainda"}</div>
              </div>
              <div className="small muted">{timeAgo(new Date(conversation.ultimaEm))}</div>
              {conversation.naoLidas > 0 && <span className="count">{conversation.naoLidas}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
