import { buildPayload } from "../scripts/sync-senja.mjs";
import fallback from "../reviews-data.json" with { type: "json" };

const LIVE_TIMEOUT_MS = 6000;

/**
 * Live Senja data, or the committed reviews-data.json snapshot when Senja is
 * unreachable, slow, unconfigured, or returns nothing. Crawlers must never get
 * an empty or error page.
 */
export async function loadPayload() {
  let timer;
  try {
    const payload = await Promise.race([
      buildPayload(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("Senja request timed out")), LIVE_TIMEOUT_MS);
      }),
    ]);
    if (Array.isArray(payload?.reviews) && payload.reviews.length > 0) return { payload, live: true };
    console.warn("Senja returned no reviews; using reviews-data.json fallback.");
  } catch (error) {
    console.warn(`Using reviews-data.json fallback: ${error instanceof Error ? error.message : error}`);
  } finally {
    clearTimeout(timer);
  }
  return { payload: fallback, live: false };
}
