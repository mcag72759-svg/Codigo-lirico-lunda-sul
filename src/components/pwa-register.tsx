"use client";

import { useEffect } from "react";

const WORKER_RELOAD_KEY = "clls-worker-controller-refresh-v8";

export function PwaRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    let cancelled = false;
    let timer: number | undefined;
    let reloaded = false;

    const onControllerChange = () => {
      if (cancelled || reloaded || !navigator.serviceWorker.controller) return;
      reloaded = true;
      try {
        // One controlled refresh makes an installed PWA discard an old app shell.
        window.sessionStorage.setItem(WORKER_RELOAD_KEY, "1");
      } catch {
        // Session storage may be disabled; the in-memory guard still prevents a loop.
      }
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);

    const registerAndUpdate = async () => {
      if (cancelled) return;
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
          // Bypass HTTP cache for the worker and its imports so installed PWAs see releases.
          updateViaCache: "none",
        });
        if (cancelled) return;

        // register() may reuse an old registration; explicitly check its script as well.
        await registration.update().catch(() => undefined);
        if (cancelled) return;

        if (registration.waiting && navigator.serviceWorker.controller) {
          registration.waiting.postMessage({ type: "SKIP_WAITING" });
        }
      } catch {
        // The website remains usable when service workers are unavailable.
      }
    };

    const registerAfterLoad = () => {
      timer = window.setTimeout(() => {
        void registerAndUpdate();
      }, 250);
    };

    if (document.readyState === "complete") {
      registerAfterLoad();
    } else {
      window.addEventListener("load", registerAfterLoad, { once: true });
    }

    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      void navigator.serviceWorker.getRegistration("/").then((registration) => {
        if (registration) return registration.update().catch(() => undefined);
      }).catch(() => undefined);
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      window.removeEventListener("load", registerAfterLoad);
      document.removeEventListener("visibilitychange", onVisible);
      navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, []);

  return null;
}
