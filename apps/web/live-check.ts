import assert from "node:assert/strict";
import { requestFeed } from "@short-news/api-client";
import type { Topic } from "@short-news/contracts";
import { apiOrigin, siteOrigin } from "./lib/origins.ts";

async function compare(topics: Topic[]) {
  const direct = await requestFeed(
    apiOrigin,
    topics,
    AbortSignal.timeout(15000),
  );
  const web = await requestFeed(
    `${siteOrigin.origin}/api`,
    topics,
    AbortSignal.timeout(15000),
  );
  assert.ok(direct.length, "No published stories returned");
  assert.ok(
    direct.every((story) => !story.sample),
    "Archive samples detected",
  );
  assert.deepEqual(web, direct, "Web and API feeds differ");
  return direct;
}
const feed = await compare([]);
const covered = [...new Set(feed.flatMap((story) => story.topics))];
const selection = covered.slice(0, 2);
const filtered = await compare(selection);
const expected = feed.filter((story) =>
  story.topics.some((id) => selection.includes(id)),
);
// The narrower query can also find older stories outside the latest 30.
assert.deepEqual(filtered.slice(0, expected.length), expected);
assert.ok(
  filtered.every((story) => story.topics.some((id) => selection.includes(id))),
);
console.log(
  `Verified ${feed.length} stories. Newest publication: ${new Date(Math.max(...feed.map((story) => Date.parse(story.date)))).toISOString()}`,
);
console.log(`Topics in this feed: ${covered.join(", ")}`);
console.log(`Verified ${filtered.length} stories for ${selection.join(", ")}.`);
