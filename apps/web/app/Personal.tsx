"use client";
import { type Topic, topics } from "@short-news/contracts";
import Link from "next/link";
import { useEffect, useState } from "react";
import { LoadMore, useFeedPages } from "./FeedPages";
import { EmptyFeed, FeedSkeleton } from "./FeedState";
import { FeedStatus } from "./FeedStatus";
import { Icon } from "./Icon";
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
    <div className={welcome ? s.setup : `${s.setup} ${s.settings}`}>
      <section>
        <h1>{welcome ? t.title : t.settings}</h1>
        {welcome ? (
          <>
            <p>{t.intro}</p>
            <div className={s.art} aria-hidden="true" />
          </>
        ) : (
          <>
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
            <p>{saved.length ? t.web.clearHint : t.web.saveHint}</p>
            {saved.length > 0 && (
              <div className={s.actions}>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm(t.web.confirm)) update({ saved: [] });
                  }}
                >
                  {t.web.clear}
                </button>
              </div>
            )}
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
          <small dir="ltr" aria-live="polite">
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
  const { query, feed: loaded, first } = useFeedPages(interests);
  useEffect(() => {
    if (first) remember(first.feed, interests, first.at);
  }, [first, interests, remember]);
  const feed = loaded ?? recent?.feed;
  const lastDownload = first?.at ?? recent?.at;
  return (
    <>
      <div className={s.title}>
        <h1>{t.title}</h1>
        <button
          type="button"
          className={s.refresh}
          disabled={query.isFetching || query.isPaused}
          aria-busy={query.isFetching}
          onClick={() => query.refetch()}
        >
          <Icon name="refresh" />
          {t.refresh}
        </button>
      </div>
      <nav className={s.topics} aria-label={t.web.topics}>
        <Link className={s.topicLink} aria-current="page" href={`/${locale}`}>
          {t.all}
        </Link>
        {interests.map((id) => (
          <Link
            className={s.topicLink}
            key={id}
            href={`/${locale}/explore/${id}`}
          >
            {t.topics[id]}
          </Link>
        ))}
        <Link className={s.topicLink} href={`/${locale}/settings`}>
          {t.settings}
        </Link>
      </nav>
      <FeedStatus query={query} hasFeed={!!feed} />
      {lastDownload &&
      (!query.data || query.isRefetchError || query.isPaused) ? (
        <p className={s.notice}>
          {t.web.downloaded} {new Date(lastDownload).toLocaleString(locale)}
        </p>
      ) : null}
      {feed?.length === 0 && (
        <EmptyFeed
          message={t.empty}
          action={t.showAll}
          href={`/${locale}/explore`}
        />
      )}
      {feed?.length ? (
        <Stories feed={feed} title={t.title}>
          <LoadMore query={query} />
        </Stories>
      ) : null}
    </>
  );
}

export function Personal({ view }: { view: "home" | "settings" | "saved" }) {
  const { ready, interests, saved, t, locale } = useReader();
  return (
    <main id="main-content" tabIndex={-1} className={s.page}>
      {!ready ? (
        view === "settings" ? (
          <p role="status" className={s.notice}>
            {t.web.settingsLoading}
          </p>
        ) : (
          <FeedSkeleton label={t.loading} />
        )
      ) : view === "saved" ? (
        <>
          <div className={s.title}>
            <h1>{t.saved}</h1>
          </div>
          {saved.length ? (
            <Stories title={t.saved} feed={saved} />
          ) : (
            <EmptyFeed
              saved
              message={t.web.saveHint}
              action={t.explore}
              href={`/${locale}/explore`}
            />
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
