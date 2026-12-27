import { apiOrigin } from "../../../lib/origins";
export async function GET(request: Request) {
  try {
    const upstream = await fetch(
      `${apiOrigin}/feed${new URL(request.url).search}`,
      {
        signal: AbortSignal.any([request.signal, AbortSignal.timeout(8000)]),
        cache: "no-store",
        redirect: "error",
      },
    );
    return new Response(upstream.body, {
      status: upstream.status,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return Response.json({ error: "Feed unavailable" }, { status: 503 });
  }
}
