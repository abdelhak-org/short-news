import { type Feed, feedSchema, type Topic } from "@short-news/contracts";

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
  const query = interests.length ? `?topics=${interests.join(",")}` : "";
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
  return result.data;
}
