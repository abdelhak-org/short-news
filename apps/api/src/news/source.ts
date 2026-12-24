import { isHttps, type Topic, topics } from "../../../../shared/archive.ts";
export type Source = {
  format: "rss" | "json";
  url: string;
  publisher: string;
  topics: Topic[];
  articleHosts: string[];
  imageHosts?: string[];
  tokenEnv?: string;
  rightsConfirmed: boolean;
};

function validHost(host: unknown) {
  return (
    typeof host === "string" &&
    host.length > 0 &&
    URL.parse(`https://${host}`)?.hostname === host
  );
}
export function isSource(input: unknown): input is Source {
  if (!input || typeof input !== "object") return false;
  const source = input as Source;
  return !(
    source.rightsConfirmed !== true ||
    !isHttps(source.url) ||
    typeof source.publisher !== "string" ||
    !source.publisher.trim() ||
    source.publisher.length > 120 ||
    !Array.isArray(source.articleHosts) ||
    !source.articleHosts.length ||
    !source.articleHosts.every(validHost) ||
    (source.imageHosts !== undefined &&
      (!Array.isArray(source.imageHosts) ||
        !source.imageHosts.every(validHost))) ||
    (source.tokenEnv !== undefined &&
      (typeof source.tokenEnv !== "string" ||
        !/^NEWS_TOKEN_[A-Z0-9_]+$/.test(source.tokenEnv))) ||
    !Array.isArray(source.topics) ||
    !source.topics.length ||
    source.topics.length > topics.length ||
    !source.topics.every((t) => topics.includes(t)) ||
    !["rss", "json"].includes(source.format)
  );
}
