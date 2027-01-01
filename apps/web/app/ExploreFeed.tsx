"use client";
import type { FeedPage } from "@short-news/api-client";
import { type Topic, topics } from "@short-news/contracts";
import Link from "next/link";
import { LoadMore, useFeedPages } from "./FeedPages";
import { EmptyFeed } from "./FeedState";
import { FeedStatus } from "./FeedStatus";
import s from "./reader.module.css";
import { useReaderContext } from "./Shell";
import { Stories } from "./Stories";

export function ExploreFeed({
  initial,
  at,
  topic,
  title,
}: {
  initial: FeedPage | null;
  at: number;
  topic?: Topic;
  title: string;
}) {
  const { t, locale } = useReaderContext();
  const { query, feed, first } = useFeedPages(topic ? [topic] : [], {
    page: initial,
    at,
  });
  const checked = new Date(first?.at ?? at);
  return (
    <main id="main-content" tabIndex={-1} className={s.page}>
      <div className={s.title}>
        <h1>{title}</h1>
        {feed && (
          <small>
            {t.web.updated}{" "}
            <time dateTime={checked.toISOString()}>
              {checked.toLocaleTimeString(locale, {
                hour: "2-digit",
                numberingSystem: "latn",
                minute: "2-digit",
                timeZone: "UTC",
              })}{" "}
              UTC
            </time>
          </small>
        )}
      </div>
      <nav className={s.topics} aria-label={t.web.topics}>
        {[undefined, ...topics].map((id) => (
          <Link
            className={s.topicLink}
            key={id ?? "all"}
            prefetch={false}
            aria-current={id === topic ? "page" : undefined}
            href={`/${locale}/explore${id ? `/${id}` : ""}`}
          >
            {id ? t.topics[id] : t.all}
          </Link>
        ))}
      </nav>
      <FeedStatus query={query} hasFeed={!!feed} />
      {feed?.length === 0 && (
        <EmptyFeed
          message={t.empty}
          action={topic ? t.showAll : t.home}
          href={topic ? `/${locale}/explore` : `/${locale}`}
        />
      )}
      {feed?.length ? (
        <Stories feed={feed} title={title} topic={topic}>
          <LoadMore query={query} />
        </Stories>
      ) : null}
    </main>
  );
}
