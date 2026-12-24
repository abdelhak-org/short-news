import { serverConfig } from "./config/env.ts";
import { database } from "./news/store.ts";

async function checkDatabase() {
  const { databaseUrl } = serverConfig();
  if (!databaseUrl) {
    console.error("Set DATABASE_URL in the root .env to check PostgreSQL.");
    process.exitCode = 1;
    return;
  }
  const db = database(databaseUrl);
  try {
    await db.store.list([]);
    console.log("PostgreSQL connected. The stories query succeeded.");
  } finally {
    await db.close();
  }
}

checkDatabase().catch((error: unknown) => {
  const code = (error as { code?: string })?.code;
  const hints: Record<string, string> = {
    "42P01":
      "Apply apps/api/migrations/001_stories.sql to the target database.",
    "42501": "Check access to the short_news schema and stories table.",
    "28P01": "Check the database username and password.",
    ENOTFOUND: "Check the database hostname and network.",
    CONNECT_TIMEOUT: "Check the database host, port and network.",
  };
  // Driver messages may include credentials or connection details.
  console.error(
    "Database check failed.",
    hints[code ?? ""] ??
      "Check DATABASE_URL, network connectivity and TLS settings.",
  );
  process.exitCode = 1;
});
