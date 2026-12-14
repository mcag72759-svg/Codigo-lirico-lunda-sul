"use client";

import { useEffect } from "react";

export function PwaRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    let cancelled = false;
    let timer: number | undefined;

    const registerAfterLoad = () => {
      // Registration and update checks must never compete with the first screen.
      timer = window.setTimeout(() => {
        if (cancelled) return;
        void navigator.serviceWorker.register("/sw.js", {
          scope: "/",
          // Always check the worker entry file; imported worker scripts may use HTTP cache.
          updateViaCache: "imports",
        }).catch(() => {
          // The website remains usable when service workers are unavailable.
        });
      }, 900);
    };

    if (document.readyState === "complete") {
      registerAfterLoad();
    } else {
      window.addEventListener("load", registerAfterLoad, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("load", registerAfterLoad);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, []);

  return null;
}
