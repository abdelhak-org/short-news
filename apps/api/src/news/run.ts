import { importerConfig } from "../config/env.ts";
import { ingest } from "./ingest.ts";
import { database } from "./store.ts";
import { openAI } from "./summarize.ts";

const { databaseUrl, apiKey, model, sources, limit, tokens } = importerConfig();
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
  if (report.failedItems || report.failedSources) process.exitCode = 1;
} finally {
  await db.close();
}
