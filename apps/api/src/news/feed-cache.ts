import type { Story, Topic } from "@short-news/contracts";
import type { PageOptions, Store } from "./store.ts";

// Only wrap public reads in the API process. Importers always use the database directly.
export function cachedFeed<T extends Pick<Store, "list">>(
  store: T,
  now = Date.now,
) {
  const entries = new Map<
    string,
    { expires: number; result: Promise<Story[]> }
  >();
  async function read(interests: Topic[], page?: PageOptions) {
    try {
      return await store.list(interests, page);
    } catch (error) {
      const cause = (error as { cause?: { code?: string } })?.cause;
      if (cause?.code !== "CONNECT_TIMEOUT") throw error;
      return store.list(interests, page);
    }
  }
  return {
    ...store,
    list(interests: Topic[], page?: PageOptions) {
      const key = JSON.stringify([
        [...new Set(interests)].sort(),
        page?.after,
        !!page?.lookAhead,
      ]);
      const existing = entries.get(key);
      if (existing && existing.expires > now()) return existing.result;
      entries.delete(key);
      if (entries.size >= 64)
        entries.delete(entries.keys().next().value as string);
      const result = read(interests, page);
      entries.set(key, { expires: now() + 30000, result });
      result.catch(() => {
        if (entries.get(key)?.result === result) entries.delete(key);
      });
      return result;
    },
  };
}
