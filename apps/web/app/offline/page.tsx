"use client";
import { type Language, languageSchema } from "@short-news/contracts";
import { copy } from "@short-news/i18n";
import { useEffect, useState } from "react";
import { useStore } from "zustand";
import { preferredLanguage } from "../../lib/locale";
import { createReader } from "../../lib/reader";
import { web } from "../../lib/web-copy";
import { FeedMessage, FeedSkeleton } from "../FeedState";
import { ReadingTime, ReadingTools } from "../ReadingTools";
import s from "../reader.module.css";
import { SourceLink } from "../SourceLink";

export default function Offline() {
  const [store] = useState(() => createReader());
  const { ready, failed, saved, recent, dark } = useStore(store);
  const [locale, setLocale] = useState<Language>("en");
  const [showSaved, setSaved] = useState(false);
  useEffect(() => {
    const [, segment, view] = location.pathname.split("/");
    const raw = languageSchema.safeParse(segment);
    const lang = raw.success
      ? raw.data
      : preferredLanguage(
          document.cookie.match(/(?:^|; *)locale=([^;]+)/)?.[1],
          navigator.language,
        );
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    setLocale(lang);
    setSaved(view === "saved");
    void store.getState().hydrate();
    const reconnect = () =>
      location.pathname === "/offline"
        ? location.assign("/")
        : location.reload();
    window.addEventListener("online", reconnect);
    return () => window.removeEventListener("online", reconnect);
  }, [store]);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  function switchView(savedView: boolean) {
    history.replaceState(
      history.state,
      "",
      savedView ? `/${locale}/saved` : `/${locale}`,
    );
    setSaved(savedView);
  }
  const t = copy[locale];
  const labels = web[locale];
  const items = showSaved ? saved : recent?.feed;
  return (
    <main className={s.offline}>
      <div className={s.title}>
        <h1>{t.brand}</h1>
        <button
          type="button"
          className={s.refresh}
          onClick={() =>
            location.pathname === "/offline"
              ? location.assign("/")
              : location.reload()
          }
        >
          {t.retry}
        </button>
      </div>
      <p>{labels.offline}</p>
      <div className={s.actions}>
        <button
          type="button"
          aria-pressed={!showSaved}
          onClick={() => switchView(false)}
        >
          {t.home}
        </button>
        <button
          type="button"
          aria-pressed={showSaved}
          onClick={() => switchView(true)}
        >
          {t.saved} ({saved.length})
        </button>
      </div>
      {failed && <p role="alert">{t.storage}</p>}
      {!showSaved && recent && (
        <p>
          {labels.downloaded}{" "}
          <time dateTime={new Date(recent.at).toISOString()}>
            {new Date(recent.at).toLocaleString(locale)}
          </time>
        </p>
      )}
      {!ready ? (
        <FeedSkeleton label={t.loading} />
      ) : !items?.length ? (
        <FeedMessage
          icon={showSaved ? "saved" : "offline"}
          message={showSaved ? labels.saveHint : labels.missing}
        />
      ) : (
        <section>
          <ReadingTools key={String(showSaved)} locale={locale} />
          {items.map((story) => (
            <article key={story.id} id={story.id} className={s.story}>
              <div className={s.meta}>
                <strong>{t.topics[story.topics[0]]}</strong>
                <time dateTime={story.date}>
                  {new Date(story.date).toLocaleDateString(locale, {
                    timeZone: "UTC",
                    numberingSystem: "latn",
                  })}
                </time>
                <ReadingTime
                  locale={locale}
                  text={story.text[locale].join(" ")}
                />
                {story.sample && <span>{t.sample}</span>}
              </div>
              <h2>{story.text[locale][0]}</h2>
              <p>{story.text[locale][1]}</p>
              <footer>
                <bdi>{story.publisher}</bdi>
                <SourceLink url={story.url} label={labels.source} />
              </footer>
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
