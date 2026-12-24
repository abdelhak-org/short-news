import { isStory, type Story } from "../../../../shared/archive.ts";
import { type Article, collect, type Source } from "./providers.ts";
import type { Store } from "./store.ts";

export async function ingest(
  sources: Source[],
  store: Store,
  summarize: (a: Article) => Promise<Story["text"] | undefined>,
  limit: number,
  request = fetch,
  tokens?: ReadonlyMap<string, string>,
) {
  const stats = {
    failedSources: 0,
    failedItems: 0,
    duplicates: 0,
    attempted: 0,
    skipped: 0,
    inserted: 0,
  };
  const candidates: Article[] = [];
  for (const source of sources) {
    try {
      candidates.push(
        ...(await collect(
          source,
          request,
          source.tokenEnv ? tokens?.get(source.tokenEnv) : undefined,
        )),
      );
    } catch {
      stats.failedSources++;
    }
  }
  const seen = new Set<string>();
  for (const article of candidates.sort((a, b) =>
    b.date.localeCompare(a.date),
  )) {
    if (stats.attempted >= limit) break;
    const { body, ...metadata } = article;
    try {
      if (seen.has(article.id) || (await store.has(article.id))) {
        stats.duplicates++;
        continue;
      }
      seen.add(article.id);
      stats.attempted++;
      const text = await summarize(article);
      const story = { ...metadata, text };
      if (!isStory(story)) {
        stats.skipped++;
        continue;
      }
      if (await store.insert(story)) stats.inserted++;
      else stats.duplicates++;
    } catch {
      stats.failedItems++;
    }
  }
  return stats;
}
