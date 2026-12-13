"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setFeedFeedbackAction } from "@/app/actions/social";

export function FeedFeedbackButton({ postId }: { postId: string }) {
  const router = useRouter();
  const [done, setDone] = useState(false);
  const [pending, startTransition] = useTransition();

  function submit() {
    if (done || pending) return;
    setDone(true);
    startTransition(async () => {
      try {
        await setFeedFeedbackAction(postId);
        router.refresh();
      } catch {
        setDone(false);
      }
    });
  }

  return (
    <button type="button" className="reel-feedback" onClick={submit} disabled={done || pending}>
      {done ? "Preferência guardada" : "Não me interessa"}
    </button>
  );
}
