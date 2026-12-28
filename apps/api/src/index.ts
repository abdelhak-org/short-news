import { serverConfig } from "./config/env.ts";
import { cachedFeed } from "./news/feed-cache.ts";
import { database } from "./news/store.ts";
import { createServer } from "./server.ts";

const live = process.argv.includes("--live");
const { host, port, databaseUrl } = serverConfig(undefined, live);
const db = databaseUrl ? database(databaseUrl) : undefined;
const feed = db ? cachedFeed(db.store) : undefined;
// Keep the initial database connection outside the web proxy's timeout.
if (live && feed && db) {
  try {
    await feed.list([]);
  } catch {
    await db.close();
    throw Error("Live feed unavailable at startup. Run pnpm db:check.");
  }
}
const app = createServer(true, feed);
if (db)
  app.addHook("onClose", async () => {
    await db.close();
  });
await app.listen({ host, port });
