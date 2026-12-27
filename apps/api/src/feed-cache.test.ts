import assert from "node:assert/strict";
import { test } from "node:test";
import { cachedFeed } from "./news/feed-cache.ts";

test("public feed combines equivalent selections, isolates topics and expires", async () => {
  let time = 0;
  let calls = 0;
  const cache = cachedFeed(
    {
      async list() {
        calls++;
        return [];
      },
    },
    () => time,
  );
  await Promise.all([
    cache.list(["business", "health"]),
    cache.list(["health", "business", "health"]),
  ]);
  assert.equal(calls, 1);
  await cache.list(["health"]);
  assert.equal(calls, 2);
  time = 30000;
  await cache.list(["business", "health"]);
  assert.equal(calls, 3);
});
test("retry connection timeouts once and evict failed reads", async () => {
  let calls = 0;
  const cache = cachedFeed({
    async list() {
      calls++;
      if (calls <= 2)
        throw new Error("query", { cause: { code: "CONNECT_TIMEOUT" } });
      if (calls === 3) throw new Error("unavailable");
      return [];
    },
  });
  await assert.rejects(cache.list([]), /query/);
  assert.equal(calls, 2);
  await assert.rejects(cache.list([]), /unavailable/);
  assert.deepEqual(await cache.list([]), []);
  assert.equal(calls, 4);
});
