import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const source = readFileSync(
  new URL("../pwa/worker.js", import.meta.url),
  "utf8",
);
const origin = "https://reader.example";
function worker(windows: number, html = "", css = "") {
  const stored = new Set<string>();
  const listeners: Record<string, (event: unknown) => void> = {};
  const current = "short-news-shell-new";
  const old = "short-news-shell-old";
  const keys = new Set(["other", "short-news-shell-ancient", old, current]);
  runInNewContext(source, {
    URL,
    Response,
    Request: class {
      url: string;
      constructor(url: string) {
        this.url = url;
      }
    },
    CACHE: current,
    ASSETS: ["/offline"],
    self: {
      location: { origin },
      clients: { matchAll: async () => Array(windows), claim: async () => {} },
      addEventListener: (name: string, fn: (event: unknown) => void) => {
        listeners[name] = fn;
      },
    },
    fetch: async () => {
      throw Error("offline");
    },
    caches: {
      open: async () => ({
        addAll: async (requests: Request[]) => {
          for (const request of requests) stored.add(request.url);
        },
        match: async (url: string) =>
          new Response(url === "/offline" ? html : css),
      }),
      keys: async () => [...keys],
      delete: async (key: string) => keys.delete(key),
      match: async (
        input: string | Request,
        { cacheName }: { cacheName: string },
      ) => {
        if (
          typeof input !== "string" &&
          cacheName === current &&
          stored.has(input.url)
        )
          return "new chunk";
        const path =
          typeof input === "string" ? input : new URL(input.url).pathname;
        if (cacheName === current && path === "/offline") return "reader";
        if (cacheName === old && path === "/_next/static/old.js")
          return "old chunk";
      },
    },
  });
  function dispatch(name: string, path = "", mode = "navigate", headers = {}) {
    let pending: Promise<unknown> | undefined;
    const capture = (promise: Promise<unknown>) => {
      pending = promise;
    };
    listeners[name]({
      request: {
        method: "GET",
        mode,
        url: new URL(path, origin).href,
        headers: new Headers(headers),
      },
      respondWith: capture,
      waitUntil: capture,
    });
    return pending;
  }
  return { keys, dispatch };
}
test("offline HTML only replaces app document navigations", async () => {
  const { dispatch } = worker(1);
  for (const path of ["/", "/de", "/ar/saved", "/en/explore/world"])
    assert.equal(await dispatch("fetch", path), "reader");
  for (const path of [
    "/api/feed",
    "/en?_rsc=1",
    "https://publisher.example/",
    "/invalid",
  ])
    assert.equal(dispatch("fetch", path), undefined);
  assert.equal(dispatch("fetch", "/de", "navigate", { rsc: "1" }), undefined);
  assert.equal(dispatch("fetch", "/de", "cors"), undefined);
});
test("updates preserve the previous shell for open tabs and leave unrelated caches alone", async () => {
  for (const windows of [0, 2]) {
    const { keys, dispatch } = worker(windows);
    await dispatch("activate");
    assert.deepEqual(
      [...keys],
      windows
        ? ["other", "short-news-shell-old", "short-news-shell-new"]
        : ["other", "short-news-shell-new"],
    );
    if (windows)
      assert.equal(
        await dispatch("fetch", "/_next/static/old.js", "cors"),
        "old chunk",
      );
  }
});

test("install caches deployed chunks with their query strings", async () => {
  const { dispatch } = worker(
    1,
    '<link href="/_next/static/app.css"><script src="/_next/static/app.js?dpl=abc"></script>',
  );
  await dispatch("install");
  for (const path of ["/_next/static/app.css", "/_next/static/app.js?dpl=abc"])
    assert.equal(await dispatch("fetch", path, "cors"), "new chunk");
});
test("an incomplete reader fails installation and preserves the old cache", async () => {
  const { dispatch, keys } = worker(
    1,
    '<script src="/_next/static/app.js"></script>',
  );
  await assert.rejects(
    Promise.resolve(dispatch("install")),
    /Missing offline reader assets/,
  );
  assert.ok(keys.has("short-news-shell-old"));
  assert.ok(!keys.has("short-news-shell-new"));
});

test("offline reader precaches only local fonts referenced by its CSS", async () => {
  const { dispatch } = worker(
    1,
    '<link href="/_next/static/chunks/site.css"><script src="/_next/static/app.js"></script>',
    'src:url(../media/arabic.woff2);src:url("https://external.example/_next/static/other.woff2")',
  );
  await dispatch("install");
  assert.equal(
    await dispatch("fetch", "/_next/static/media/arabic.woff2", "cors"),
    "new chunk",
  );
  assert.equal(
    dispatch(
      "fetch",
      "https://external.example/_next/static/other.woff2",
      "cors",
    ),
    undefined,
  );
});
