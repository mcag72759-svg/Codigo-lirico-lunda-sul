"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { markConversationReadAction } from "@/app/actions/messages";
import { markNotificationsReadAction } from "@/app/actions/social";

// Marca as notificações como lidas ao abrir a página e atualiza o contador do menu.
export function MarkNotificationsRead({ pending }: { pending: number }) {
  const router = useRouter();

  useEffect(() => {
    if (pending === 0) return;
    markNotificationsReadAction().then(() => router.refresh()).catch(() => undefined);
  }, [pending, router]);

  return null;
}

export function MarkConversationRead({ conversationId }: { conversationId: string }) {
  useEffect(() => {
    markConversationReadAction(conversationId).catch(() => undefined);
  }, [conversationId]);

  return null;
}
