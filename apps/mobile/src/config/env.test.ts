import { apiUrl } from "./env";

test("mobile uses the archive without a public URL and normalizes URL prefixes", () => {
  expect(apiUrl(" ")).toBeUndefined();
  expect(apiUrl("http://10.0.2.2:3000/")).toBe("http://10.0.2.2:3000");
  expect(apiUrl("https://example.test/api/")).toBe("https://example.test/api");
});
test("mobile rejects malformed URLs and embedded credentials", () => {
  for (const url of [
    "invalid",
    "file:///test",
    "https://user:password@example.test",
    "https://example.test/?token=secret",
  ])
    expect(() => apiUrl(url)).toThrow(/EXPO_PUBLIC_API_URL/);
});
