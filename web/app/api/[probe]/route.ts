// Forward only the two public probes. No browser cookies go to the API.
export async function GET(
  _: Request,
  { params }: { params: Promise<{ probe: string }> },
) {
  const { probe } = await params;
  if (probe !== "health" && probe !== "ready")
    return new Response(null, { status: 404 });
  const url = process.env.API_URL || "http://127.0.0.1:8000";
  try {
    const res = await fetch(url + "/api/" + probe, {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(9500),
    });
    const expected = probe === "health" ? "ok" : "ready";
    if (res.ok && (await res.json()).status === expected)
      return Response.json(
        { status: expected },
        { headers: { "Cache-Control": "no-store" } },
      );
  } catch {
    /* No upstream errors in public responses. */
  }
  console.error(JSON.stringify({ event: "api_probe_failed", probe }));
  return Response.json(
    { status: "unavailable" },
    { status: 503, headers: { "Cache-Control": "no-store" } },
  );
}
