export const apiOrigin = new URL(
  process.env.API_ORIGIN || "http://127.0.0.1:3000",
).origin;
export const siteOrigin = new URL(
  process.env.SITE_ORIGIN || "http://localhost:3001",
);
