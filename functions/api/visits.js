// One shared total. No visitor records or identifiers.
export async function onRequest({ request, env }) {
  const url = new URL(request.url);
  const headers = new Headers({ "Cache-Control": "no-store" });
  if (url.hostname !== "larpnotes.pages.dev" || !env.VISITS) {
    return new Response(null, { status: 404, headers });
  }
  const write = request.method === "POST";
  if (write && (request.headers.get("Origin") !== url.origin ||
      request.headers.get("X-Visit") !== "1")) {
    return new Response(null, { status: 403, headers });
  }
  if (!write && request.method !== "GET") {
    return new Response(null, { status: 405, headers });
  }
  const recent = /(?:^|;\s*)__Host-visit=1(?:;|$)/.test(request.headers.get("Cookie") || "");
  const query = env.VISITS.prepare(write && !recent
    ? "INSERT INTO visits (id,total) VALUES (1,1) ON CONFLICT(id) DO UPDATE SET total=total+1 RETURNING total"
    : "SELECT total FROM visits WHERE id=1");
  let row;
  try {
    row = await query.first();
  } catch (error) {
    if (!String(error).includes("no such table: visits")) throw error;
    await env.VISITS.prepare("CREATE TABLE IF NOT EXISTS visits (id INTEGER PRIMARY KEY, total INTEGER NOT NULL)").run();
    row = await query.first();
  }
  if (write) headers.set("Set-Cookie", "__Host-visit=1; Path=/; Max-Age=1800; HttpOnly; Secure; SameSite=Lax");
  return Response.json({ total: row?.total ?? 0 }, { headers });
}
