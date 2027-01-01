"use client";
import { type FeedPage, requestFeedPage } from "@short-news/api-client";
import type { Topic } from "@short-news/contracts";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useEffect, useMemo, useRef } from "react";
import { refreshInterval } from "../lib/refresh";
import s from "./reader.module.css";
import { useReaderContext } from "./Shell";

export function useFeedPages(
  interests: Topic[],
  initial?: { page: FeedPage | null; at: number },
) {
  const query = useInfiniteQuery({
    queryKey: initial
      ? ["explore", interests, initial.at]
      : ["feed", interests],
    initialPageParam: null as string | null,
    queryFn: async ({ signal, pageParam }) => {
      const page = await requestFeedPage("/api", interests, signal, pageParam);
      return { ...page, at: Date.now() };
    },
    initialData: initial?.page
      ? { pages: [{ ...initial.page, at: initial.at }], pageParams: [null] }
      : undefined,
    initialDataUpdatedAt: initial?.at,
    getNextPageParam: (page, _pages, _last, cursors) =>
      cursors.includes(page.next) ? undefined : page.next,
    staleTime: initial ? refreshInterval : 60000,
    // Keep an expanded edition stable until the reader explicitly refreshes it.
    refetchInterval: ({ state }) =>
      state.data && state.data.pages.length > 1 ? false : refreshInterval,
    refetchOnReconnect: ({ state }) =>
      state.data && state.data.pages.length > 1 ? false : "always",
    refetchOnWindowFocus: ({ state }) =>
      !state.data || state.data.pages.length === 1,
    retry: 1,
  });
  const pages = query.data?.pages;
  const feed = useMemo(() => {
    if (!pages) return;
    const seen = new Set<string>();
    return pages
      .flatMap((page) => page.feed)
      .filter((story) => {
        if (seen.has(story.id)) return false;
        seen.add(story.id);
        return true;
      });
  }, [pages]);
  return { query, feed, first: pages?.[0] };
}

export function LoadMore({
  query,
}: {
  query: ReturnType<typeof useFeedPages>["query"];
}) {
  const { t } = useReaderContext();
  const requested = useRef<number | null>(null);
  const pages = query.data?.pages;
  useEffect(() => {
    if (requested.current === null) return;
    const first = pages?.[requested.current]?.feed[0];
    if (first) {
      const article = document.getElementById(first.id);
      article?.focus({ preventScroll: true });
      article?.scrollIntoView({ block: "start" });
      requested.current = null;
    } else if (query.isFetchNextPageError) requested.current = null;
  }, [pages, query.isFetchNextPageError]);
  if (!query.hasNextPage)
    return pages && pages.length > 1 ? (
      <p className={s.end} role="status">
        {t.web.end}
      </p>
    ) : null;
  return (
    <div className={s.more}>
      {query.isFetchNextPageError && <p role="alert">{t.web.moreError}</p>}
      <button
        type="button"
        className={s.primary}
        disabled={query.isFetching || query.isPaused}
        aria-busy={query.isFetchingNextPage}
        onClick={() => {
          requested.current = pages?.length ?? 0;
          void query.fetchNextPage({ cancelRefetch: false });
        }}
      >
        {query.isFetchingNextPage
          ? t.loading
          : query.isFetchNextPageError
            ? t.retry
            : t.web.more}
      </button>
    </div>
  );
}
