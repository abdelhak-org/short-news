import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import { archive, isStory } from "../../../shared/archive.ts";
import { ingest } from "./news/ingest.ts";
import { collect, type Source } from "./news/providers.ts";
import { publishScheduled } from "./news/scheduled.ts";
import { downloadFeeds } from "./news/snapshot.ts";
import { memoryStore } from "./news/store.ts";
import { openAI } from "./news/summarize.ts";
import { createServer } from "./server.ts";

const source: Source = {
  format: "rss",
  publisher: "IEA",
  topics: ["cars", "business"],
  url: "https://example.test/rss",
  articleHosts: ["www.iea.org"],
  rightsConfirmed: true,
};
const sample =
  archive.find((s) => s.id === "ev-2024") ?? assert.fail("Missing EV fixture");
test("each translation must have 40 to 70 words inclusive", () => {
  for (const lang of ["en", "de", "ar"]) {
    for (const count of [39, 40, 49, 70, 71]) {
      const text = { ...sample.text, [lang]: ["Title", "word ".repeat(count)] };
      assert.equal(isStory({ ...sample, text }), count >= 40 && count <= 70);
    }
  }
});
const body =
  "The International Energy Agency issued an outlook for the electric vehicle market in 2024. The agency forecast that global sales of electric cars would be around 17 million that year. This would represent more than one fifth of total car sales worldwide. In Europe the projected share of electric cars was about one quarter. The projection for the United States was about one in nine cars. The figures were projections, not confirmed sales results.";
const rss = `<rss><channel><item><link>${sample.url}?utm_source=test</link><pubDate>Tue, 23 Apr 2024 10:00:00 GMT</pubDate><description><![CDATA[<p>${body}</p>]]></description></item></channel></rss>`;
const load: typeof fetch = async (url) => {
  if (String(url).endsWith("bad")) return new Response(null, { status: 503 });
  if (String(url).endsWith("rss")) return new Response(rss);
  return Response.json({
    articles: [
      {
        url: sample.url,
        publishedAt: "2024-04-23T10:00:00Z",
        content: body,
        urlToImage: "https://images.test/ev.jpg",
      },
    ],
  });
};

test("provider failure, cross-format duplicate and replay preserve one summary and original attribution", async (t) => {
  const store = memoryStore([]);
  let calls = 0;
  const summarize = openAI("test", "test", async (_, options) => {
    calls++;
    const request = JSON.parse(String(options?.body));
    assert.equal(JSON.parse(request.input).body, body);
    assert.equal(request.text.format.strict, true);
    const text = Object.fromEntries(
      Object.entries(sample.text).map(([lang, [headline, summary]]) => [
        lang,
        { headline, summary },
      ]),
    );
    return Response.json({
      status: "completed",
      output: [
        {
          type: "message",
          content: [
            {
              type: "output_text",
              text: JSON.stringify({ ...text, sufficient: true }),
            },
          ],
        },
      ],
    });
  });
  const sources: Source[] = [
    { ...source, url: "https://example.test/bad" },
    source,
    { ...source, format: "json", url: "https://example.test/api" },
  ];
  const report = await ingest(sources, store, summarize, 5, load);
  assert.equal(report.failedSources, 1);
  assert.equal(report.inserted, 1);
  assert.equal(report.duplicates, 1);
  assert.equal(
    (await ingest(sources, store, summarize, 5, load)).duplicates,
    2,
  );
  assert.equal(calls, 1);
  const app = createServer(false, store);
  t.after(() => app.close());
  const [story] = (await app.inject("/feed?topics=world,cars")).json();
  assert.equal(story.publisher, "IEA");
  assert.equal(story.date, "2024-04-23T10:00:00.000Z");
  assert.equal(story.url, `${sample.url}?utm_source=test`);
  assert.equal(story.body, undefined);
  for (const fact of ["17 million", "2024", "one in nine"]) {
    assert.ok(body.includes(fact));
    assert.ok(story.text.en[1].includes(fact));
  }
  assert.match(story.text.en[1], /estimated/);
  assert.deepEqual((await app.inject("/feed?topics=gaming")).json(), []);
  assert.equal((await app.inject("/feed?topics=unknown")).statusCode, 400);
});
test("permissions, source quality and image host checks precede publication", async () => {
  await assert.rejects(collect({ ...source, rightsConfirmed: false }, load));
  await assert.rejects(
    collect(source, async () => new Response("<!DOCTYPE rss><rss/>")),
  );
  assert.deepEqual(
    await collect(
      source,
      async () => new Response(rss.replace(body, "too short")),
    ),
    [],
  );
  const json: Source = {
    ...source,
    format: "json",
    url: "https://example.test/api",
  };
  assert.equal((await collect(json, load))[0].imageUrl, undefined);
  assert.equal(
    (await collect({ ...json, imageHosts: ["images.test"] }, load))[0].imageUrl,
    "https://images.test/ev.jpg",
  );
  const store = memoryStore([]);
  const result = await ingest(
    [source],
    store,
    async () => ({ ...sample.text, ar: ["title", "short"] }),
    1,
    load,
  );
  assert.equal(result.skipped, 1);
  assert.deepEqual(await store.list([]), []);
});

