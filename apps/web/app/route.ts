import type { NextRequest } from "next/server";
import { preferredLanguage } from "../lib/locale";
export function GET(request: NextRequest) {
  const locale = preferredLanguage(
    request.cookies.get("locale")?.value,
    request.headers.get("accept-language") ?? "",
  );
  return new Response(null, {
    status: 307,
    headers: { Location: `/${locale}`, "Cache-Control": "private, no-store" },
  });
}
