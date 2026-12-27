import type { Feed } from "@short-news/contracts";
import { isStory, type Story, type Topic, topics } from "@short-news/contracts";
import { createStore } from "zustand/vanilla";
import { feedKey, matchingFeed, snapshot } from "./offline.ts";

type Preferences = { interests: Topic[]; dark: boolean; saved: Story[] };
const allowLive = process.env.NEXT_PUBLIC_OFFLINE_FEED === "true";
const initial: Preferences = { interests: [], dark: false, saved: [] };
export function restore(raw: unknown): Preferences {
  if (!raw || typeof raw !== "object") return initial;
  const { interests, saved, dark } = raw as Partial<Preferences>;
  const snapshots = Array.isArray(saved) ? saved.filter(isStory) : [];
  return {
    dark: dark === true,
    interests: topics.filter(
      (topic) => Array.isArray(interests) && interests.includes(topic),
    ),
    saved: [...new Map(snapshots.map((story) => [story.id, story])).values()],
  };
}

function connect() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("short-news", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("reader");
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onerror = request.onblocked = () =>
      reject(new Error("Storage unavailable"));
  });
}
function access(db: IDBDatabase, key: string, value?: unknown) {
  return new Promise<unknown>((resolve, reject) => {
    const tx = db.transaction(
      "reader",
      value !== undefined ? "readwrite" : "readonly",
    );
    const store = tx.objectStore("reader");
    const request =
      value !== undefined ? store.put(value, key) : store.get(key);
    tx.oncomplete = () => resolve(request.result);
    tx.onabort = () => reject(tx.error);
  });
}
type State = Preferences & {
  recent: ReturnType<typeof matchingFeed>;
  remember: (feed: Feed, interests: Topic[], at: number) => void;
  ready: boolean;
  failed: boolean;
  hydrate: () => Promise<void>;
  update: (changes: Partial<Preferences>) => void;
  toggle: (story: Story) => void;
};
export function createReader(open = connect) {
  let db: IDBDatabase | undefined;
  let started = false;
  return createStore<State>((set, get) => ({
    ...initial,
    recent: undefined,
    remember(feed, interests, at) {
      const data = snapshot(feed, interests, at, allowLive);
      set({ recent: matchingFeed(data, get().interests, allowLive) });
      if (db) void access(db, feedKey, data).catch(() => set({ failed: true }));
    },
    ready: false,
    failed: false,
    async hydrate() {
      if (started) return;
      started = true;
      try {
        db = await open();
        const [raw, feed] = await Promise.all([
          access(db, "preferences"),
          access(db, feedKey),
        ]);
        const prefs = restore(raw);
        const recent = matchingFeed(feed, prefs.interests, allowLive);
        if (feed && !recent)
          void access(db, feedKey, null).catch(() => set({ failed: true }));
        set({
          ...prefs,
          recent,
          ready: true,
        });
      } catch {
        set({ ready: true, failed: true });
      }
    },
    update(changes) {
      if (!get().ready) return;
      set(changes.interests ? { ...changes, recent: undefined } : changes);
      const { dark, interests, saved } = get();
      // Transactions on the same object store commit in creation order.
      if (db)
        void access(db, "preferences", { dark, interests, saved }).then(
          () => set({ failed: false }),
          () => set({ failed: true }),
        );
    },
    toggle(story) {
      const { saved, update } = get();
      update({
        saved: saved.some((item) => item.id === story.id)
          ? saved.filter((item) => item.id !== story.id)
          : [story, ...saved],
      });
    },
  }));
}
