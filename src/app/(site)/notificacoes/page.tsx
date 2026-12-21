import Link from "next/link";
import { MarkNotificationsRead } from "@/components/mark-read";
import { requireUser } from "@/lib/auth/guards";
import { formatWhen, timeAgo } from "@/lib/format";
import { getNotifications } from "@/lib/queries/inbox";
import { NOTIFICATION_KINDS, type NotificationKind } from "@/lib/constants";

const KIND_LABELS: Record<NotificationKind, string> = {
  reacao: "Reação",
  comentario: "Comentário",
  resposta: "Resposta",
  seguidor: "Seguidor",
  mensagem: "Mensagem",
  aviso: "Aviso",
  oportunidade: "Oportunidade",
  sistema: "Sistema",
};

type Item = Awaited<ReturnType<typeof getNotifications>>[number];

export const metadata = {
  title: "Notificações",
  robots: { index: false, follow: false },
};

export default async function NotificacoesPage() {
  const user = await requireUser();
  const items = await getNotifications(user.id);
  const novas = items.filter((item) => !item.readAt);
  const anteriores = items.filter((item) => item.readAt);

  return (
    <>
      <MarkNotificationsRead pending={novas.length} />
      <h1>Notificações</h1>

      {items.length === 0 && <p className="empty">Ainda não tem notificações.</p>}
      {novas.length > 0 && <NotificationSection title="Novas" items={novas} />}
      {anteriores.length > 0 && <NotificationSection title="Anteriores" items={anteriores} />}
    </>
  );
}

function NotificationSection({ title, items }: { title: string; items: Item[] }) {
  return (
    <section className="stack">
      <h2>{title}</h2>
      <ul className="list">
        {items.map((item) => {
          const kind = (NOTIFICATION_KINDS as readonly string[]).includes(item.kind)
            ? KIND_LABELS[item.kind as NotificationKind]
            : item.kind;
          const sourceLabel = item.body.startsWith("Código Lírico:") ? "Código Lírico" : kind;
          const href = item.href ?? (item.postId ? `/publicacao/${item.postId}` : null);
          const content = (
            <>
              <div className="grow">
                <div>{item.body}</div>
                <div className="small muted">
                  {sourceLabel} · {timeAgo(new Date(item.createdAt))} · {formatWhen(new Date(item.createdAt))}
                </div>
              </div>
            </>
          );
          return (
            <li key={item.id}>
              {href ? (
                <Link href={href} className={`list-item${item.readAt ? "" : " unread"}`}>
                  {content}
                </Link>
              ) : (
                <div className={`list-item${item.readAt ? "" : " unread"}`}>{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
