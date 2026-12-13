"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toggleFollowAction } from "@/app/actions/social";

export function ReelFollowButton({ userId, following }: { userId: string; following: boolean }) {
  const router = useRouter();
  const [active, setActive] = useState(following);
  const [pending, startTransition] = useTransition();

  function toggle() {
    if (pending) return;
    const next = !active;
    setActive(next);
    startTransition(async () => {
      try {
        await toggleFollowAction(userId);
        router.refresh();
      } catch {
        setActive(!next);
      }
    });
  }

  return (
    <button type="button" className={`reel-follow-button${active ? " is-following" : ""}`} onClick={toggle} disabled={pending} aria-pressed={active}>
      {active ? "A seguir" : "Seguir"}
    </button>
  );
}
