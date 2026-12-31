import assert from "node:assert/strict";
import { test } from "node:test";
import { validateDeployment } from "./deployment.ts";

test("Vercel builds require both HTTPS origins", () => {
  const valid = {
    API_ORIGIN: "https://api.example.org",
    SITE_ORIGIN: "https://news.example.org/",
  };
  validateDeployment(valid);
  for (const key of Object.keys(valid)) {
    for (const value of [
      undefined,
      "invalid",
      "http://example.org",
      "https://localhost:3000",
      "https://127.0.0.1",
      "https://example.org/feed",
      "https://example.org?x=1",
      "https://user:password@example.org",
    ]) {
      assert.throws(
        () => validateDeployment({ ...valid, [key]: value }),
        new RegExp(key),
      );
    }
  }
});
