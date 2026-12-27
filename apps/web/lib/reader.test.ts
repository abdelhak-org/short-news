import assert from "node:assert/strict";
import { test } from "node:test";
import { archive } from "../../../shared/archive.ts";
import { createReader, restore } from "./reader.ts";

test("reader restores valid snapshots and canonicalizes interests", () => {
  const story = archive[0];
  assert.deepEqual(
    restore({
      dark: "true",
      interests: ["sports", "invalid", "sports", "world"],
      saved: [story, story, null, { ...story, url: "file:///x" }],
    }),
    { dark: false, interests: ["world", "sports"], saved: [story] },
  );
});
test("denied storage supports in-memory settings and bookmark toggling", async () => {
  const reader = createReader(async () => {
    throw Error("denied");
  });
  await reader.getState().hydrate();
  const { toggle, update, ready, failed } = reader.getState();
  assert.ok(ready && failed);
  update({ interests: ["sports"], dark: true });
  toggle(archive[0]);
  assert.deepEqual(reader.getState().saved, [archive[0]]);
  toggle(archive[0]);
  assert.deepEqual(reader.getState().saved, []);
  assert.equal(reader.getState().dark, true);
});
