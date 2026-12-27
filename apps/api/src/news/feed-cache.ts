import type { Story, Topic } from "@short-news/contracts";
import type { Store } from "./store.ts";

// Only wrap public reads in the API process. Importers always use the database directly.
export function cachedFeed(store: Pick<Store, "list">, now = Date.now) {
  const entries = new Map<
    string,
    { expires: number; result: Promise<Story[]> }
  >();
  async function read(interests: Topic[]) {
    try {
      return await store.list(interests);
    } catch (error) {
      const cause = (error as { cause?: { code?: string } })?.cause;
      if (cause?.code !== "CONNECT_TIMEOUT") throw error;
      return store.list(interests);
    }
  }
  return {
    list(interests: Topic[]) {
      const key = [...new Set(interests)].sort().join(",");
      const existing = entries.get(key);
      if (existing && existing.expires > now()) return existing.result;
      entries.delete(key);
      if (entries.size >= 64)
        entries.delete(entries.keys().next().value as string);
      const result = read(interests);
      entries.set(key, { expires: now() + 30000, result });
      result.catch(() => {
        if (entries.get(key)?.result === result) entries.delete(key);
      });
      return result;
    },
  };
}
