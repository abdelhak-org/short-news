import { createHash } from "node:crypto";
import { SaxesParser } from "saxes";
import { isHttps, type Story } from "../../../../shared/archive.ts";

import { isSource, type Source } from "./source.ts";

export type { Source } from "./source.ts";
export type Article = Omit<Story, "text" | "sample"> & { body: string };
type Item = {
  link?: unknown;
  pubDate?: unknown;
  description?: unknown;
  image?: unknown;
};
function rss(xml: string) {
  const parser = new SaxesParser();
  const items: Item[] = [];
  let item: Item | undefined;
  let field = "";
  let depth = 0;
  let itemDepth = 0;
  parser.on("doctype", () => {
    throw Error("Unsupported DTD");
  });
  parser.on("opentag", (tag) => {
    depth++;
    if (tag.name === "item" && !item) {
      item = {};
      itemDepth = depth;
    } else if (item && depth === itemDepth + 1) {
      field = tag.name;
      if (
        field === "media:content" ||
        field === "media:thumbnail" ||
        (field === "enclosure" && tag.attributes.type?.startsWith("image/"))
      )
        item.image = tag.attributes.url;
    }
  });
  function append(value: string) {
    if (
      item &&
      (field === "link" || field === "pubDate" || field === "description")
    )
      item[field] = String(item[field] ?? "") + value;
  }
  parser.on("text", append);
  parser.on("cdata", append);
  parser.on("closetag", () => {
    if (item && depth === itemDepth) {
      items.push(item);
      item = undefined;
    }
    if (depth === itemDepth + 1) field = "";
    depth--;
  });
  parser.write(xml).close();
  return items;
}
function json(raw: string): Item[] {
  const { articles } = JSON.parse(raw);
  if (!Array.isArray(articles)) throw Error("Expected articles");
  return articles.filter(Boolean).map((a) => ({
    link: a.url,
    description: a.content,
    pubDate: a.publishedAt,
    image: a.urlToImage,
  }));
}
function allowed(url: unknown, hosts: string[] = []): url is string {
  if (!isHttps(url)) return false;
  try {
    return hosts.includes(new URL(url).hostname);
  } catch {
    return false;
  }
}
function normalize(item: Item, source: Source): Article | undefined {
  const url = typeof item.link === "string" ? item.link.trim() : "";
  if (
    !allowed(url, source.articleHosts) ||
    typeof item.description !== "string" ||
    typeof item.pubDate !== "string"
  )
    return;
  const date = Date.parse(item.pubDate);
  if (!Number.isFinite(date) || date > Date.now()) return;
  const body = item.description
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (
    body.split(" ").length < 70 ||
    body.length > 20000 ||
    /\[\+\d+ chars\]$/.test(body)
  )
    return;
  const canonical = new URL(url);
  canonical.hash = "";
  for (const name of [...canonical.searchParams.keys()])
    if (/^(utm_.*|fbclid|gclid)$/i.test(name))
      canonical.searchParams.delete(name);
  canonical.searchParams.sort();
  const id = createHash("sha256").update(canonical.href).digest("hex");
  return {
    id,
    url,
    publisher: source.publisher,
    topics: source.topics,
    date: new Date(date).toISOString(),
    body,
    ...(allowed(item.image, source.imageHosts) ? { imageUrl: item.image } : {}),
  };
}

export async function collect(source: Source, request = fetch, token?: string) {
  if (!isSource(source)) throw Error("Invalid source");
  if (source.tokenEnv && !token) throw Error("Missing token");
  const response = await request(source.url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok || !response.body) throw Error("Provider unavailable");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let raw = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 2000000) {
      await reader.cancel();
      throw Error("Provider response too large");
    }
    raw += decoder.decode(value, { stream: true });
  }
  raw += decoder.decode();
  return (source.format === "rss" ? rss(raw) : json(raw)).flatMap(
    (item) => normalize(item, source) ?? [],
  );
}
