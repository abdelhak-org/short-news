import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Linking } from "react-native";
import { archive, topics } from "../../../../../shared/archive";
import { copy, languages } from "./copy";
import { pageStops } from "./Feed";
import { bookmark, createReader, fetchFeed, useReader } from "./reader";
import { Welcome } from "./Welcome";

jest.mock("expo-sqlite/kv-store", () => {
  let value: string | null = null;
  return {
    getItemSync: () => value,
    setItemSync: (_: string, next: string) => {
      value = next;
    },
  };
});
beforeEach(() => {
  useReader.setState(useReader.getInitialState());
});
afterEach(() => jest.restoreAllMocks());
const press = (label: string) => fireEvent.press(screen.getByText(label));
async function start() {
  const client = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity } },
  });
  await render(
    <QueryClientProvider client={client}>
      <Welcome />
    </QueryClientProvider>,
  );
}

test.each(languages)("onboarding to saved reading in %s", async (lang) => {
  const t = copy[lang];
  const story = archive.find((s) => s.id === "webb-2022");
  if (!story) throw Error("Missing sample");
  const open = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
  await start();
  await press(t.language);
  expect(screen.getByRole("button", { name: t.start })).toBeDisabled();
  await press(t.topics.science);
  await fireEvent.press(screen.getByRole("button", { name: t.dark }));
  await press(t.start);
  expect(screen.getByText(story.text[lang][1])).toBeOnTheScreen();
  await press(t.source);
  expect(open).toHaveBeenCalledWith(story.url);
  await press(t.save);
  expect(createReader().getState().prefs).toEqual({
    language: lang,
    dark: true,
    interests: ["science"],
    saved: [story.id],
    snapshots: [],
  });
  await press(t.saved);
  expect(screen.getByText(story.text[lang][0])).toBeOnTheScreen();
  await press(t.remove);
  expect(screen.getByText(t.none)).toBeOnTheScreen();
  expect(createReader().getState().prefs.saved).toEqual([]);
});

test("multi-select, settings and exploration have independent filters", async () => {
  const t = copy.en;
  await start();
  await press(t.topics.science);
  await press(t.topics.cars);
  await press(t.start);
  expect(screen.getAllByText(t.source)).toHaveLength(2);
  await press(t.settings);
  await press(t.topics.cars);
  await press(t.apply);
  expect(screen.getAllByText(t.source)).toHaveLength(1);
  await press(t.explore);
  await press(t.topics.health);
  expect(screen.getByText(archive[0].text.en[0])).toBeOnTheScreen();
});
test("all categories have samples with summaries of 50–70 words", () => {
  for (const topic of topics)
    expect(archive.some((s) => s.topics.includes(topic))).toBe(true);
  for (const s of archive)
    for (const lang of languages) {
      const length = s.text[lang][1].split(/\s+/).length;
      expect(length).toBeGreaterThanOrEqual(50);
      expect(length).toBeLessThanOrEqual(70);
    }
});
test("swipe stops include the bottom of oversized cards", () => {
  expect(pageStops([0, 600, 1200], 600)).toEqual([0, 600, 1200]);
  expect(pageStops([0, 700, 1300], 600)).toEqual([0, 100, 700, 1300]);
});

test("remote bookmarks survive restart without the source feed", async () => {
  const story = { ...archive[0], sample: false, id: "server-only" };
  const { prefs, update } = useReader.getState();
  update({ ...bookmark(prefs, story), interests: ["sports"] });
  useReader.setState({ prefs: createReader().getState().prefs });
  await start();
  await press(copy.en.saved);
  expect(screen.getByText(story.text.en[0])).toBeOnTheScreen();
  expect(screen.getByText(copy.en.remove)).toBeOnTheScreen();
  await press(copy.en.remove);
  expect(createReader().getState().prefs.snapshots).toEqual([]);
});

test("mobile requests full stories by interest and rejects unsafe source links", async () => {
  const story = { ...archive[0], id: "remote", sample: false };
  const request = jest
    .spyOn(globalThis, "fetch")
    .mockResolvedValueOnce({ ok: true, json: async () => [story] } as Response)
    .mockResolvedValueOnce({
      ok: true,
      json: async () => [{ ...story, url: "file:///invalid" }],
    } as Response);
  const signal = new AbortController().signal;
  expect(
    await fetchFeed(signal, ["sports", "world"], "https://example.test"),
  ).toEqual([story]);
  expect(request).toHaveBeenCalledWith(
    "https://example.test/feed?topics=sports,world",
    { signal },
  );
  await expect(fetchFeed(signal, [], "https://example.test")).rejects.toThrow(
    "Invalid feed",
  );
});

test("selection count and reading action follow topic toggles", async () => {
  await start();
  await press(copy.en.topics.world);
  expect(screen.getByText(`1 / ${topics.length}`)).toBeOnTheScreen();
  await press(copy.en.topics.world);
  expect(screen.getByText(`0 / ${topics.length}`)).toBeOnTheScreen();
  expect(screen.getByRole("button", { name: copy.en.start })).toBeDisabled();
});

test("a broken publisher image leaves the saved article readable", async () => {
  const story = {
    ...archive[0],
    id: "image-test",
    sample: false,
    imageUrl: "https://example.test/cover.jpg",
  };
  useReader
    .getState()
    .update({ interests: ["sports"], saved: [story.id], snapshots: [story] });
  await start();
  await press(copy.en.saved);
  await fireEvent(screen.getByTestId("story-cover"), "error");
  expect(screen.queryByTestId("story-cover")).toBeNull();
  expect(screen.getByText(story.text.en[1])).toBeOnTheScreen();
});

test("archive artwork fits the responsive story frame", async () => {
  useReader.getState().update({ interests: ["science"] });
  await start();
  expect(screen.getByTestId("cover-frame")).toHaveStyle({
    width: "100%",
    aspectRatio: 2.4,
    overflow: "hidden",
  });
  const image = screen.getByTestId("story-cover");
  expect(image).toHaveStyle({ width: "100%", height: "100%" });
  expect(image.props.resizeMode).toBe("contain");
});

test.each(languages)(
  "header follows tabs and switches themes in %s",
  async (language) => {
    const t = copy[language];
    useReader.getState().update({ language, interests: ["science"] });
    await start();
    expect(screen.getByRole("header", { name: t.brand })).toBeOnTheScreen();
    expect(screen.queryByRole("button", { name: t.refresh })).toBeNull();
    await fireEvent.press(screen.getByRole("button", { name: t.dark }));
    expect(createReader().getState().prefs.dark).toBe(true);
    for (const name of [t.explore, t.saved, t.settings]) {
      await fireEvent.press(screen.getByRole("button", { name }));
      expect(screen.getByRole("header", { name })).toBeOnTheScreen();
    }
    await fireEvent.press(screen.getByRole("button", { name: t.light }));
    expect(createReader().getState().prefs.dark).toBe(false);
  },
);
