import assert from "node:assert/strict";
import { test } from "node:test";
import { feedSchema } from "@short-news/contracts";
import { archive } from "../../../shared/archive.ts";
import { cachedFeed } from "./news/feed-cache.ts";
import { memoryStore } from "./news/store.ts";
import { createServer } from "./server.ts";

test("health works without provider or database credentials", async (t) => {
  const app = createServer();
  t.after(() => app.close());
  const response = await app.inject({ url: "/health" });
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), { status: "ok" });
});

test("archive provides stable unique IDs", async (t) => {
  const app = createServer();
  t.after(() => app.close());
  const result = await app.inject({ url: "/archive" });
  assert.equal(result.statusCode, 200);
  const ids = result.json();
  assert.ok(ids.includes("webb-2022"));
  assert.equal(new Set(ids).size, ids.length);
});

test("feed preserves the Android wire format, topic filtering and failures", async (t) => {
  const store = memoryStore();
  const app = createServer(false, store);
  t.after(() => app.close());
  const response = await app.inject("/feed?topics=sports,science");
  assert.equal(response.statusCode, 200);
  const stories = feedSchema.parse(response.json());
  assert.deepEqual(
    stories,
    archive
      .filter((story) =>
        story.topics.some((topic) => topic === "sports" || topic === "science"),
      )
      .sort(
        (a, b) =>
          Date.parse(b.date) - Date.parse(a.date) || a.id.localeCompare(b.id),
      ),
  );
  assert.equal((await app.inject("/feed?topics=invalid")).statusCode, 400);
  store.list = async () => {
    throw new Error("offline");
  };
  assert.equal((await app.inject("/feed")).statusCode, 503);
});

test("feeds rank by publication, then latest import, without bumping duplicates", async (t) => {
  const store = memoryStore([]);
  const app = createServer(false, store);
  t.after(() => app.close());
  const first = { ...archive[0], id: "first" };
  const last = { ...first, id: "last", date: "2001-01-01T00:00:00Z" };
  const tied = { ...first, id: "tied" };
  await store.insert(first);
  await store.insert(tied);
  await store.insert(last);
  assert.equal(await store.insert(first), false);
  for (const path of ["/feed", `/feed?topics=${first.topics[0]}`]) {
    assert.deepEqual((await app.inject(path)).json(), [tied, first, last]);
  }
});

test("cursor pages keep topic and order when a newer story arrives", async (t) => {
  const store = memoryStore([]);
  const app = createServer(false, cachedFeed(store));
  t.after(() => app.close());
  for (let i = 0; i < 60; i++)
    await store.insert({ ...archive[0], id: `item-${i}`, topics: ["world"] });
  await store.insert({ ...archive[0], id: "other", topics: ["tech"] });
  const first = await app.inject("/feed?topics=world");
  const items = feedSchema.parse(first.json());
  assert.equal(items.length, 30);
  assert.equal(first.headers["x-next-cursor"], "item-30");
  await store.insert({ ...archive[0], id: "newer", topics: ["world"] });
  const second = await app.inject("/feed?topics=world&after=item-30");
  assert.equal(second.headers["x-next-cursor"], undefined);
  assert.deepEqual(
    [...items, ...feedSchema.parse(second.json())].map((s) => s.id),
    Array.from({ length: 60 }, (_, i) => `item-${59 - i}`),
  );
  assert.deepEqual(
    (await app.inject("/feed?topics=world&after=other")).json(),
    [],
  );
  assert.equal((await app.inject("/feed?after=bad%20cursor")).statusCode, 400);
});

test("story lookup works beyond page one and discovery excludes archive samples", async (t) => {
  const published = { ...archive[0], id: "published", sample: false };
  const store = memoryStore([published, ...archive]);
  const app = createServer(false, cachedFeed(store));
  t.after(() => app.close());
  for (let i = 0; i < 31; i++)
    await store.insert({
      ...published,
      id: `later-${i}`,
      date: "2030-01-01T00:00:00Z",
    });
  const ids = (await app.inject("/story-ids")).json();
  assert.equal(ids.length, 32);
  assert.equal(ids.at(-1), published.id);
  assert.deepEqual((await app.inject("/stories/published")).json(), published);
  assert.equal((await app.inject("/stories/missing")).statusCode, 404);
  assert.equal((await app.inject("/stories/invalid_id")).statusCode, 404);
});
