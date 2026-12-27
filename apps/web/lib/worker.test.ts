import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";

const source = readFileSync(
  new URL("../pwa/worker.js", import.meta.url),
  "utf8",
);
const origin = "https://reader.example";
function worker(windows: number) {
  const listeners: Record<string, (event: unknown) => void> = {};
  const current = "short-news-shell-new";
  const old = "short-news-shell-old";
  const keys = new Set(["other", "short-news-shell-ancient", old, current]);
  runInNewContext(source, {
    URL,
    Response,
    CACHE: current,
    ASSETS: ["/offline", "/_next/static/new.js"],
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
      keys: async () => [...keys],
      delete: async (key: string) => keys.delete(key),
      match: async (path: string, { cacheName }: { cacheName: string }) => {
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
