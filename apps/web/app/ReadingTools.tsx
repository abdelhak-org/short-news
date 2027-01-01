"use client";
import type { Language } from "@short-news/contracts";
import { useEffect, useRef, useState } from "react";
import { parsePosition, readingTime } from "../lib/reading";
import { web } from "../lib/web-copy";
import s from "./reader.module.css";

export function ReadingTime({
  text,
  locale,
}: {
  text: string;
  locale: Language;
}) {
  const label = web[locale].duration;
  return (
    <small className={s.duration} title={label}>
      <svg
        aria-hidden="true"
        width="15"
        height="15"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 6v6l4 2" />
      </svg>
      {readingTime(text, locale)}
    </small>
  );
}

export function ReadingTools({
  locale,
  onActive,
}: {
  locale: Language;
  onActive?: (id: string) => void;
}) {
  const bar = useRef<HTMLProgressElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const progress = bar.current;
    const container = progress?.parentElement;
    if (!progress || !container) return;
    const key = `short-news:reading:${location.pathname}`;
    const articles = container.getElementsByTagName("article");
    const find = (id: string) =>
      Array.from(articles).find((item) => item.id === id);
    const target = find(location.hash.slice(1));
    if (target) target.scrollIntoView();
    else {
      try {
        const saved = parsePosition(localStorage.getItem(key));
        const article = saved && find(saved.id);
        if (article)
          window.scrollBy(
            0,
            article.getBoundingClientRect().top +
              saved.offset * article.offsetHeight,
          );
      } catch {
        // Reading still works when storage is disabled.
      }
    }
    let frame = 0;
    let timer = 0;
    let position: string | undefined;
    function save() {
      if (position === undefined) return;
      try {
        if (position) localStorage.setItem(key, position);
        else localStorage.removeItem(key);
      } catch {
        // Storage is optional.
      }
      position = undefined;
    }
    const measure = () => {
      frame = 0;
      if (!articles.length) return;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const end = max > 0 && window.scrollY >= max - 1;
      const line = Math.min(window.innerHeight / 3, 220);
      // Find the first story crossing the reading line, even in long saved lists.
      let low = end ? articles.length - 1 : 0;
      let high = articles.length - 1;
      while (low < high) {
        const mid = Math.floor((low + high) / 2);
        if (articles[mid].getBoundingClientRect().bottom > line) high = mid;
        else low = mid + 1;
      }
      const active = articles[low];
      const rect = active.getBoundingClientRect();
      progress.value = max > 0 ? window.scrollY / max : 1;
      setVisible(window.scrollY > 320);
      onActive?.(active.id);
      position =
        window.scrollY < 24
          ? ""
          : JSON.stringify({
              id: active.id,
              offset: Math.max(-1, Math.min(1, -rect.top / rect.height)),
            });
      clearTimeout(timer);
      timer = window.setTimeout(save, 250);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    const observer = new ResizeObserver(schedule);
    observer.observe(container);
    window.addEventListener("scroll", schedule);
    window.addEventListener("resize", schedule);
    window.addEventListener("pagehide", save);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("pagehide", save);
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      save();
    };
  }, [onActive]);
  return (
    <>
      <progress
        className={s.progress}
        ref={bar}
        aria-label={web[locale].progress}
        max={1}
      />
      {visible && (
        <button
          type="button"
          className={s.backTop}
          aria-label={web[locale].backTop}
          title={web[locale].backTop}
          onClick={() => {
            if (location.hash)
              history.replaceState(
                history.state,
                "",
                location.pathname + location.search,
              );
            window.scrollTo(0, 0);
            document
              .querySelector<HTMLElement>("header a, main button")
              ?.focus({ preventScroll: true });
          }}
        >
          <svg
            aria-hidden="true"
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 20V4m-7 7 7-7 7 7" />
          </svg>
        </button>
      )}
    </>
  );
}
