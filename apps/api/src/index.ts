import { serverConfig } from "./config/env.ts";
import { database } from "./news/store.ts";
import { createServer } from "./server.ts";

const { host, port, databaseUrl } = serverConfig();
const db = databaseUrl ? database(databaseUrl) : undefined;
const app = createServer(true, db?.store);
if (db)
  app.addHook("onClose", async () => {
    await db.close();
  });
await app.listen({ host, port });
