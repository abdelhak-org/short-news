import { feedSize, storySchema, topicSchema } from "@short-news/contracts";
import Fastify from "fastify";
import { archive } from "../../../shared/archive.ts";
import { memoryStore, type Store } from "./news/store.ts";

const selectedTopics = topicSchema.array();

export function createServer(
  logger = false,
  store: Pick<Store, "list" | "get" | "recentIds"> = memoryStore(),
) {
  const app = Fastify({ logger });
  app.get("/health", async () => ({ status: "ok" }));
  app.get("/archive", async () => archive.map((story) => story.id));
  app.get("/story-ids", async (_req, reply) => {
    try {
      return await store.recentIds();
    } catch {
      return reply.code(503).send({ error: "Story list unavailable" });
    }
  });
  app.get<{ Params: { id: string } }>("/stories/:id", async (req, reply) => {
    const id = storySchema.shape.id.safeParse(req.params.id);
    if (!id.success) return reply.code(404).send({ error: "Unknown story" });
    try {
      const story = await store.get(id.data);
      if (!story) return reply.code(404).send({ error: "Unknown story" });
      return story;
    } catch {
      return reply.code(503).send({ error: "Story unavailable" });
    }
  });
  app.get<{ Querystring: { topics?: string; after?: string } }>(
    "/feed",
    {
      schema: {
        querystring: {
          type: "object",
          properties: {
            after: { type: "string", pattern: "^[a-z0-9-]{1,80}$" },
            topics: { type: "string", maxLength: 200 },
          },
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
        const rows = await store.list(selected.data, {
          after: req.query.after,
          lookAhead: true,
        });
        if (rows.length > feedSize)
          reply.header("X-Next-Cursor", rows[feedSize - 1].id);
        return rows.slice(0, feedSize);
      } catch {
        return reply.code(503).send({ error: "Feed unavailable" });
      }
    },
  );
  return app;
}
