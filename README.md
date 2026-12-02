# Vizuara AI Testimonials

Server-rendered testimonial website for Vizuara AI reviews.

Production URL:

https://reviews.vizuara.ai

The Vercel default domain (`vizuara-reviews.vercel.app`) permanently redirects (301) to the production URL via `vercel.json`. Do not link to or share the `*.vercel.app` URL.

## SEO

- `lib/page.mjs` declares `https://reviews.vizuara.ai/` as the canonical URL and adds the Open Graph, Twitter and JSON-LD tags.
- `robots.txt` and `sitemap.xml` are served from the site root. Add new public pages to `sitemap.xml`.
- Verify `reviews.vizuara.ai` as its own property in Google Search Console and submit `https://reviews.vizuara.ai/sitemap.xml`.

## Files

- `api/page.js` - Vercel serverless function that renders the whole page (reviews included) to HTML; served at `/` via a rewrite in `vercel.json`
- `lib/page.mjs` - the page template (head tags, JSON-LD, sections, header/footer links to vizuara.ai)
- `lib/render.mjs` - shared render helpers (review cards, video wall, themes, course pills, Course and VideoObject JSON-LD)
- `lib/load-payload.mjs` - fetches live Senja data, falls back to `reviews-data.json` on error or after 6s
- `styles.css`, `script.js` - styling and behaviour (reviews are in the server HTML in a scrollable masonry box; the script deals them into columns, handles the theme filter and the click-to-open review modal)
- `api/reviews.js` - JSON endpoint with the live Senja data (not linked from the page; blocked in `robots.txt`)
- `reviews-data.json` - generated fallback testimonial data used when the live API is unavailable
- `scripts/sync-senja.mjs` - pulls testimonials from the Senja API, applies public-site filters, and regenerates `reviews-data.json`
- `scripts/dev-server.mjs` - local preview server (`npm start`)
- `config/known-testimonials.json` - curated course labels for existing testimonials whose Senja text does not explicitly name the course
- `config/course-pages.json` - maps each review course label to its vizuara.ai course page (used for course-pill links and Course JSON-LD)
- `favicon.ico`, `apple-touch-icon.png`, `assets/` - branding copied from vizuara.ai

## Live Updates

Every request to `/` is rendered by `api/page.js` from live Senja data and cached at the edge (`s-maxage=900`, `stale-while-revalidate=3600`), so new reviews appear within about 15 minutes with no redeploy. The Vercel project must have this production environment variable:

- `SENJA_API_KEY`

If Senja is unreachable, slow, or returns nothing, the page is rendered from the checked-in `reviews-data.json` instead, so crawlers never get an empty page.

## Local Preview

```bash
npm start     # http://localhost:3000
npm run dev   # same, but restarts when code or config changes
```

Uses live data if `SENJA_API_KEY` or `env.local` is set, otherwise `reviews-data.json`.

## Course links

Course pills link to the matching page on vizuara.ai through `config/course-pages.json`. Labels not in that file (currently "ClawdBot / Autonomous Agents Workshop" and "Modern Robot Learning Bootcamp") render as plain text. To add a link, add an entry with `url`, `name`, and `description`. Set `"aggregateRating": true` on an entry only when the review label is exactly that course; this adds an `aggregateRating` to its Course JSON-LD.

## Social posts

`config/social-reviews.json` lists the LinkedIn posts shown in the "In the wild" section. To add one, add an entry with `platform`, `name`, `meta` (optional employer), `date`, `url` (clean post URL, no `utm_`/`rcm` parameters) and `text` (a short excerpt of the author's words, about 280 characters or fewer, shortened with `[…]`). `embed` (the `urn:li:share:…` or `urn:li:ugcPost:…` from LinkedIn's "Embed this post") is used for the tiles: LinkedIn's official iframes. Set `WALL_TILE` to `"text"` in `lib/render.mjs` to show quote cards from `text` instead (lighter, and the words are readable by search engines).

The section is a wall of posts in 2D columns that drift up and down (opposite directions on alternate columns). Each column is exactly 504px wide, LinkedIn's embed width, so the `height` values fit the posts: 1 column under 1100px, 2 columns from 1100px, 3 from 1620px. Every column lists all the posts, starting at a different one. The posts are not marked up as schema.org `Review`.

## Fonts

Figtree and Geist Mono are self-hosted (latin subset) in `assets/fonts/` and declared in `styles.css`.

## Optional GitHub Secrets

Only needed if manually running the GitHub fallback sync workflow:

- `SENJA_API_KEY`
- `VERCEL_TOKEN`

## Local Sync

Create `env.local` with the Senja API key, then run:

```bash
npm run sync:senja   # rewrites reviews-data.json
```

Do not commit `env.local`.

## Filtering Rules

### Video wall

Videos come from Senja as Mux MP4 URLs. `orderedVideos()` puts learners with a role/company first. The first video is the featured player, the next 4 are the "up next" rail (clicking one swaps it into the player), and the rest are a thumbnail grid whose tiles open in the shared modal with the transcript (looked up from the written-review card with the same id). Thumbnails are Mux still frames (`image.mux.com/<playback id>/thumbnail.jpg`); no video loads until a click. Each video also gets a schema.org `VideoObject` in the JSON-LD.

The sync excludes internal/self-testimonials, Prakash Srinivasan, VIDESH/SOP/resume/admissions-prep testimonials, AI High School Researcher videos, application-related videos, and video rows without a confident AI/ML program signal.
