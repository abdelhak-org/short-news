import assert from "node:assert/strict";
import { test } from "node:test";
import { parsePosition, readingTime } from "./reading.ts";

test("reading time counts whitespace-separated words and rounds up", () => {
  assert.equal(readingTime("one  two\nthree", "en"), "5 sec");
  assert.equal(readingTime("news ".repeat(100), "en"), "30 sec");
  assert.equal(readingTime("news ".repeat(200), "en"), "1 min");
  assert.match(readingTime("خبر ".repeat(50), "ar"), /15|١٥/);
});
test("reading positions accept relative offsets and ignore corrupt storage", () => {
  const value = { id: "story", offset: -0.2 };
  assert.deepEqual(parsePosition(JSON.stringify(value)), value);
  for (const raw of [
    null,
    "invalid",
    "null",
    '{"id":"test","offset":3}',
    '{"offset":0}',
  ])
    assert.equal(parsePosition(raw), undefined);
});
