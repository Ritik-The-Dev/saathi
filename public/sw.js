/*
 * Saathi service worker.
 *
 * Strategy: network first everywhere, with the cache as an offline fallback.
 * Saathi changes often, and a stale app that teaches an elderly person the wrong
 * button is worse than no app at all — so the network always wins when it can.
 */
const VERSION = "saathi-v1";
const SHELL = `${VERSION}-shell`;
const RUNTIME = `${VERSION}-runtime`;
const SHELL_URLS = ["/", "/manifest.webmanifest", "/icons/icon-192.png", "/icons/icon-512.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(SHELL);
      await Promise.all(
        SHELL_URLS.map(async (url) => {
          try {
            const res = await fetch(url, { cache: "reload" });
            if (res && res.ok) await cache.put(url, res.clone());
          } catch {
            /* offline during install: the runtime cache may still cover it */
          }
        }),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => !key.startsWith(VERSION)).map((key) => caches.delete(key)));
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});

/** Dev-server and server-function traffic must never be answered from cache. */
function bypass(url) {
  const path = url.pathname;
  return (
    path.startsWith("/@") ||
    path.startsWith("/node_modules/") ||
    path.startsWith("/__") ||
    path.startsWith("/_serverFn") ||
    path.includes("/@vite") ||
    url.search.includes("t=") ||
    url.search.includes("import")
  );
}

async function networkFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const fresh = await fetch(request);
    if (fresh && fresh.ok && fresh.type !== "opaque") cache.put(request, fresh.clone());
    return fresh;
  } catch (error) {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (request.mode === "navigate") {
      const shell = await caches.match("/");
      if (shell) return shell;
    }
    throw error;
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  if (cached) return cached;
  const fresh = await fetch(request);
  if (fresh && fresh.ok) cache.put(request, fresh.clone());
  return fresh;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;
  if (bypass(url)) return;
  // Range requests (audio/video) cannot be cached safely.
  if (request.headers.has("range")) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request, SHELL));
    return;
  }

  const destination = request.destination;
  if (destination === "image" || destination === "font" || url.pathname.startsWith("/icons/")) {
    event.respondWith(cacheFirst(request, RUNTIME));
    return;
  }

  event.respondWith(networkFirst(request, RUNTIME));
});
