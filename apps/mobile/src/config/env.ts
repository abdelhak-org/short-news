export function apiUrl(raw?: string) {
  const value = raw?.trim();
  if (!value) return undefined;
  try {
    const url = new URL(value);
    if (
      ["https:", "http:"].includes(url.protocol) &&
      url.hostname &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash
    )
      return url.href.replace(/\/+$/, "");
  } catch {}
  throw Error(
    "EXPO_PUBLIC_API_URL must be an HTTP(S) base URL without credentials, query or fragment",
  );
}

// Expo inlines public variables only when accessed by their literal name.
export const baseUrl = apiUrl(process.env.EXPO_PUBLIC_API_URL);

// Personal RSS reading is opt-in and unavailable in release builds.
export const personalPreview =
  __DEV__ && process.env.EXPO_PUBLIC_PERSONAL_RSS === "1";
