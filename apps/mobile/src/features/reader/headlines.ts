import { SaxesParser } from "saxes";

const feed = "https://news.google.com/rss?hl=de&gl=DE&ceid=DE:de";
export type Headline = {
  title: string;
  url: string;
  publisher: string;
  date: string;
};
type Field = "title" | "link" | "source" | "pubDate";

// Convert Google's RFC 822 GMT timestamps to ISO before parsing on Hermes.
function published(raw: string) {
  const parts = /^\w+, (\d{1,2}) (\w{3}) (\d{4}) (\d\d:\d\d:\d\d) GMT$/.exec(
    raw,
  );
  if (!parts) return Date.parse(raw);
  const [, day, month, year, time] = parts;
  const m =
    "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec"
      .split(" ")
      .indexOf(month) + 1;
  return Date.parse(
    `${year}-${String(m).padStart(2, "0")}-${day.padStart(2, "0")}T${time}Z`,
  );
}

export function parseHeadlines(xml: string) {
  if (xml.length > 2000000) throw Error("RSS too large");
  const parser = new SaxesParser();
  const results = new Map<string, Headline>();
  let item: Record<Field, string> | undefined;
  let field: Field | undefined;
  parser.on("doctype", () => {
    throw Error("Unsupported DTD");
  });
  parser.on("opentag", ({ name }) => {
    if (name === "item")
      item = { title: "", source: "", pubDate: "", link: "" };
    if (
      item &&
      (name === "title" ||
        name === "link" ||
        name === "source" ||
        name === "pubDate")
    )
      field = name;
  });
  function text(value: string) {
    if (item && field) item[field] += value;
  }
  parser.on("text", text);
  parser.on("cdata", text);
  parser.on("closetag", ({ name }) => {
    if (name === field) field = undefined;
    if (name !== "item" || !item) return;
    const url = item.link.trim(),
      publisher = item.source.trim(),
      date = published(item.pubDate.trim());
    const suffix = ` - ${publisher}`;
    let title = item.title.trim();
    item = undefined;
    if (title.endsWith(suffix)) title = title.slice(0, -suffix.length).trim();
    if (
      !title ||
      !publisher ||
      !Number.isFinite(date) ||
      !/^https:\/\/news\.google\.com\/rss\/articles\/[A-Za-z0-9_-]+(?:\?[^\s]*)?$/.test(
        url,
      )
    )
      return;
    results.set(url, {
      title,
      publisher,
      date: new Date(date).toISOString(),
      url,
    });
  });
  parser.write(xml).close();
  return [...results.values()];
}

export async function fetchHeadlines(signal: AbortSignal) {
  const response = await fetch(feed, { signal });
  if (!response.ok) throw Error("RSS unavailable");
  const rows = parseHeadlines(await response.text());
  if (!rows.length) throw Error("No readable headlines");
  return rows;
}
