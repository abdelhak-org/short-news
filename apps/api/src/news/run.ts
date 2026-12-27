import { setTimeout as sleep } from "node:timers/promises";
import { importerConfig } from "../config/env.ts";
import { ingest } from "./ingest.ts";
import { database } from "./store.ts";
import { openAI } from "./summarize.ts";

async function batch() {
  const { databaseUrl, apiKey, model, sources, limit, tokens } =
    importerConfig();
  const db = database(databaseUrl);
  try {
    const report = await ingest(
      sources,
      db.store,
      openAI(apiKey, model),
      limit,
      fetch,
      tokens,
    );
    console.log(report);
    return !report.failedItems && !report.failedSources;
  } finally {
    await db.close();
  }
}

const watch = process.argv.includes("--watch");
while (true) {
  const ok = await batch();
  if (!watch) {
    if (!ok) process.exitCode = 1;
    break;
  }
  await sleep(15 * 60 * 1000);
}
