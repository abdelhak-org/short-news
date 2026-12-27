import assert from "node:assert/strict";
import { test } from "node:test";
import { FeedError, requestFeed } from "./index.ts";

test("browser and native requests preserve the feed URL and abort signal", async (t) => {
  const signal = new AbortController().signal;
  const calls: string[] = [];
  t.mock.method(
    globalThis,
    "fetch",
    async (url: string, options: RequestInit) => {
      calls.push(url);
      assert.equal(options.signal, signal);
      return Response.json([]);
    },
  );
  assert.deepEqual(await requestFeed("/api/", [], signal), []);
  await requestFeed("https://example.test", ["sports", "world"], signal);
  assert.deepEqual(calls, [
    "/api/feed",
    "https://example.test/feed?topics=sports,world",
  ]);
});
test("HTTP errors, invalid feeds and cancellation remain distinguishable", async (t) => {
  const replies = [
    new Response(null, { status: 503 }),
    Response.json([{}]),
    new Response("invalid"),
  ];
  const cancellation = new DOMException("Aborted", "AbortError");
  t.mock.method(globalThis, "fetch", async () => {
    const response = replies.shift();
    if (!response) throw cancellation;
    return response;
  });
  for (const status of [503, undefined, undefined]) {
    await assert.rejects(
      requestFeed("/api", []),
      (error) => error instanceof FeedError && error.status === status,
    );
  }
  await assert.rejects(
    requestFeed("/api", []),
    (error) => error === cancellation,
  );
});
