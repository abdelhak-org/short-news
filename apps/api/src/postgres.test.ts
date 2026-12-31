import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import postgres from "postgres";
import { archive } from "../../../shared/archive.ts";
import { postgresStore } from "./news/store.ts";

const port = process.env.TEST_POSTGRES_PORT;
test("migration, deduplication and topic filtering on disposable PostgreSQL", {
  skip: !port,
}, async (t) => {
  const sql = postgres({
    host: "127.0.0.1",
    port: Number(port),
    database: "short_news_test",
    username: "postgres",
    password: process.env.TEST_POSTGRES_PASSWORD,
    prepare: false,
  });
  t.after(async () => {
    await sql.end();
  });
  await sql.unsafe(
    await readFile(
      new URL("../migrations/001_stories.sql", import.meta.url),
      "utf8",
    ),
  );
  await sql.unsafe(
    await readFile(
      new URL(
        "../migrations/20261227201111_order_stories_by_import.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  const store = postgresStore(sql);
  for (const s of archive) {
    assert.equal(await store.insert(s), true);
    assert.equal(await store.has(s.id), true);
    assert.equal(await store.insert(s), false);
  }
  const newestFirst = [...archive].sort(
    (a, b) => Date.parse(b.date) - Date.parse(a.date),
  );
  assert.deepEqual(
    await store.list(["science", "sports"]),
    newestFirst.filter((s) =>
      s.topics.some((t) => t === "science" || t === "sports"),
    ),
  );
  assert.deepEqual(await store.list([]), newestFirst);
  await sql`UPDATE short_news.stories SET imported_at=NULL`;
  const late = { ...archive[0], id: "late", date: "2000-01-01T00:00:00Z" };
  await store.insert(late);
  assert.deepEqual(await store.list([]), [...newestFirst, late]);

  const tied = { ...newestFirst[0], id: "tied" };
  await store.insert(tied);
  assert.deepEqual(await store.list([]), [tied, ...newestFirst, late]);
  await sql`UPDATE short_news.stories SET imported_at=NULL WHERE id='tied'`;
  assert.deepEqual(await store.list([]), [
    newestFirst[0],
    tied,
    ...newestFirst.slice(1),
    late,
  ]);
});
