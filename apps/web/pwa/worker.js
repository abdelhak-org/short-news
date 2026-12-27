// The production build prepends CACHE and ASSETS for this specific export.
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) =>
        cache.addAll(
          ASSETS.map((url) => new Request(url, { cache: "reload" })),
        ),
      ),
  );
});
self.addEventListener("message", (event) => {
  if (event.data === "activate") event.waitUntil(self.skipWaiting());
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // Open documents can still request chunks from their original build.
      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      });
      const previous = (await caches.keys()).filter(
        (key) => key.startsWith("short-news-shell-") && key !== CACHE,
      );
      for (const key of windows.length ? previous.slice(0, -1) : previous) {
        await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    request.headers.has("rsc") ||
    url.searchParams.has("_rsc")
  )
    return;
  const path = url.pathname;
  if (request.mode === "navigate") {
    if (
      path !== "/" &&
      path !== "/offline" &&
      !/^\/(en|ar|de)(\/(saved|settings|explore(\/[a-z]+)?))?\/?$/.test(path)
    )
      return;
    event.respondWith(
      (async () => {
        try {
          return await fetch(request);
        } catch {
          return (
            (await caches.match("/offline", { cacheName: CACHE })) ??
            Response.error()
          );
        }
      })(),
    );
  } else if (path.startsWith("/_next/static/") && !ASSETS.includes(path)) {
    event.respondWith(
      (async () => {
        for (const key of await caches.keys()) {
          if (!key.startsWith("short-news-shell-") || key === CACHE) continue;
          const old = await caches.match(path, { cacheName: key });
          if (old) return old;
        }
        return fetch(request);
      })(),
    );
  } else if (ASSETS.includes(path) && path !== "/offline") {
    event.respondWith(
      caches
        .match(path, { cacheName: CACHE })
        .then((cached) => cached ?? fetch(request)),
    );
  }
});
