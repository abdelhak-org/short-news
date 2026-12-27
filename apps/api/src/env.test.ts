import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import {
  importerConfig,
  loadEnv,
  scheduledConfig,
  serverConfig,
} from "./config/env.ts";
import { germanFeeds } from "./news/german-feeds.ts";
import { collect } from "./news/providers.ts";

test("mode files override defaults and runtime values win", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "short-news-env-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const root = pathToFileURL(`${dir}/`);
  assert.deepEqual(loadEnv({}, root), {});
  writeFileSync(
    join(dir, ".env"),
    "PORT=3001\nHOST=localhost\nNEWS_SOURCES='[]'",
  );
  writeFileSync(join(dir, ".env.development"), "PORT=3002");
  writeFileSync(join(dir, ".env.production"), "PORT=3003");
  assert.equal(loadEnv({}, root).PORT, "3002");
  assert.equal(loadEnv({ NODE_ENV: "production" }, root).PORT, "3003");
  const env = loadEnv({ NODE_ENV: "production", PORT: "4000" }, root);
  assert.equal(env.PORT, "4000");
  assert.equal(env.HOST, "localhost");
  assert.equal(env.NEWS_SOURCES, "[]");
});
test("archive server needs no credentials and rejects invalid settings", () => {
  assert.deepEqual(serverConfig({ DATABASE_URL: "" }), {
    host: "127.0.0.1",
    port: 3000,
    databaseUrl: undefined,
  });
  for (const PORT of ["65536", "1.5", "0", "abc"])
    assert.throws(() => serverConfig({ PORT }), /PORT/);
  assert.throws(() => serverConfig({ DATABASE_URL: "https://private.test" }), {
    message: "DATABASE_URL must be a PostgreSQL connection URL",
  });
  assert.throws(() => importerConfig({}), /DATABASE_URL/);
});
test("live startup requires database configuration and cannot fall back to samples", () => {
  for (const DATABASE_URL of [undefined, "", "  "])
    assert.throws(
      () => serverConfig({ DATABASE_URL }, true),
      /Missing DATABASE_URL/,
    );
  const DATABASE_URL = "postgresql://localhost/short_news";
  assert.equal(serverConfig({ DATABASE_URL }, true).databaseUrl, DATABASE_URL);
});
test("importer validates limits, sources and named provider tokens before importing", async () => {
  const source = {
    publisher: "Example",
    format: "json",
    url: "https://example.test/news",
    articleHosts: ["example.test"],
    topics: ["science"],
    rightsConfirmed: true,
    tokenEnv: "NEWS_TOKEN_TEST",
  };
  const env = {
    DATABASE_URL: "postgresql://localhost/test",
    OPENAI_API_KEY: "fake",
    OPENAI_MODEL: "test",
    NEWS_SUMMARY_LIMIT: "10",
    NEWS_SOURCES: JSON.stringify([source]),
    NEWS_TOKEN_TEST: "test-token",
  };
  for (const NEWS_SOURCES of [
    "invalid",
    "[]",
    "[null]",
    JSON.stringify([{ ...source, rightsConfirmed: false }]),
  ])
    assert.throws(
      () => importerConfig({ ...env, NEWS_SOURCES }),
      /NEWS_SOURCES/,
    );
  assert.throws(
    () => importerConfig({ ...env, NEWS_SUMMARY_LIMIT: "101" }),
    /NEWS_SUMMARY_LIMIT/,
  );
  assert.throws(
    () => importerConfig({ ...env, NEWS_TOKEN_TEST: "" }),
    /NEWS_TOKEN_TEST/,
  );
  const { sources, tokens } = importerConfig(env);
  await collect(
    sources[0],
    async (_, init) => {
      assert.equal(
        new Headers(init?.headers).get("Authorization"),
        "Bearer test-token",
      );
      return Response.json({ articles: [] });
    },
    tokens.get(source.tokenEnv),
  );
});

test("German RSS presets require explicit rights and preserve publisher restrictions", () => {
  const config = (entries: unknown[]) =>
    importerConfig({
      DATABASE_URL: "postgresql://localhost/test",
      OPENAI_API_KEY: "fake",
      OPENAI_MODEL: "test",
      NEWS_SUMMARY_LIMIT: "1",
      NEWS_SOURCES: JSON.stringify(entries),
    }).sources;
  assert.equal(germanFeeds.size, 15);
  for (const [feed, preset] of germanFeeds) {
    assert.equal(preset.rightsConfirmed, false);
    assert.throws(
      () => config([{ feed, rightsConfirmed: false }]),
      /NEWS_SOURCES/,
    );
    const [source] = config([{ feed, rightsConfirmed: true }]);
    assert.deepEqual(source, { ...preset, rightsConfirmed: true });
    assert.equal(preset.rightsConfirmed, false);
  }
  for (const entry of [
    { feed: "destatis" },
    { feed: "unknown", rightsConfirmed: true },
    { feed: "destatis", rightsConfirmed: true, articleHosts: ["other.test"] },
  ])
    assert.throws(() => config([entry]), /NEWS_SOURCES/);
  const sources = config([
    { feed: "tagesschau", rightsConfirmed: false },
    { feed: "destatis", rightsConfirmed: true },
    { feed: "golem", rightsConfirmed: true },
  ]);
  assert.equal(sources.length, 2);
  assert.deepEqual(sources[0].articleHosts, ["www.destatis.de"]);
  assert.deepEqual(sources[1].articleHosts, ["www.golem.de"]);
});

test("scheduled imports require a recurring allowance and approved sources", () => {
  const env = {
    DATABASE_URL: "postgresql://localhost/test",
    OPENAI_API_KEY: "fake",
    OPENAI_MODEL: "test",
    NEWS_SUMMARY_LIMIT: "10",
    NEWS_SOURCES: JSON.stringify([{ feed: "destatis", rightsConfirmed: true }]),
  };
  assert.equal(scheduledConfig(env), null);
  assert.equal(
    scheduledConfig({ ...env, NEWS_SCHEDULED_SUMMARY_LIMIT: "0" }),
    null,
  );
  const active = { ...env, NEWS_SCHEDULED_SUMMARY_LIMIT: "1" };
  assert.equal(scheduledConfig(active)?.limit, 1);
  assert.throws(
    () =>
      scheduledConfig({
        ...active,
        NEWS_SOURCES: JSON.stringify([
          { feed: "destatis", rightsConfirmed: false },
        ]),
      }),
    /no confirmed sources/,
  );
  assert.throws(
    () => scheduledConfig({ ...active, NEWS_SCHEDULED_SUMMARY_LIMIT: "11" }),
    /NEWS_SCHEDULED_SUMMARY_LIMIT/,
  );
});
