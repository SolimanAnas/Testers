/* global self, caches, Request, Response */
const prefix = "soliman-beta-hub-offline-";
const cacheName = prefix + "v1";
const offline = "/offline.html";
const cacheable = new Set([offline, "/offline.css"]);
const publicRoutes = new Set(["/", "/diwan", "/neon-rail", "/number-clash"]);

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(cacheName).then((cache) =>
      cache.addAll(
        [...cacheable].map(
          (path) =>
            new Request(new URL(path, self.location.origin), {
              cache: "reload",
            }),
        ),
      ),
    ),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(prefix) && key !== cacheName)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.search || url.hash) return;

  // Only fixed offline assets may be read from CacheStorage. Never cache any
  // live page, API, email address, token, query-string visit, or response.
  if (cacheable.has(url.pathname)) {
    event.respondWith(
      caches
        .open(cacheName)
        .then((cache) => cache.match(url.pathname))
        .then((hit) => hit || fetch(request)),
    );
    return;
  }
  if (request.mode !== "navigate" || !publicRoutes.has(url.pathname)) return;
  event.respondWith(
    fetch(request).catch(
      async () =>
        (await (await caches.open(cacheName)).match(offline)) ||
        Response.error(),
    ),
  );
});
