"use client";

import { useEffect } from "react";

export function PwaRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // A aplicação continua funcional mesmo quando o browser bloqueia service workers.
    });
  }, []);
  return null;
}
