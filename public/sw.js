const CACHE_NAME = "banda-pwa-cache-v3";
const STATIC_ASSETS = [
  "/manifest.json",
  "/favicon.ico",
  "/icon.svg",
  "/pwa-192x192.png",
  "/pwa-512x512.png",
  "/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => Promise.allSettled(STATIC_ASSETS.map((asset) => cache.add(asset))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.map((key) => {
            if (key !== CACHE_NAME) {
              return caches.delete(key);
            }
            return Promise.resolve(false);
          }),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);

  if (url.origin !== self.location.origin) return;

  // Never intercept navigations, HTML documents, JS/CSS bundles, APIs, or TanStack server functions
  const accept = event.request.headers.get("accept") || "";
  if (
    event.request.mode === "navigate" ||
    accept.includes("text/html") ||
    url.pathname.startsWith("/api") ||
    url.pathname.startsWith("/_serverFn") ||
    url.pathname.startsWith("/src/") ||
    url.pathname.startsWith("/assets/") ||
    url.pathname.startsWith("/@") ||
    url.pathname.startsWith("/node_modules/") ||
    /\.(?:ts|tsx|js|mjs|css)(\?.*)?$/.test(url.pathname)
  ) {
    return;
  }

  // Cache static images/icons/fonts only
  const isCacheableMedia = /\.(?:png|jpg|jpeg|svg|webp|woff2|woff|ico)$/.test(url.pathname);
  if (!isCacheableMedia) return;

  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          if (!response || response.status !== 200 || response.type !== "basic") {
            return response;
          }
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
          return response;
        })
        .catch(() => new Response("", { status: 504, statusText: "Offline" }));
    }),
  );
});
