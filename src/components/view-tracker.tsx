"use client";
import { useEffect, useRef } from "react";
import { recordViewAction } from "@/app/actions/posts";

// Regista uma visualização quando a publicação entra no ecrã (uma vez por carregamento).
export function ViewTracker({ postId }: { postId: string }) {
  const markerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = markerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        recordViewAction(postId).catch(() => undefined);
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [postId]);

  return <div ref={markerRef} className="view-marker" aria-hidden="true" />;
}
