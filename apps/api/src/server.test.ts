import assert from "node:assert/strict";
import { test } from "node:test";
import { feedSchema } from "@short-news/contracts";
import { archive } from "../../../shared/archive.ts";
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

test("late imports lead the matching feed without changing publisher dates or bumping duplicates", async (t) => {
  const store = memoryStore([]);
  const app = createServer(false, store);
  t.after(() => app.close());
  const first = { ...archive[0], id: "first" };
  const last = { ...first, id: "last", date: "2001-01-01T00:00:00Z" };
  await store.insert(first);
  await store.insert(last);
  assert.equal(await store.insert(first), false);
  for (const path of ["/feed", `/feed?topics=${first.topics[0]}`]) {
    assert.deepEqual((await app.inject(path)).json(), [last, first]);
  }
});
