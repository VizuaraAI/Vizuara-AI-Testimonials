import { loadPayload } from "../lib/load-payload.mjs";
import { renderPage } from "../lib/page.mjs";

// Served at "/" through a rewrite in vercel.json so the full review text is in
// the HTML that crawlers receive (no client-side rendering required).
export default async function handler(req, res) {
  const { payload, live } = await loadPayload();
  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader(
    "Cache-Control",
    live ? "public, s-maxage=900, stale-while-revalidate=3600" : "public, s-maxage=60, stale-while-revalidate=600",
  );
  res.status(200).send(renderPage(payload));
}
