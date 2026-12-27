import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { type Article, collect, type Source } from "./providers.ts";

type Download = { url: string; at: string; articles: Article[] };
export async function downloadFeeds(
  sources: Source[],
  tokens: ReadonlyMap<string, string>,
  request = fetch,
  dir = new URL("../../../../.news-cache/", import.meta.url),
) {
  const file = new URL("latest.json", dir);
  let previous: Download[] = [];
  try {
    const saved = JSON.parse(await readFile(file, "utf8"));
    if (Array.isArray(saved.downloads)) previous = saved.downloads;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  const downloads: Download[] = [];
  const fresh = new Set<string>();
  const failed: string[] = [];
  const pending = [...sources];
  async function worker() {
    while (pending.length) {
      const source = pending.shift();
      if (!source) return;
      const download = () =>
        collect(
          source,
          request,
          source.tokenEnv ? tokens.get(source.tokenEnv) : undefined,
        );
      try {
        const articles = await download().catch(() => download());
        fresh.add(source.url);
        downloads.push({
          url: source.url,
          at: new Date().toISOString(),
          articles,
        });
      } catch (error) {
        const code = (error as { cause?: { code?: string } })?.cause?.code;
        failed.push(`${source.publisher} (${code ?? (error as Error).name})`);
        const cached = previous.find((d) => d.url === source.url);
        if (cached) downloads.push(cached);
      }
    }
  }
  await Promise.all(Array.from({ length: 3 }, worker));
  const failedSources = failed.length;
  const unique = new Map<string, Article>();
  for (const entry of downloads.sort((a, b) => a.at.localeCompare(b.at)))
    for (const article of entry.articles) unique.set(article.id, article);
  const articles = [...unique.values()]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 500);
  if (failedSources < sources.length) {
    const keep = new Set(articles.map((a) => a.id));
    for (const d of downloads)
      d.articles = d.articles.filter((a) => keep.has(a.id));
    await mkdir(dir, { recursive: true, mode: 0o700 });
    const tmp = new URL(`latest-${process.pid}.tmp`, dir);
    await writeFile(
      tmp,
      JSON.stringify({
        fetchedAt: new Date().toISOString(),
        failedSources,
        articles,
        downloads,
      }),
      { mode: 0o600 },
    );
    await rename(tmp, file);
  }
  // Only fresh, validated provider responses are eligible for publication.
  const candidates = downloads
    .filter((d) => fresh.has(d.url))
    .flatMap((d) => d.articles)
    .sort((a, b) => b.date.localeCompare(a.date));
  return {
    candidates,
    report: {
      sources: sources.length,
      failedSources,
      failed,
      articles: articles.length,
    },
  };
}
