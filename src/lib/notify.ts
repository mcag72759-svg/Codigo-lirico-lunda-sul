import "server-only";
import { getDb } from "@/db/client";
import { notifications } from "@/db/schema";
import type { NotificationKind } from "@/lib/constants";

// Não notifica a própria pessoa e limita o texto ao tamanho da coluna.
export async function notify(input: {
  recipientId: string;
  actorId: string;
  kind: NotificationKind;
  body: string;
  postId?: string | null;
  href?: string | null;
}): Promise<void> {
  if (input.recipientId === input.actorId) return;
  await getDb().insert(notifications).values({
    recipientId: input.recipientId,
    actorId: input.actorId,
    kind: input.kind,
    body: input.body.slice(0, 300),
    postId: input.postId ?? null,
    href: input.href ?? null,
  });
}
