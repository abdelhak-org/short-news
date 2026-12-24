import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Linking } from "react-native";
import { copy } from "./copy";
import { Feed } from "./Feed";
import { parseHeadlines } from "./headlines";

jest.mock("../../config/env", () => ({ personalPreview: true }));
jest.mock("expo-sqlite/kv-store", () => ({
  getItemSync: () => null,
  setItemSync: jest.fn(),
}));
afterEach(() => jest.restoreAllMocks());
const url = "https://news.google.com/rss/articles/example?oc=5";
const item = `<item><title>Test &amp; Beispiel - Zeitung</title><source>Zeitung</source><link>${url}</link><pubDate>Thu, 24 Dec 2026 18:19:09 GMT</pubDate></item>`;
const xml = `<rss><channel>${item}${item}${item.replace("news.google.com", "example.org")}</channel></rss>`;

test("RSS preview deduplicates results and rejects unexpected links and DTDs", () => {
  expect(parseHeadlines(xml)).toEqual([
    {
      url,
      title: "Test & Beispiel",
      publisher: "Zeitung",
      date: "2026-12-24T18:19:09.000Z",
    },
  ]);
  expect(() => parseHeadlines("<!DOCTYPE rss><rss/>")).toThrow();
});

test("Home preview reads directly from Google and opens the selected headline", async () => {
  const fetchMock = jest
    .spyOn(globalThis, "fetch")
    .mockResolvedValue({ ok: true, text: async () => xml } as Response);
  const open = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
  const client = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity } },
  });
  await render(
    <QueryClientProvider client={client}>
      <Feed tab="home" />
    </QueryClientProvider>,
  );
  expect(await screen.findByText("Test & Beispiel")).toBeOnTheScreen();
  expect(fetchMock.mock.calls[0][0]).toBe(
    "https://news.google.com/rss?hl=de&gl=DE&ceid=DE:de",
  );
  await fireEvent.press(screen.getByText(copy.en.source));
  expect(open).toHaveBeenCalledWith(url);
});
