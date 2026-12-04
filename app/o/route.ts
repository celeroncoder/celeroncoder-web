// Same-origin Faro collector proxy (ad blockers block grafana.net).
// Forwards only the headers Faro needs, so site cookies (e.g. the Payload
// session) never reach the collector.
const FORWARD_HEADERS = [
  "content-type",
  "content-encoding",
  "x-faro-session-id",
  "idempotency-key",
  "user-agent",
];
const RETURN_HEADERS = ["x-faro-session-status", "retry-after"];

export async function POST(request: Request) {
  const collectorUrl = process.env.NEXT_PUBLIC_FARO_URL;
  if (!collectorUrl) return new Response(null, { status: 404 });

  const headers = new Headers();
  for (const name of FORWARD_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const clientIp =
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (clientIp) headers.set("x-forwarded-for", clientIp);

  let upstream: Response;
  try {
    upstream = await fetch(collectorUrl, {
      method: "POST",
      headers,
      body: await request.arrayBuffer(),
      signal: AbortSignal.timeout(3000),
    });
  } catch {
    // Collector slow or unreachable: give up instead of holding the function open.
    return new Response(null, { status: 504 });
  }

  const responseHeaders = new Headers();
  for (const name of RETURN_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }
  return new Response(null, { status: upstream.status, headers: responseHeaders });
}
