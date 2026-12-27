import assert from "node:assert/strict";
import { test } from "node:test";
import { archive } from "../../../shared/archive.ts";
import { matchingFeed, snapshot } from "./offline.ts";

const story = archive[0];
test("offline feed belongs to the exact interest set independent of order", () => {
  const data = snapshot([story], ["sports", "world"], 123);
  assert.deepEqual(matchingFeed(data, ["world", "sports"]), {
    feed: [story],
    at: 123,
  });
  assert.equal(matchingFeed(data, ["sports"]), undefined);
  assert.equal(
    matchingFeed({ ...data, feed: [story, story] }, ["world", "sports"]),
    undefined,
  );
  assert.equal(
    matchingFeed({ ...data, at: NaN }, ["world", "sports"]),
    undefined,
  );
  assert.equal(
    matchingFeed(snapshot([story], ["gaming"], 123), ["gaming"]),
    undefined,
  );
});
test("automatic offline storage defaults to labeled samples", () => {
  const feed = [{ ...story, sample: false }];
  assert.equal(snapshot(feed, ["sports"], 123), null);
  const stored = snapshot(feed, story.topics, 123, true);
  assert.equal(matchingFeed(stored, story.topics), undefined);
  assert.deepEqual(matchingFeed(stored, story.topics, true)?.feed, feed);
  assert.deepEqual(snapshot(feed, ["sports"], 123, true)?.feed, feed);
  assert.deepEqual(
    matchingFeed(snapshot([], ["sports"], 123), ["sports"])?.feed,
    [],
  );
});
