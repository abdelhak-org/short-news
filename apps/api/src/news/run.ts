import { setTimeout as sleep } from "node:timers/promises";
import {
  importerConfig,
  scheduledConfig,
  sourceConfig,
} from "../config/env.ts";
import { ingest } from "./ingest.ts";
import { publishScheduled } from "./scheduled.ts";
import { downloadFeeds } from "./snapshot.ts";
import { database } from "./store.ts";
import { openAI } from "./summarize.ts";

async function batch() {
  const scheduled = process.argv.includes("--scheduled");
  const config = scheduled ? scheduledConfig() : importerConfig();
  const inputs = config ?? sourceConfig();
  const feeds = scheduled
    ? await downloadFeeds(inputs.sources, inputs.tokens)
    : undefined;
  if (feeds) console.log("Feed collection", feeds.report);
  if (!config) return feeds?.report.failedSources === 0;
  const { databaseUrl, apiKey, model, sources, limit, tokens } = config;
  const db = database(databaseUrl);
  try {
    if (feeds) {
      const result = await publishScheduled(
        feeds.candidates,
        db.store,
        openAI(apiKey, model),
        limit,
      );
      console.log("Scheduled publication", result);
      return !feeds.report.failedSources;
    }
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
  const ok = await batch().catch((error: unknown) => {
    const failure = error as { cause?: { code?: string }; name?: string };
    console.error("News batch failed", failure.cause?.code ?? failure.name);
    return false;
  });
  if (!watch) {
    if (!ok) process.exitCode = 1;
    break;
  }
  await sleep(15 * 60 * 1000);
}
