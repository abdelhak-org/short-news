import {
  type Feed,
  feedSchema,
  feedSize,
  type Topic,
} from "@short-news/contracts";

export class FeedError extends Error {
  readonly status?: number;
  constructor(status?: number) {
    super(status === undefined ? "Invalid feed" : "Feed unavailable");
    this.name = "FeedError";
    this.status = status;
  }
}

export async function requestFeed(
  baseUrl: string,
  interests: readonly Topic[],
  signal?: AbortSignal,
): Promise<Feed> {
  return (await requestFeedPage(baseUrl, interests, signal)).feed;
}

export type FeedPage = { feed: Feed; next: string | null };
export async function requestFeedPage(
  baseUrl: string,
  interests: readonly Topic[],
  signal?: AbortSignal,
  after?: string | null,
): Promise<FeedPage> {
  const params = [];
  if (interests.length) params.push(`topics=${interests.join(",")}`);
  if (after) params.push(`after=${encodeURIComponent(after)}`);
  const query = params.length ? `?${params.join("&")}` : "";
  const response = await fetch(`${baseUrl.replace(/\/+$/, "")}/feed${query}`, {
    signal,
  });
  if (!response.ok) throw new FeedError(response.status);
  let body: unknown;
  try {
    body = await response.json();
  } catch (error) {
    if (error instanceof SyntaxError) throw new FeedError();
    throw error;
  }
  const result = feedSchema.safeParse(body);
  if (!result.success) throw new FeedError();
  const feed = result.data;
  const next = response.headers.get("X-Next-Cursor");
  if (
    (next !== null && (feed.length !== feedSize || next !== feed.at(-1)?.id)) ||
    (after && feed.some((story) => story.id === after))
  )
    throw new FeedError();
  return { feed, next };
}
