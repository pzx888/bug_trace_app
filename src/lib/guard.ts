export function rejectCrossSite(request: Request): Response | null {
  const site = request.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") return null;
  if (site === null) {
    const origin = request.headers.get("origin");
    if (origin && origin !== "null") return null;
  }
  return Response.json(
    { error: "cross_site" },
    { status: 403, headers: { "cache-control": "private, no-store" } },
  );
}

export function json(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}

export async function readJson(
  request: Request,
): Promise<{ ok: true; value: unknown } | { ok: false; error: "invalid_json" | "too_large" }> {
  const declared = request.headers.get("content-length");
  if (declared !== null && Number(declared) > 50_000) return { ok: false, error: "too_large" };
  const raw = await request.text();
  if (raw.length > 50_000) return { ok: false, error: "too_large" };
  try {
    return { ok: true, value: JSON.parse(raw) as unknown };
  } catch {
    return { ok: false, error: "invalid_json" };
  }
}

export function withNoStore(response: Response): Response {
  const headers = new Headers(response.headers);
  headers.set("cache-control", "private, no-store");
  return new Response(response.body, { status: response.status, headers });
}
