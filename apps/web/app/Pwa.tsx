"use client";
import { type ReactNode, useEffect, useState } from "react";
import type { Messages } from "../lib/dictionaries";
import s from "./reader.module.css";

type Prompt = Event & { prompt: () => Promise<unknown> };
export function Pwa({
  children,
  t,
  locale,
}: {
  children: ReactNode;
  t: Messages;
  locale: string;
}) {
  const [prompt, setPrompt] = useState<Prompt>();
  const [installed, setInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [help, setHelp] = useState(false);
  const [platform, setPlatform] = useState<
    "ios" | "android" | "manual" | "https"
  >("manual");
  const [offline, setOffline] = useState(false);
  const [waiting, setWaiting] = useState<ServiceWorker>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    try {
      setDismissed(sessionStorage.getItem("install-dismissed") === "1");
    } catch {
      // Storage may be disabled.
    }
    const network = () => setOffline(!navigator.onLine);
    const offer = (event: Event) => {
      event.preventDefault();
      setPrompt(event as Prompt);
    };
    const done = () => setInstalled(true);
    setPlatform(
      !window.isSecureContext
        ? "https"
        : /iPhone|iPad|iPod/.test(navigator.userAgent) ||
            (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
          ? "ios"
          : /Android/i.test(navigator.userAgent)
            ? "android"
            : "manual",
    );
    setInstalled(
      matchMedia("(display-mode: standalone)").matches ||
        ("standalone" in navigator && navigator.standalone === true),
    );
    network();
    window.addEventListener("online", network);
    window.addEventListener("offline", network);
    window.addEventListener("beforeinstallprompt", offer);
    window.addEventListener("appinstalled", done);
    const events = new AbortController();
    const { signal } = events;
    if (process.env.NODE_ENV === "production") {
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker
          .register("/sw.js", { updateViaCache: "none" })
          .then(
            (registration) => {
              if (signal.aborted) return;
              function check() {
                if (registration.waiting && navigator.serviceWorker.controller)
                  setWaiting(registration.waiting);
              }
              function watch() {
                const worker = registration.installing;
                worker?.addEventListener(
                  "statechange",
                  () => {
                    if (worker.state === "redundant" && !registration.active)
                      setFailed(true);
                    if (
                      worker.state === "installed" &&
                      navigator.serviceWorker.controller
                    )
                      setWaiting(worker);
                  },
                  { signal },
                );
              }
              check();
              watch();
              registration.addEventListener("updatefound", watch, { signal });
              document.addEventListener(
                "visibilitychange",
                () => {
                  if (!document.hidden && navigator.onLine)
                    void registration.update().catch(() => {});
                },
                { signal },
              );
            },
            () => setFailed(true),
          );
      } else setFailed(true);
    }
    return () => {
      events.abort();
      window.removeEventListener("online", network);
      window.removeEventListener("offline", network);
      window.removeEventListener("beforeinstallprompt", offer);
      window.removeEventListener("appinstalled", done);
    };
  }, []);
  function activate() {
    if (!waiting) return;
    if (waiting.state === "activated") {
      location.reload();
      return;
    }
    navigator.serviceWorker.addEventListener(
      "controllerchange",
      () => location.reload(),
      { once: true },
    );
    waiting.postMessage("activate");
  }
  async function install() {
    if (!prompt) {
      setHelp(!help);
      return;
    }
    setPrompt(undefined);
    try {
      await prompt.prompt();
    } catch {
      setHelp(true);
    }
  }
  return (
    <>
      {!installed && !dismissed && (
        <div className={s.pwaHelp}>
          <button
            type="button"
            className={s.installButton}
            onClick={install}
            aria-expanded={prompt ? undefined : help}
            aria-controls="install-help"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />
            </svg>
            {t.web.install}
          </button>
          <button
            type="button"
            className={s.dismiss}
            aria-label={t.web.dismiss}
            onClick={() => {
              setDismissed(true);
              try {
                sessionStorage.setItem("install-dismissed", "1");
              } catch {
                // Keep it hidden until the page reloads.
              }
            }}
          >
            ×
          </button>
          <p id="install-help" hidden={!help}>
            {t.web[platform]}
          </p>
        </div>
      )}
      {offline && (
        <div role="status" className={s.warning}>
          {t.web.disconnected}{" "}
          <a href={`/${locale}/saved`}>{t.web.openOffline}</a>
        </div>
      )}
      {failed && (
        <div role="status" className={s.warning}>
          {t.web.unavailable}
        </div>
      )}
      {waiting && (
        <div role="status" className={s.warning}>
          {t.web.update}{" "}
          <button type="button" onClick={activate}>
            {t.web.reload}
          </button>
        </div>
      )}
      {children}
    </>
  );
}
