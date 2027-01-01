"use client";
import type { Language } from "@short-news/contracts";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import { useStore } from "zustand";
import type { Messages } from "../lib/dictionaries";
import { createReader } from "../lib/reader";
import { Icon } from "./Icon";
import { Languages } from "./Languages";
import { Pwa } from "./Pwa";
import s from "./reader.module.css";

type Context = {
  locale: Language;
  t: Messages;
  store: ReturnType<typeof createReader>;
};
const ReaderContext = createContext<Context | null>(null);
export function useReaderContext() {
  const context = useContext(ReaderContext);
  if (!context) throw Error("Missing reader context");
  return context;
}
export function useReader() {
  const context = useReaderContext();
  return { ...context, ...useStore(context.store) };
}
export function Shell({
  locale,
  t,
  children,
}: {
  locale: Language;
  t: Messages;
  children: ReactNode;
}) {
  const [store] = useState(() => createReader());
  const [client] = useState(() => new QueryClient());
  const dark = useStore(store, (state) => state.dark);
  const failed = useStore(store, (state) => state.failed);
  const path = usePathname().slice(locale.length + 1);
  useEffect(() => {
    void store.getState().hydrate();
  }, [store]);
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  return (
    <ReaderContext.Provider value={{ locale, t, store }}>
      <QueryClientProvider client={client}>
        <a className={s.skip} href="#main-content">
          {t.web.skip}
        </a>
        <header className={s.header}>
          <div className={s.bar}>
            <Link
              prefetch={false}
              className={s.brand}
              href={`/${locale}`}
              dir="ltr"
            >
              <svg
                viewBox="0 0 36 36"
                width="36"
                height="36"
                aria-hidden="true"
              >
                <rect width="36" height="36" rx="10" fill="#204bdf" />
                <path
                  d="M8 10h21l-4 5H8zm0 8h17l-4 5H8zm0 8h10l-3 3H8z"
                  fill="white"
                />
              </svg>
              {t.brand}
            </Link>
            <nav className={s.tabs} aria-label={t.web.navigation}>
              {(["home", "explore", "saved", "settings"] as const).map(
                (tab) => {
                  const target = tab === "home" ? "" : `/${tab}`;
                  return (
                    <Link
                      key={tab}
                      prefetch={false}
                      href={`/${locale}${target}`}
                      aria-current={
                        path === target ||
                        (tab === "explore" && path.startsWith("/explore/"))
                          ? "page"
                          : undefined
                      }
                    >
                      <Icon name={tab} />
                      {t[tab]}
                    </Link>
                  );
                },
              )}
            </nav>
            <Languages label={t.web.language} locale={locale} path={path} />
          </div>
        </header>
        {failed && (
          <p className={s.warning} role="alert">
            {t.storage}
          </p>
        )}
        <Pwa t={t} locale={locale}>
          {children}
        </Pwa>
      </QueryClientProvider>
    </ReaderContext.Provider>
  );
}
