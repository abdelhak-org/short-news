import { arrayOverlaps, asc, desc, eq } from "drizzle-orm";
import { jsonb, pgSchema, text, timestamp } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import {
  archive,
  isStory,
  type Story,
  type Topic,
} from "../../../../shared/archive.ts";

export interface Store {
  has(id: string): Promise<boolean>;
  insert(story: Story): Promise<boolean>;
  list(interests: Topic[]): Promise<Story[]>;
}
export function memoryStore(seed: Story[] = archive): Store {
  const stories = new Map(seed.map((s) => [s.id, s]));
  return {
    async has(id) {
      return stories.has(id);
    },
    async insert(s) {
      if (stories.has(s.id)) return false;
      stories.set(s.id, s);
      return true;
    },
    async list(topics) {
      return Array.from(stories.values())
        .filter(
          (s) => !topics.length || s.topics.some((t) => topics.includes(t)),
        )
        .sort(
          (a, b) =>
            Date.parse(b.date) - Date.parse(a.date) || a.id.localeCompare(b.id),
        )
        .slice(0, 30);
    },
  };
}
const table = pgSchema("short_news").table("stories", {
  id: text().primaryKey(),
  publishedAt: timestamp("published_at", { withTimezone: true }).notNull(),
  topics: text().array().notNull(),
  story: jsonb().$type<Story>().notNull(),
});
export function database(url: string) {
  const client = postgres(url, {
    prepare: false,
    max: 4,
    ssl: "verify-full",
    connect_timeout: 10,
  });
  return { store: postgresStore(client), close: () => client.end() };
}
export function postgresStore(client: postgres.Sql) {
  const db = drizzle(client);
  const store: Store = {
    async has(id) {
      const rows = await db
        .select({ id: table.id })
        .from(table)
        .where(eq(table.id, id));
      return rows.length > 0;
    },
    async insert(story) {
      const rows = await db
        .insert(table)
        .values({
          id: story.id,
          publishedAt: new Date(story.date),
          topics: story.topics,
          story,
        })
        .onConflictDoNothing()
        .returning({ id: table.id });
      return rows.length > 0;
    },
    async list(interests) {
      const rows = await db
        .select({ story: table.story })
        .from(table)
        .where(
          interests.length ? arrayOverlaps(table.topics, interests) : undefined,
        )
        .orderBy(desc(table.publishedAt), asc(table.id))
        .limit(30);
      return rows.map((r) => r.story).filter(isStory);
    },
  };
  return store;
}
