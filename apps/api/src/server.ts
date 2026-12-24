import Fastify from "fastify";
import { archive, type Topic, topics } from "../../../shared/archive.ts";
import { memoryStore, type Store } from "./news/store.ts";

export function createServer(logger = false, store: Store = memoryStore()) {
  const app = Fastify({ logger });
  app.get("/health", async () => ({ status: "ok" }));
  app.get("/archive", async () => archive.map((story) => story.id));
  app.get<{ Querystring: { topics?: string } }>(
    "/feed",
    {
      schema: {
        querystring: {
          type: "object",
          properties: { topics: { type: "string", maxLength: 200 } },
        },
      },
    },
    async (req, reply) => {
      const selected = (req.query.topics?.split(",") ?? []) as Topic[];
      if (selected.some((topic) => !topics.includes(topic)))
        return reply.code(400).send({ error: "Unknown topic" });
      try {
        return await store.list(selected);
      } catch {
        return reply.code(503).send({ error: "Feed unavailable" });
      }
    },
  );
  return app;
}
