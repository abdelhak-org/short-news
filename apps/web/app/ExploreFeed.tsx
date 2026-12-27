"use client";
import { requestFeed } from "@short-news/api-client";
import { type Feed, type Topic, topics } from "@short-news/contracts";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { refreshInterval } from "../lib/refresh";
import s from "./reader.module.css";
import { useReader } from "./Shell";
import { Stories } from "./Stories";

export function ExploreFeed({
  initial,
  at,
  topic,
  title,
  path,
}: {
  initial: Feed | null;
  at: number;
  topic?: Topic;
  title: string;
  path: string;
}) {
  const { t, locale } = useReader();
  const query = useQuery({
    queryKey: ["explore", topic, at],
    queryFn: ({ signal }) => requestFeed("/api", topic ? [topic] : [], signal),
    initialData: initial ?? undefined,
    initialDataUpdatedAt: at,
    staleTime: refreshInterval,
    refetchInterval: refreshInterval,
    refetchOnReconnect: "always",
    retry: 1,
  });
  const feed = query.data;
  const checked = new Date(query.dataUpdatedAt);
  return (
    <main className={s.page}>
      <div className={s.title}>
        <h1>{title}</h1>
        {feed && (
          <small>
            {t.web.updated}{" "}
            <time dateTime={checked.toISOString()}>
              {checked.toLocaleTimeString(locale, {
                hour: "2-digit",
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
      {query.isError && (
        <div role="alert" className={s.notice}>
          {t.error}{" "}
          <a className={s.noticeLink} href={`/${locale}${path}`}>
            {t.retry}
          </a>
        </div>
      )}
      {!feed ? (
        <p role="status">{query.isError ? null : t.loading}</p>
      ) : feed.length === 0 ? (
        <div className={s.notice}>
          {t.empty}{" "}
          <Link className={s.noticeLink} href={`/${locale}/explore`}>
            {t.showAll}
          </Link>
        </div>
      ) : (
        <Stories feed={feed} title={title} topic={topic} />
      )}
    </main>
  );
}
