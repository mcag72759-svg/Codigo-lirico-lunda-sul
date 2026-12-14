"use client";

import { useEffect } from "react";

export function PwaRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const refreshWorker = async () => {
      const registration = await navigator.serviceWorker.register("/sw.js", {
        scope: "/",
        updateViaCache: "none",
      });
      // Verifica sempre o ficheiro de serviço na rede, para não manter a shell antiga instalada.
      await registration.update();
    };
    void refreshWorker().catch(() => {
      // A aplicação continua funcional mesmo quando o browser bloqueia service workers.
    });
  }, []);
  return null;
}
