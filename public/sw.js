const CACHE_PREFIX = "clls-shell-";
const CACHE_NAME = CACHE_PREFIX + "v8";
const PRECACHE_URLS = ["/offline", "/icon.svg", "/icon-maskable.svg", "/manifest.webmanifest"];

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    void self.skipWaiting();
  }
});

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const tasks = [
      caches.keys().then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )),
      self.clients.claim(),
    ];

    // Start document requests while a cold service worker is booting.
    if (self.registration.navigationPreload) {
      tasks.push(self.registration.navigationPreload.enable().catch(() => undefined));
    }

    await Promise.all(tasks);
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Private pages and APIs must always be handled by the server and session.
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/administracao/") ||
    url.pathname === "/admin" ||
    url.pathname.startsWith("/admin/")
  ) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        // Reuse the browser's in-flight navigation request when preload is available.
        const preloaded = await event.preloadResponse;
        if (preloaded) return preloaded;
        // Let normal HTTP caching rules apply. Dynamic authenticated responses remain
        // private/no-store according to the server's response headers.
        return await fetch(new Request(request, { cache: "no-store" }));
      } catch {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match("/offline")) || Response.error();
      }
    })());
    return;
  }

  // Only cache versioned Next.js assets and the app icon. Never cache API,
  // RSC payloads, user uploads or authenticated data.
  const cacheable =
    url.pathname.startsWith("/_next/static/") ||
    request.destination === "font" ||
    url.pathname === "/icon.svg" ||
    url.pathname === "/icon-maskable.svg";

  if (!cacheable) return;

  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    if (cached) return cached;

    const response = await fetch(request);
    if (response.ok && response.type === "basic") {
      event.waitUntil(cache.put(request, response.clone()).catch(() => undefined));
    }
    return response;
  })());
});

// The browser may deliver a Web Push payload even while the app is closed.
// Sending push still requires a server-side Web Push provider and configured VAPID keys.
self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = { body: event.data ? event.data.text() : "" };
  }

  const title = typeof payload.title === "string" ? payload.title.slice(0, 80) : "Código Lírico";
  const body = typeof payload.body === "string" ? payload.body.slice(0, 220) : "Tens uma nova actualização.";
  const rawTarget = typeof payload.url === "string" ? payload.url : "/notificacoes";
  let target = "/notificacoes";
  try {
    const parsed = new URL(rawTarget, self.location.origin);
    if (parsed.origin === self.location.origin) target = parsed.pathname + parsed.search + parsed.hash;
  } catch {
    target = "/notificacoes";
  }

  event.waitUntil(self.registration.showNotification(title, {
    body,
    icon: "/icon.svg",
    badge: "/icon.svg",
    tag: typeof payload.tag === "string" ? payload.tag.slice(0, 80) : "clls-push",
    data: { url: target },
  }));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const rawTarget = event.notification.data && typeof event.notification.data.url === "string"
    ? event.notification.data.url
    : "/notificacoes";
  let target = "/notificacoes";
  try {
    const parsed = new URL(rawTarget, self.location.origin);
    if (parsed.origin === self.location.origin) target = parsed.pathname + parsed.search + parsed.hash;
  } catch {
    target = "/notificacoes";
  }

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (clients) => {
      for (const client of clients) {
        if ("focus" in client) {
          await client.focus();
          if ("navigate" in client) await client.navigate(target);
          return;
        }
      }
      if (self.clients.openWindow) await self.clients.openWindow(target);
    })
  );
});
