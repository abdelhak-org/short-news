// Discover the deployed reader's chunks from the exact HTML saved for offline use.
async function installReader() {
  const cache = await caches.open(CACHE);
  const reload = (url) => new Request(url, { cache: "reload" });
  try {
    await cache.addAll(ASSETS.map(reload));
    const page = await cache.match("/offline");
    const html = await page.text();
    const chunks = new Set();
    for (const [, path] of html.matchAll(
      /(?:src|href)="(\/_next\/static\/[^"?#]+\.(?:js|css)(?:\?[^"]*)?)"/g,
    )) {
      const url = new URL(path.replaceAll("&amp;", "&"), self.location.origin);
      if (url.pathname.startsWith("/_next/static/")) chunks.add(url.href);
    }
    for (const ext of [".js", ".css"]) {
      if (![...chunks].some((url) => new URL(url).pathname.endsWith(ext)))
        throw Error("Missing offline reader assets");
    }
    await cache.addAll([...chunks].map(reload));
    // Font URLs in the built stylesheets are relative to the CSS chunk.
    const fonts = new Set();
    for (const chunk of chunks) {
      if (!new URL(chunk).pathname.endsWith(".css")) continue;
      const css = await (await cache.match(chunk)).text();
      for (const [, path] of css.matchAll(
        /url\(["']?([^"')]+\.woff2(?:\?[^"')]+)?)["']?\)/g,
      )) {
        const font = new URL(path, chunk);
        if (
          font.origin === self.location.origin &&
          font.pathname.startsWith("/_next/static/")
        )
          fonts.add(font.href);
      }
    }
    if (fonts.size) await cache.addAll([...fonts].map(reload));
  } catch (error) {
    await caches.delete(CACHE);
    throw error;
  }
}
self.addEventListener("install", (event) => {
  event.waitUntil(installReader());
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
  } else if (path.startsWith("/_next/static/")) {
    event.respondWith(
      (async () => {
        const current = await caches.match(request, { cacheName: CACHE });
        if (current) return current;
        for (const key of await caches.keys()) {
          if (!key.startsWith("short-news-shell-") || key === CACHE) continue;
          const old = await caches.match(request, { cacheName: key });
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
