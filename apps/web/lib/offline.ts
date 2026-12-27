import { type Feed, feedSchema, type Topic } from "@short-news/contracts";
export const feedKey = "home-v1";
export function selection(interests: Topic[]) {
  return [...new Set(interests)].sort().join(",");
}
export function snapshot(
  feed: Feed,
  interests: Topic[],
  at: number,
  allowLive = false,
) {
  if (!allowLive && feed.some((story) => !story.sample)) return null;
  return { selection: selection(interests), feed, at };
}
export function matchingFeed(
  raw: unknown,
  interests: Topic[],
  allowLive = false,
) {
  if (!raw || typeof raw !== "object" || !interests.length) return;
  const data = raw as Record<string, unknown>;
  if (
    data.selection !== selection(interests) ||
    typeof data.at !== "number" ||
    !Number.isFinite(new Date(data.at).getTime())
  )
    return;
  const parsed = feedSchema.safeParse(data.feed);
  if (
    !parsed.success ||
    (!allowLive && parsed.data.some((story) => !story.sample)) ||
    !parsed.data.every((item) =>
      item.topics.some((id) => interests.includes(id)),
    )
  )
    return;
  return { at: data.at, feed: parsed.data };
}
