import assert from "node:assert/strict";
import { test } from "node:test";
import { preferredLanguage } from "./locale.ts";

test("saved locale takes priority, then supported browser language by weight", () => {
  assert.equal(preferredLanguage("ar", "de"), "ar");
  assert.equal(preferredLanguage("unknown", "fr, en;q=0.4, de-AT;q=0.9"), "de");
  assert.equal(preferredLanguage(undefined, "AR-EG"), "ar");
  assert.equal(preferredLanguage(undefined, "fr,ar;q=0"), "en");
  assert.equal(preferredLanguage(), "en");
});
