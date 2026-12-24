import Storage from "expo-sqlite/kv-store";
import { create } from "zustand";
import {
  archive,
  isStory,
  type Language,
  type Story,
  type Topic,
  topics,
} from "../../../../../shared/archive";
import { baseUrl } from "../../config/env";
import { languages } from "./copy";

export type Preferences = {
  language: Language;
  interests: Topic[];
  saved: string[];
  dark: boolean;
  snapshots?: Story[];
};
const defaults: Preferences = {
  language: "en",
  interests: [],
  saved: [],
  dark: false,
};
const key = "reader-v1";

export function toggle<T>(items: T[], value: T) {
  return items.includes(value)
    ? items.filter((item) => item !== value)
    : [...items, value];
}

export function createReader() {
  let prefs = defaults;
  let failed = false;
  try {
    const raw = Storage.getItemSync(key);
    if (raw) {
      const data = JSON.parse(raw);
      if (
        languages.includes(data.language) &&
        Array.isArray(data.interests) &&
        Array.isArray(data.saved) &&
        typeof data.dark === "boolean"
      ) {
        prefs = {
          language: data.language,
          dark: data.dark,
          saved: data.saved.filter((id: unknown) => typeof id === "string"),
          ...(Array.isArray(data.snapshots)
            ? { snapshots: data.snapshots.filter(isStory) }
            : {}),
          interests: topics.filter((t) => data.interests.includes(t)),
        };
      }
    }
  } catch {
    failed = true;
  }
  return create<{
    prefs: Preferences;
    failed: boolean;
    update: (changes: Partial<Preferences>) => void;
  }>((set, get) => ({
    prefs,
    failed,
    update(changes) {
      const next = { ...get().prefs, ...changes };
      try {
        Storage.setItemSync(key, JSON.stringify(next));
        set({ prefs: next, failed: false });
      } catch {
        set({ prefs: next, failed: true });
      }
    },
  }));
}
export const useReader = createReader();
export function bookmark(prefs: Preferences, story: Story) {
  const saved = toggle(prefs.saved, story.id);
  const snapshots = (prefs.snapshots ?? []).filter((s) => s.id !== story.id);
  if (saved.includes(story.id) && !archive.some((s) => s.id === story.id))
    snapshots.push(story);
  return { saved, snapshots };
}
export { baseUrl };
export async function fetchFeed(
  signal: AbortSignal,
  interests: Topic[],
  endpoint = baseUrl,
): Promise<Story[]> {
  if (!endpoint) return archive;
  const query = interests.length ? `?topics=${interests.join(",")}` : "";
  const response = await fetch(`${endpoint}/feed${query}`, { signal });
  if (!response.ok) throw Error("Feed unavailable");
  const items: unknown = await response.json();
  if (
    !Array.isArray(items) ||
    items.length > 30 ||
    !items.every(isStory) ||
    new Set(items.map((s) => s.id)).size !== items.length
  )
    throw Error("Invalid feed");
  return items;
}
