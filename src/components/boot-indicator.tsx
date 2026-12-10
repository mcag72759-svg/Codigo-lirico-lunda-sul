"use client";

import { useEffect, useState } from "react";

type Phase = "visible" | "leaving" | "hidden";

export default function BootIndicator() {
  const [phase, setPhase] = useState<Phase>("visible");

  useEffect(() => {
    const leaveTimer = window.setTimeout(() => setPhase("leaving"), 650);
    const hideTimer = window.setTimeout(() => setPhase("hidden"), 980);
    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  if (phase === "hidden") return null;

  const stateClass = phase === "leaving" ? " is-leaving" : "";
  return (
    <>
      <div className={"cl-boot-progress" + stateClass} aria-hidden="true" />
      <div className={"cl-boot-status" + stateClass} role="status" aria-live="polite">
        <span className="cl-boot-mark">CL<span>.</span></span>
        <span>A preparar o Código Lírico</span>
        <span className="cl-boot-spinner" aria-hidden="true" />
      </div>
    </>
  );
}
