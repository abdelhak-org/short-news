import {
  feedSize,
  isStory,
  type Story,
  type Topic,
} from "@short-news/contracts";
import { and, arrayOverlaps, asc, desc, eq, sql } from "drizzle-orm";
import { alias, jsonb, pgSchema, text, timestamp } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { archive } from "../../../../shared/archive.ts";

export type PageOptions = { after?: string; lookAhead?: boolean };
const sitemapLimit = 1000;
export interface Store {
  get(id: string): Promise<Story | undefined>;
  recentIds(): Promise<string[]>;
  has(id: string): Promise<boolean>;
  insert(story: Story): Promise<boolean>;
  list(interests: Topic[], page?: PageOptions): Promise<Story[]>;
}
export function memoryStore(seed: Story[] = archive): Store {
  const stories = new Map(seed.map((s) => [s.id, s]));
  const imported = new Map<string, number>();
  return {
    async get(id) {
      return stories.get(id);
    },
    async recentIds() {
      return [...stories.values()]
        .filter((story) => !story.sample)
        .sort(
          (a, b) =>
            Date.parse(b.date) - Date.parse(a.date) || a.id.localeCompare(b.id),
        )
        .slice(0, sitemapLimit)
        .map((story) => story.id);
    },
    async has(id) {
      return stories.has(id);
    },
    async insert(s) {
      if (stories.has(s.id)) return false;
      stories.set(s.id, s);
      imported.set(s.id, imported.size + 1);
      return true;
    },
    async list(topics, { after, lookAhead } = {}) {
      const sorted = Array.from(stories.values())
        .filter(
          (s) => !topics.length || s.topics.some((t) => topics.includes(t)),
        )
        .sort(
          (a, b) =>
            Date.parse(b.date) - Date.parse(a.date) ||
            (imported.get(b.id) ?? 0) - (imported.get(a.id) ?? 0) ||
            a.id.localeCompare(b.id),
        );
      const start = after ? sorted.findIndex((s) => s.id === after) + 1 : 0;
      if (after && !start) return [];
      return sorted.slice(start, start + feedSize + (lookAhead ? 1 : 0));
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
    async get(id) {
      const [row] = await db
        .select({ story: table.story })
        .from(table)
        .where(eq(table.id, id));
      return row && isStory(row.story) && row.story.id === id
        ? row.story
        : undefined;
    },
    async recentIds() {
      const rows = await db
        .select({ id: table.id })
        .from(table)
        .where(sql`${table.story}->>'sample' IS DISTINCT FROM 'true'`)
        .orderBy(desc(table.publishedAt), asc(table.id))
        .limit(sitemapLimit);
      return rows.map((row) => row.id);
    },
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
    async list(interests, { after, lookAhead } = {}) {
      const cursor = alias(table, "cursor_story");
      const base = db.select({ story: table.story }).from(table);
      // Compare in PostgreSQL so sub-millisecond import times survive ties.
      const query = after ? base.innerJoin(cursor, eq(cursor.id, after)) : base;
      const matches = (source: typeof table | typeof cursor) =>
        interests.length ? arrayOverlaps(source.topics, interests) : undefined;
      const rows = await query
        .where(
          and(
            matches(table),
            after ? matches(cursor) : undefined,
            after
              ? sql`(
          ${table.publishedAt} < ${cursor.publishedAt}
          OR (${table.publishedAt} = ${cursor.publishedAt} AND (
            ${table.importedAt} < ${cursor.importedAt}
            OR (${table.importedAt} IS NULL AND ${cursor.importedAt} IS NOT NULL)
            OR (${table.importedAt} IS NOT DISTINCT FROM ${cursor.importedAt}
                AND ${table.id} > ${cursor.id})
          ))
        )`
              : undefined,
          ),
        )
        .orderBy(
          desc(table.publishedAt),
          sql`${table.importedAt} DESC NULLS LAST`,
          asc(table.id),
        )
        .limit(feedSize + (lookAhead ? 1 : 0));
      return rows.map((r) => r.story).filter(isStory);
    },
  };
  return store;
}
