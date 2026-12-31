import { isStory, type Story, type Topic } from "@short-news/contracts";
import { arrayOverlaps, asc, desc, eq, sql } from "drizzle-orm";
import { jsonb, pgSchema, text, timestamp } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { archive } from "../../../../shared/archive.ts";

export interface Store {
  has(id: string): Promise<boolean>;
  insert(story: Story): Promise<boolean>;
  list(interests: Topic[]): Promise<Story[]>;
}
export function memoryStore(seed: Story[] = archive): Store {
  const stories = new Map(seed.map((s) => [s.id, s]));
  const imported = new Map<string, number>();
  return {
    async has(id) {
      return stories.has(id);
    },
    async insert(s) {
      if (stories.has(s.id)) return false;
      stories.set(s.id, s);
      imported.set(s.id, imported.size + 1);
      return true;
    },
    async list(topics) {
      return Array.from(stories.values())
        .filter(
          (s) => !topics.length || s.topics.some((t) => topics.includes(t)),
        )
        .sort(
          (a, b) =>
            Date.parse(b.date) - Date.parse(a.date) ||
            (imported.get(b.id) ?? 0) - (imported.get(a.id) ?? 0) ||
            a.id.localeCompare(b.id),
        )
        .slice(0, 30);
    },
  };
}
const table = pgSchema("short_news").table("stories", {
  id: text().primaryKey(),
  importedAt: timestamp("imported_at", { withTimezone: true }).default(
    sql`clock_timestamp()`,
  ),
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
        .orderBy(
          desc(table.publishedAt),
          sql`${table.importedAt} DESC NULLS LAST`,
          asc(table.id),
        )
        .limit(30);
      return rows.map((r) => r.story).filter(isStory);
    },
  };
  return store;
}
