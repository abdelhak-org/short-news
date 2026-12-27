import type { Topic } from "../../../../shared/archive.ts";
import type { Source } from "./source.ts";

function rss(
  publisher: string,
  topic: Topic,
  url: string,
  host = new URL(url).hostname,
): Source {
  return {
    format: "rss",
    publisher,
    topics: [topic],
    url,
    articleHosts: [host],
    rightsConfirmed: false,
  };
}

export const germanFeeds = new Map<string, Source>([
  [
    "bundesregierung",
    rss(
      "Bundesregierung",
      "politics",
      "https://www.bundesregierung.de/service/rss/breg-de/1151244/feed.xml",
    ),
  ],
  [
    "destatis",
    rss(
      "Statistisches Bundesamt (Destatis)",
      "business",
      "https://www.destatis.de/SiteGlobals/Functions/RSSFeed/DE/RSSNewsfeed/Aktuell.xml",
    ),
  ],
  ["scinexx", rss("scinexx", "science", "https://www.scinexx.de/feed/")],
  [
    "basic-thinking",
    rss("BASIC thinking", "tech", "https://www.basicthinking.de/blog/feed/"),
  ],
  [
    "tagesschau",
    rss("tagesschau", "world", "https://www.tagesschau.de/index~rss2.xml"),
  ],
  [
    "tagesschau-world",
    rss(
      "tagesschau",
      "world",
      "https://www.tagesschau.de/ausland/index~rss2.xml",
    ),
  ],
  [
    "tagesschau-politics",
    rss(
      "tagesschau",
      "politics",
      "https://www.tagesschau.de/inland/innenpolitik/index~rss2.xml",
    ),
  ],
  [
    "tagesschau-business",
    rss(
      "tagesschau",
      "business",
      "https://www.tagesschau.de/wirtschaft/index~rss2.xml",
    ),
  ],
  [
    "tagesschau-health",
    rss(
      "tagesschau",
      "health",
      "https://www.tagesschau.de/wissen/gesundheit/index~rss2.xml",
    ),
  ],
  [
    "tagesschau-environment",
    rss(
      "tagesschau",
      "environment",
      "https://www.tagesschau.de/wissen/klima/index~rss2.xml",
    ),
  ],
  [
    "sportschau",
    rss("Sportschau", "sports", "https://www.sportschau.de/index~rss2.xml"),
  ],
  [
    "golem",
    rss(
      "Golem.de",
      "tech",
      "https://rss.golem.de/rss.php?feed=RSS2.0",
      "www.golem.de",
    ),
  ],
  [
    "netzpolitik",
    rss("netzpolitik.org", "politics", "https://netzpolitik.org/feed/"),
  ],
  [
    "deutschlandfunk",
    rss(
      "Deutschlandfunk",
      "world",
      "https://www.deutschlandfunk.de/nachrichten-100.rss",
    ),
  ],
  [
    "bundestag",
    rss(
      "Deutscher Bundestag",
      "politics",
      "https://www.bundestag.de/static/appdata/includes/rss/hib.rss",
    ),
  ],
]);

export const inactiveFeed = Symbol("inactive feed");
export function resolveFeed(input: unknown): unknown {
  if (!input || typeof input !== "object" || !("feed" in input)) return input;
  if (
    typeof input.feed !== "string" ||
    !("rightsConfirmed" in input) ||
    Object.keys(input).length !== 2
  )
    return;
  const source = germanFeeds.get(input.feed);
  if (!source) return;
  // Only known presets can be parked in the source list.
  if (input.rightsConfirmed === false) return inactiveFeed;
  return { ...source, rightsConfirmed: input.rightsConfirmed };
}
