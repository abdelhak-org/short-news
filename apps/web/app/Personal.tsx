"use client";
import { requestFeed } from "@short-news/api-client";
import { type Topic, topics } from "@short-news/contracts";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState } from "react";
import { refreshInterval } from "../lib/refresh";
import { Install } from "./Pwa";
import s from "./reader.module.css";
import { useReader } from "./Shell";
import { Stories } from "./Stories";

function Preferences({ welcome }: { welcome: boolean }) {
  const { t, interests, update, dark, saved, locale } = useReader();
  const [selection, setSelection] = useState(interests);
  const [applied, setApplied] = useState(false);
  const chosen = topics.filter((item) => selection.includes(item));
  function choose(topic: Topic) {
    setApplied(false);
    setSelection(
      selection.includes(topic)
        ? selection.filter((item) => item !== topic)
        : [...selection, topic],
    );
  }
  return (
    <div className={s.setup}>
      <section>
        <h1>{welcome ? t.title : t.settings}</h1>
        {welcome ? (
          <>
            <p>{t.intro}</p>
            <div className={s.art} aria-hidden="true" />
          </>
        ) : (
          <>
            <Install />
            <h2>{t.web.appearance}</h2>
            <div className={s.actions}>
              {[false, true].map((value) => (
                <button
                  type="button"
                  key={String(value)}
                  aria-pressed={dark === value}
                  onClick={() => update({ dark: value })}
                >
                  {value ? t.dark : t.light}
                </button>
              ))}
            </div>
            <h2>
              {t.saved} ({saved.length})
            </h2>
            <div className={s.actions}>
              <button
                type="button"
                disabled={!saved.length}
                onClick={() => {
                  if (window.confirm(t.web.confirm)) update({ saved: [] });
                }}
              >
                {t.web.clear}
              </button>
            </div>
          </>
        )}
      </section>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (!chosen.length) return;
          update({ interests: chosen });
          setApplied(true);
        }}
      >
        <h2>
          {t.interests}
          <small>
            {chosen.length} / {topics.length}
          </small>
        </h2>
        <div className={s.choices}>
          {topics.map((topic) => (
            <button
              type="button"
              key={topic}
              aria-pressed={selection.includes(topic)}
              onClick={() => choose(topic)}
            >
              {t.topics[topic]}
              <span aria-hidden="true">
                {selection.includes(topic) ? "✓" : "+"}
              </span>
            </button>
          ))}
        </div>
        <button className={s.primary} type="submit" disabled={!chosen.length}>
          {welcome ? t.start : t.apply}
        </button>
        {applied && (
          <p role="status">
            {t.web.applied} ·{" "}
            <Link className={s.noticeLink} href={`/${locale}`}>
              {t.home}
            </Link>
          </p>
        )}
      </form>
    </div>
  );
}

function Home() {
  const { t, interests, locale, remember, recent } = useReader();
  const query = useQuery({
    queryKey: ["feed", interests],
    queryFn: ({ signal }) => requestFeed("/api", interests, signal),
    staleTime: 60000,
    refetchInterval: refreshInterval,
    refetchOnReconnect: "always",
    retry: 1,
  });
  useEffect(() => {
    if (query.data && query.dataUpdatedAt)
      remember(query.data, interests, query.dataUpdatedAt);
  }, [query.data, query.dataUpdatedAt, interests, remember]);
  const feed = query.data ?? recent?.feed;
  const lastDownload = query.dataUpdatedAt || recent?.at;
  return (
    <>
      <div className={s.title}>
        <h1>{t.title}</h1>
        <button
          type="button"
          className={s.refresh}
          disabled={query.isFetching}
          onClick={() => query.refetch()}
        >
          {query.isFetching ? t.loading : t.refresh}
        </button>
      </div>
      <div className={s.topics}>
        {interests.map((id) => (
          <Link
            className={s.topicLink}
            key={id}
            href={`/${locale}/explore/${id}`}
          >
            {t.topics[id]}
          </Link>
        ))}
        <Link className={s.noticeLink} href={`/${locale}/settings`}>
          {t.settings}
        </Link>
      </div>
      {query.isError && (
        <p role="alert" className={s.warning}>
          {t.error}{" "}
          <button type="button" onClick={() => query.refetch()}>
            {t.retry}
          </button>
        </p>
      )}
      {lastDownload && (!query.data || query.isError || query.isPaused) ? (
        <p className={s.notice}>
          {t.web.downloaded} {new Date(lastDownload).toLocaleString(locale)}
        </p>
      ) : null}
      {query.isPaused && !feed && <p>{t.web.missing}</p>}
      {feed?.length === 0 && (
        <p>
          {t.empty}{" "}
          <Link className={s.noticeLink} href={`/${locale}/explore`}>
            {t.showAll}
          </Link>
        </p>
      )}
      {feed?.length ? <Stories feed={feed} title={t.title} /> : null}
    </>
  );
}

export function Personal({ view }: { view: "home" | "settings" | "saved" }) {
  const { ready, interests, saved, t, locale } = useReader();
  return (
    <main className={s.page}>
      {!ready ? (
        <p className={s.notice} role="status">
          {t.loading}
        </p>
      ) : view === "saved" ? (
        <>
          <div className={s.title}>
            <h1>{t.saved}</h1>
          </div>
          {saved.length ? (
            <Stories title={t.saved} feed={saved} />
          ) : (
            <p>
              {t.none}{" "}
              <Link className={s.noticeLink} href={`/${locale}/explore`}>
                {t.explore}
              </Link>
            </p>
          )}
        </>
      ) : view === "settings" || !interests.length ? (
        <Preferences welcome={view === "home"} />
      ) : (
        <Home />
      )}
    </main>
  );
}
