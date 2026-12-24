import assert from "node:assert/strict";
import { test } from "node:test";
import { createServer } from "./server.ts";

test("health works without provider or database credentials", async (t) => {
  const app = createServer();
  t.after(() => app.close());
  const response = await app.inject({ url: "/health" });
  assert.equal(response.statusCode, 200);
  assert.deepEqual(response.json(), { status: "ok" });
});

test("archive provides stable unique IDs", async (t) => {
  const app = createServer();
  t.after(() => app.close());
  const result = await app.inject({ url: "/archive" });
  assert.equal(result.statusCode, 200);
  const ids = result.json();
  assert.ok(ids.includes("webb-2022"));
  assert.equal(new Set(ids).size, ids.length);
});
