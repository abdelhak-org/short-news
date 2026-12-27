import assert from "node:assert/strict";
import { test } from "node:test";
import { archive, isStory } from "../../../shared/archive.ts";
import { ingest } from "./news/ingest.ts";
import { collect, type Source } from "./news/providers.ts";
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
