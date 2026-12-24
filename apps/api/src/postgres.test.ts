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
  const store = postgresStore(sql);
  for (const s of archive) {
    assert.equal(await store.insert(s), true);
    assert.equal(await store.has(s.id), true);
    assert.equal(await store.insert(s), false);
  }
  assert.deepEqual(
    await store.list(["science", "sports"]),
    archive.filter((s) =>
      s.topics.some((t) => t === "science" || t === "sports"),
    ),
  );
  assert.equal((await store.list([])).length, archive.length);
});
