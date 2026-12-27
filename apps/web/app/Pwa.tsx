"use client";
import {
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useState,
} from "react";
import type { Messages } from "../lib/dictionaries";
import s from "./reader.module.css";

type Prompt = Event & { prompt: () => Promise<unknown> };
const InstallContext = createContext<ReactNode>(null);
export function Install() {
  return useContext(InstallContext);
}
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
  const [ios, setIos] = useState(false);
  const [offline, setOffline] = useState(false);
  const [waiting, setWaiting] = useState<ServiceWorker>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    const network = () => setOffline(!navigator.onLine);
    const offer = (event: Event) => {
      event.preventDefault();
      setPrompt(event as Prompt);
    };
    const done = () => setInstalled(true);
    setIos(
      /iPhone|iPad|iPod/.test(navigator.userAgent) ||
        (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1),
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
  const install =
    installed || process.env.NODE_ENV !== "production" ? null : prompt ? (
      <div className={s.actions}>
        <button
          type="button"
          onClick={() => {
            void prompt.prompt().catch(() => setFailed(true));
            setPrompt(undefined);
          }}
        >
          {t.web.install}
        </button>
      </div>
    ) : (
      <details className={s.pwaHelp}>
        <summary>{t.web.install}</summary>
        {ios ? t.web.ios : t.web.manual}
      </details>
    );
  return (
    <InstallContext.Provider value={install}>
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
    </InstallContext.Provider>
  );
}
