import { topicSchema } from "@short-news/contracts";
import Fastify from "fastify";
import { archive } from "../../../shared/archive.ts";
import { memoryStore, type Store } from "./news/store.ts";

const selectedTopics = topicSchema.array();

export function createServer(
  logger = false,
  store: Pick<Store, "list"> = memoryStore(),
) {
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
      const selected = selectedTopics.safeParse(
        req.query.topics?.split(",") ?? [],
      );
      if (!selected.success)
        return reply.code(400).send({ error: "Unknown topic" });
      try {
        return await store.list(selected.data);
      } catch {
        return reply.code(503).send({ error: "Feed unavailable" });
      }
    },
  );
  return app;
}
