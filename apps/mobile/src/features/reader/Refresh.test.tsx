import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { archive } from "../../../../../shared/archive";
import { copy } from "./copy";
import { Feed } from "./Feed";
import { fetchFeed, useReader } from "./reader";

jest.mock("expo-sqlite/kv-store", () => ({
  getItemSync: () => null,
  setItemSync: jest.fn(),
}));
jest.mock("./reader", () => ({
  ...jest.requireActual("./reader"),
  baseUrl: "https://example.test",
  fetchFeed: jest
    .fn()
    .mockRejectedValueOnce(Error("offline"))
    .mockResolvedValueOnce([]),
}));

test("refresh failure retains articles and a successful empty retry clears them", async () => {
  const client = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity } },
  });
  useReader.getState().update({ interests: ["sports"] });
  await render(
    <QueryClientProvider client={client}>
      <Feed tab="home" />
    </QueryClientProvider>,
  );
  expect(await screen.findByText(copy.en.error)).toBeOnTheScreen();
  expect(screen.getByText(archive[0].text.en[0])).toBeOnTheScreen();
  await fireEvent.press(screen.getByText(copy.en.retry));
  expect(await screen.findByText(copy.en.empty)).toBeOnTheScreen();
  expect(screen.queryByText(copy.en.error)).toBeNull();
});

test("a pending initial request displays a labeled loading state", async () => {
  jest.mocked(fetchFeed).mockImplementationOnce(() => new Promise(() => {}));
  const client = new QueryClient({
    defaultOptions: { queries: { gcTime: Infinity } },
  });
  await render(
    <QueryClientProvider client={client}>
      <Feed tab="home" />
    </QueryClientProvider>,
  );
  expect(
    screen.getByRole("progressbar", { name: copy.en.loading }),
  ).toBeOnTheScreen();
  expect(screen.queryByText(copy.en.empty)).toBeNull();
});