test("scheduled collection deduplicates downloads and keeps the snapshot after an outage", async (t) => {
  const folder = await mkdtemp(join(tmpdir(), "news-fetch-"));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const dir = pathToFileURL(`${folder}/`);
  const { report } = await downloadFeeds(
    [source, source],
    new Map(),
    load,
    dir,
  );
  assert.deepEqual(report, {
    sources: 2,
    failedSources: 0,
    failed: [],
    articles: 1,
  });
  let attempts = 0;
  const retried = await downloadFeeds(
    [source],
    new Map(),
    async (url) =>
      ++attempts === 1 ? new Response(null, { status: 503 }) : load(url),
    dir,
  );
  assert.equal(attempts, 2);
  assert.equal(retried.report.failedSources, 0);
  const file = new URL("latest.json", dir);
  const first = await readFile(file, "utf8");
  assert.equal(JSON.parse(first).articles[0].body, body);
  const failed = await downloadFeeds(
    [{ ...source, url: "https://example.test/bad" }],
    new Map(),
    load,
    dir,
  );
  assert.equal(failed.report.failedSources, 1);
  assert.equal(await readFile(file, "utf8"), first);
  const partial = await downloadFeeds(
    [source, { ...source, url: "https://example.test/empty" }],
    new Map(),
    async (url) =>
      String(url) === source.url
        ? new Response(null, { status: 503 })
        : new Response("<rss><channel/></rss>"),
    dir,
  );
  assert.equal(partial.report.failedSources, 1);
  assert.equal(partial.report.articles, 1);
  assert.deepEqual(partial.candidates, []);
  assert.equal(JSON.parse(await readFile(file, "utf8")).articles[0].body, body);
});

test("quarter-hour limits survive restarts, skipped articles and failed database writes", async (t) => {
  const folder = await mkdtemp(join(tmpdir(), "news-schedule-"));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const file = join(folder, "history.sqlite");
  const [article] = await collect(source, load);
  const articles = [
    article,
    { ...article, id: "second" },
    { ...article, id: "third" },
  ];
  const store = memoryStore([]);
  let calls = 0;
  let at = 0;
  const run = () =>
    publishScheduled(
      articles,
      store,
      async (a) => {
        calls++;
        return a.id === article.id ? undefined : sample.text;
      },
      1,
      file,
      () => at,
    );
  assert.equal((await run()).skipped, 1);
  assert.equal((await run()).attempted, 0);
  assert.equal(calls, 1);
  at = 900000;
  const insert = store.insert;
  store.insert = async () => {
    throw Error("unavailable");
  };
  await assert.rejects(run(), /unavailable/);
  store.insert = insert;
  assert.equal((await run()).inserted, 1);
  assert.equal(calls, 2);
  assert.equal(await store.has("second"), true);
  at += 900000;
  assert.equal((await run()).inserted, 1);
  assert.equal(calls, 3);
});

test("scheduled publication retries a database timeout without repeating the paid call", async () => {
  const [article] = await collect(source, load);
  const store = memoryStore([]);
  const insert = store.insert;
  let writes = 0;
  store.insert = async (story) => {
    if (++writes === 1)
      throw new Error("database", { cause: { code: "CONNECT_TIMEOUT" } });
    return insert(story);
  };
  let calls = 0;
  const report = await publishScheduled(
    [article],
    store,
    async () => {
      calls++;
      return sample.text;
    },
    1,
    ":memory:",
  );
  assert.equal(report.inserted, 1);
  assert.equal(writes, 2);
  assert.equal(calls, 1);
});
