import Link from "next/link";
import { notFound } from "next/navigation";
import { sendMessageAction } from "@/app/actions/messages";
import { ActionForm } from "@/components/action-form";
import { MarkConversationRead } from "@/components/mark-read";
import { requireUser } from "@/lib/auth/guards";
import { formatWhen } from "@/lib/format";
import { getConversationForMember, getMessages } from "@/lib/queries/inbox";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const metadata = {
  title: "Conversa privada",
  robots: { index: false, follow: false },
};

export default async function ConversaPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const conversation = await getConversationForMember(id, user.id);
  if (!conversation) notFound();

  const messages = await getMessages(id);
  const names = conversation.others.map((other) => other.displayName).join(", ");
  const title = conversation.subject ?? (names || "Conversa");

  return (
    <>
      <MarkConversationRead conversationId={id} />

      <div className="row between">
        <h1 className="truncate" style={{ margin: 0 }}>{title}</h1>
        <Link href="/mensagens" className="small">Voltar</Link>
      </div>

      {conversation.kind === "negociacao" && (
        <p className="notice success">Conversa de negociação. Confirme os detalhes por escrito antes de avançar.</p>
      )}

      <div className="thread">
        {messages.length === 0 && <p className="empty">Comece a conversa.</p>}
        {messages.map((message) => (
          <div key={message.id} className={`bubble${message.senderId === user.id ? " mine" : ""}`}>
            {message.body}
            <time dateTime={new Date(message.createdAt).toISOString()}>{formatWhen(new Date(message.createdAt))}</time>
          </div>
        ))}
      </div>

      <ActionForm action={sendMessageAction.bind(null, id)} submitLabel="Enviar" resetOnSuccess buttonClassName="btn primary">
        <textarea name="body" rows={2} maxLength={2000} placeholder="Escreva uma mensagem…" aria-label="Mensagem" required />
      </ActionForm>
    </>
  );
}
