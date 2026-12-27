import assert from "node:assert/strict";
import { test } from "node:test";
import { feedSchema, isStory } from "./index.ts";

const pair = ["Headline", "word ".repeat(40)];
const story = {
  id: "story-1",
  topics: ["world"],
  date: "2026-01-01",
  publisher: "Source",
  url: "https://example.test/news",
  text: { en: pair, de: pair, ar: pair },
};

test("stories allow new fields and require valid localized content and attribution", () => {
  assert.ok(isStory({ ...story, extra: true }));
  for (const change of [
    { text: { en: pair, de: pair } },
    { text: { ...story.text, ar: ["Headline", "too short"] } },
    { id: "bad id" },
    { topics: [] },
    { topics: ["unknown"] },
    { date: "invalid" },
    { publisher: " " },
    { url: "http://example.test" },
    { imageUrl: "file:///image" },
    { sample: "yes" },
  ])
    assert.equal(
      isStory({ ...story, ...change }),
      false,
      JSON.stringify(change),
    );
});
test("feed accepts zero to thirty unique stories", () => {
  const items = Array.from({ length: 31 }, (_, i) => ({
    ...story,
    id: String(i),
  }));
  assert.ok(feedSchema.safeParse([]).success);
  assert.ok(feedSchema.safeParse(items.slice(1)).success);
  assert.equal(feedSchema.safeParse(items).success, false);
  assert.equal(feedSchema.safeParse([story, story]).success, false);
});
