import assert from "node:assert/strict";
import { test } from "node:test";
import { FeedError, requestFeed, requestFeedPage } from "./index.ts";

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

test("next page requests preserve filters and reject repeated cursors", async (t) => {
  const seen: string[] = [];
  t.mock.method(globalThis, "fetch", async (url: string) => {
    seen.push(url);
    return Response.json([], {
      headers: seen.length > 1 ? { "X-Next-Cursor": "story-30" } : {},
    });
  });
  assert.deepEqual(
    await requestFeedPage("/api", ["tech", "ai"], undefined, "story-30"),
    { feed: [], next: null },
  );
  assert.equal(seen[0], "/api/feed?topics=tech,ai&after=story-30");
  await assert.rejects(
    requestFeedPage("/api", [], undefined, "story-30"),
    FeedError,
  );
});
