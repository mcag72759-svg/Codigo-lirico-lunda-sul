"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toggleRepostAction } from "@/app/actions/social";

export function RepostButton({ postId, reposted, count, compact = false }: {
  postId: string;
  reposted: boolean;
  count: number;
  compact?: boolean;
}) {
  const router = useRouter();
  const [active, setActive] = useState(reposted);
  const [total, setTotal] = useState(count);
  const [pending, startTransition] = useTransition();

  function toggle() {
    if (pending) return;
    const next = !active;
    setActive(next);
    setTotal((value) => Math.max(0, value + (next ? 1 : -1)));
    startTransition(async () => {
      try {
        await toggleRepostAction(postId);
        router.refresh();
      } catch {
        setActive(!next);
        setTotal((value) => Math.max(0, value + (next ? -1 : 1)));
      }
    });
  }

  return (
    <button type="button" className={`repost-action${active ? " active" : ""}`} onClick={toggle} disabled={pending} aria-pressed={active}>
      <span aria-hidden="true">↻</span>
      <span>{compact ? "" : active ? "Repartilhado" : "Repostar"}</span>
      <span className="small">{total > 0 ? total : ""}</span>
    </button>
  );
}
