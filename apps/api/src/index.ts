import { serverConfig } from "./config/env.ts";
import { cachedFeed } from "./news/feed-cache.ts";
import { database } from "./news/store.ts";
import { createServer } from "./server.ts";

const { host, port, databaseUrl } = serverConfig(
  undefined,
  process.argv.includes("--live"),
);
const db = databaseUrl ? database(databaseUrl) : undefined;
const app = createServer(true, db ? cachedFeed(db.store) : undefined);
if (db)
  app.addHook("onClose", async () => {
    await db.close();
  });
await app.listen({ host, port });
