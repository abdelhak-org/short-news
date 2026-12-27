import assert from "node:assert/strict";
import { test } from "node:test";
import { languages, topics } from "@short-news/contracts";
import { copy } from "./index.ts";

for (const locale of languages)
  test(`${locale} covers every message and topic`, () => {
    assert.deepEqual(
      Object.keys(copy[locale]).sort(),
      Object.keys(copy.en).sort(),
    );
    assert.deepEqual(
      Object.keys(copy[locale].topics).sort(),
      [...topics].sort(),
    );
    for (const value of [
      ...Object.values(copy[locale]),
      ...Object.values(copy[locale].topics),
    ]) {
      if (typeof value === "string") assert.ok(value.trim());
    }
  });
