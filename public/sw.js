const VERSION = "cl-pwa-v3";
const SHELL = VERSION + "-shell";
const STATIC = VERSION + "-static";
const DATA = VERSION + "-data";
const OFFLINE = "/offline.html";
const PUBLIC_DATA = ["/api/content", "/api/discovery"];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(SHELL)
      .then(cache => cache.add(OFFLINE))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(key => !key.startsWith(VERSION)).map(key => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", event => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin || request.headers.has("range")) return;

  if (url.pathname.startsWith("/api/") && !PUBLIC_DATA.includes(url.pathname)) return;

  if (PUBLIC_DATA.includes(url.pathname)) {
    event.respondWith(networkThenCache(request, DATA));
    return;
  }

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(cacheFirst(request, STATIC));
    return;
  }

  // Never cache authenticated HTML. When offline, show one self-contained
  // public fallback instead of replaying an old app shell or private page.
  if (request.mode === "navigate" && !url.pathname.startsWith("/admin")) {
    event.respondWith(
      fetch(request).catch(async () => {
        return await caches.match(OFFLINE) || new Response(
          "Sem ligação à internet. Tenta novamente quando a rede voltar.",
          { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } }
        );
      })
    );
  }
});

async function networkThenCache(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) await cache.put(request, response.clone());
    return response;
  } catch {
    const cached = await cache.match(request);
    return cached || new Response("[]", {
      status: 503,
      headers: { "Content-Type": "application/json; charset=utf-8" }
    });
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}
