import { DatabaseSync } from "node:sqlite";
import { isStory, type Story } from "@short-news/contracts";
import type { Article } from "./providers.ts";
import type { Store } from "./store.ts";

export function openHistory(path: URL | string) {
  const db = new DatabaseSync(path);
  db.exec(
    "CREATE TABLE IF NOT EXISTS attempts (id TEXT PRIMARY KEY, slot INTEGER NOT NULL, pending TEXT)",
  );
  return db;
}

// Only repeat idempotent database operations, never the paid summary request.
async function retryConnection<T>(operation: () => Promise<T>) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await operation();
    } catch (error) {
      const code = (error as { cause?: { code?: string } })?.cause?.code;
      if (code !== "CONNECT_TIMEOUT" || attempt >= 2) throw error;
    }
  }
}

export async function publishScheduled(
  articles: Article[],
  store: Store,
  summarize: (article: Article) => Promise<Story["text"] | undefined>,
  limit: number,
  path: URL | string = new URL(
    "../../../../.news-cache/publication.sqlite",
    import.meta.url,
  ),
  now = Date.now,
) {
  const history = openHistory(path);
  const result = { attempted: 0, skipped: 0, inserted: 0 };
  try {
    const lookup = history.prepare("SELECT pending FROM attempts WHERE id=?");
    // Reserve a request before contacting the provider, including across restarts.
    const reserve = history.prepare(`INSERT OR IGNORE INTO attempts(id,slot)
 SELECT ?,? WHERE (SELECT count(*) FROM attempts WHERE slot=?) < ?`);
    const update = history.prepare("UPDATE attempts SET pending=? WHERE id=?");
    for (const article of articles) {
      if (result.attempted >= limit) break;
      const { body, ...metadata } = article;
      const prior = lookup.get(article.id);
      if (prior && !prior.pending) continue;
      if (await retryConnection(() => store.has(article.id))) {
        if (prior) update.run(null, article.id);
        continue;
      }
      let story: unknown;
      if (prior?.pending) {
        story = JSON.parse(String(prior.pending));
      } else {
        const slot = Math.floor(now() / 900000);
        if (!reserve.run(article.id, slot, slot, limit).changes) break;
        result.attempted++;
        story = { ...metadata, text: await summarize(article) };
        if (!isStory(story)) {
          result.skipped++;
          continue;
        }
        update.run(JSON.stringify(story), article.id);
      }
      if (!isStory(story) || story.id !== article.id)
        throw Error("Invalid pending story");
      const validated = story;
      if (await retryConnection(() => store.insert(validated)))
        result.inserted++;
      update.run(null, article.id);
    }
    return result;
  } finally {
    history.close();
  }
}
