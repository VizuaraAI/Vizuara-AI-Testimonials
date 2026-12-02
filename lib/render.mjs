import courseCatalog from "../config/course-pages.json" with { type: "json" };
import socialReviews from "../config/social-reviews.json" with { type: "json" };

export const SITE_URL = "https://reviews.vizuara.ai/";
export const MAIN_URL = "https://vizuara.ai/";
export const COURSES_URL = `${MAIN_URL}courses/`;
export const ORG_ID = `${MAIN_URL}#organization`;

// Featured video + a rail of "up next" thumbnails; the remaining videos go in a grid below.
export const VIDEO_RAIL_COUNT = 4;
export const VIDEO_GRID_INITIAL = 6;
const MIN_RATINGS_FOR_AGGREGATE = 3;

export const themeDefinitions = [
  {
    label: "Research",
    terms: ["research", "paper", "publication", "researcher"],
    note: "Learners mention papers, independent research, publications, and research-grade depth.",
  },
  {
    label: "LLMs",
    terms: ["llm", "large language model", "token", "genai"],
    note: "Reviews include LLM fundamentals, token prediction, context engineering, and GenAI systems.",
  },
  {
    label: "RAG",
    terms: ["rag", "chunking", "embedding", "vector"],
    note: "Production RAG, chunking, embeddings, vector databases, and deployment show up often.",
  },
  {
    label: "Practical",
    terms: ["practical", "coding", "assignment", "hands on", "hands-on"],
    note: "Learners consistently value coding, assignments, live demos, and usable engineering trade-offs.",
  },
  {
    label: "Agents",
    terms: ["agent", "agentic", "tool calling", "autonomous"],
    note: "Agentic AI, tools, memory, frameworks, and production agent design are recurring themes.",
  },
  {
    label: "Confidence",
    terms: ["confidence", "confident", "self-assurance"],
    note: "Several reviews describe gaining confidence to enter a new domain or build independently.",
  },
  {
    label: "Hands-on",
    terms: ["hands on", "hands-on", "implemented", "lab"],
    note: "Hands-on work appears across robotics, GPU systems, RAG, coding agents, and vision.",
  },
  {
    label: "Robotics",
    terms: ["robot", "robotics", "physical ai", "autonomy"],
    note: "Robot learning, SO-101 arms, Physical AI, autonomy, and field robotics appear in reviews.",
  },
];

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function initials(name) {
  return String(name ?? "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();
}

function starsHtml(rating) {
  if (!rating || rating <= 0) return "";
  const label = `${rating} out of 5 stars`;
  return `<span class="stars" role="img" aria-label="${escapeHtml(label)}">${"★★★★★".slice(0, Math.round(rating))}</span>`;
}

function personMetaHtml(review) {
  const meta = [review.role, review.company].filter(Boolean).join(" · ");
  return meta ? `<span class="person-meta">${escapeHtml(meta)}</span>` : "";
}

export function impactTags(review) {
  const haystack = `${review.title} ${review.text} ${review.course}`.toLowerCase();
  const tags = [];
  if (/(clarity|clear|simple|understand|intuition|first principle|visual)/.test(haystack)) tags.push("clarity");
  if (/(hands on|hands-on|coding|assignment|implemented|lab|practical)/.test(haystack)) tags.push("hands-on");
  if (/(research|paper|publication|scientist|phd|arxiv)/.test(haystack)) tags.push("research");
  if (/(production|deploy|system|scale|gpu|pipeline|industry|real-world|real world)/.test(haystack)) tags.push("production");
  return [...new Set(tags)];
}

export function normalizeDataset(dataset) {
  const reviews = Array.isArray(dataset?.reviews) ? dataset.reviews : [];
  const ratings = reviews.map((r) => r.rating).filter((x) => typeof x === "number" && x > 0);
  const computed = {
    totalReviews: reviews.length,
    textReviews: reviews.filter((r) => r.text && r.type !== "video").length,
    videoReviews: reviews.filter((r) => r.videoUrl).length,
    ratedReviews: ratings.length,
    averageRating: ratings.length ? Number((ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(2)) : 0,
    fiveStarReviews: ratings.filter((x) => x === 5).length,
  };
  return { reviews, stats: { ...computed, ...(dataset?.stats || {}) } };
}

function monthYear(isoLike) {
  const date = new Date(String(isoLike).replace(" ", "T").replace(/\+00$/, "Z"));
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

export function dateRangeLabel(reviews) {
  const times = reviews
    .map((r) => r.date)
    .filter(Boolean)
    .sort();
  if (!times.length) return "";
  const first = monthYear(times[0]);
  const last = monthYear(times.at(-1));
  if (!first || !last) return "";
  return first === last ? first : `${first} to ${last}`;
}

export function coursePill(label, extraClass = "") {
  const course = courseCatalog[label];
  const className = `course-pill${extraClass ? ` ${extraClass}` : ""}`;
  if (!course) return `<span class="${className}">${escapeHtml(label)}</span>`;
  return `<a class="${className}" href="${escapeHtml(course.url)}" title="View the ${escapeHtml(course.name)} course on vizuara.ai">${escapeHtml(label)}</a>`;
}

function avatarHtml(review) {
  if (!review.avatar) return escapeHtml(initials(review.name));
  return `<img src="${escapeHtml(review.avatar)}" alt="" width="40" height="40" loading="lazy" referrerpolicy="no-referrer" />`;
}

// The full text is rendered once. On the page, script.js clamps long reviews to a few
// lines and adds a "Read more" toggle; without JavaScript the whole text just shows.
function reviewBody(review) {
  const content = review.text || review.title || "";
  return content ? `<p class="review-text">${escapeHtml(content)}</p>` : "";
}

export function renderThemeChips(reviews) {
  return themeDefinitions
    .map((theme) => ({
      ...theme,
      count: reviews.filter((review) =>
        theme.terms.some((term) => `${review.title} ${review.text} ${review.course}`.toLowerCase().includes(term)),
      ).length,
    }))
    .sort((a, b) => b.count - a.count)
    .map(
      (theme) =>
        `<li class="theme-chip" title="${escapeHtml(theme.note)}"><span>${escapeHtml(theme.label)}</span><strong>${theme.count}</strong></li>`,
    )
    .join("");
}

function reviewCard(review) {
  const tags = impactTags(review);
  // The player lives in the video gallery; written cards keep the transcript only.
  const videoBadge = review.videoUrl ? `<a class="video-badge" href="#videos">▶ Video review</a>` : "";
  return `
        <article class="review-card ${review.hasVideo && !review.text ? "video-only" : ""}" data-id="${escapeHtml(review.id ?? "")}" data-tags="${tags.join(" ")}">
          <div>
            <div class="card-head">
              ${coursePill(review.course)}
              ${starsHtml(review.rating)}
            </div>
            ${review.title ? `<h4 class="review-title">${escapeHtml(review.title)}</h4>` : ""}
            ${reviewBody(review)}
            <div class="tag-row">
              ${videoBadge}
              ${tags.map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`).join("")}
            </div>
          </div>
          <footer class="review-person">
            <span class="avatar">${avatarHtml(review)}</span>
            <span>
              <span class="person-name">${escapeHtml(review.name)}</span>
              ${personMetaHtml(review)}
            </span>
          </footer>
        </article>
      `;
}

const REVIEW_FILTERS = [
  { key: "clarity", label: "Clarity" },
  { key: "hands-on", label: "Hands-on" },
  { key: "research", label: "Research" },
  { key: "production", label: "Production" },
];

export function renderReviewFilters(reviews) {
  const written = reviews.filter((review) => review.text || review.title);
  const counts = (key) => written.filter((review) => impactTags(review).includes(key)).length;
  const all = `<button class="active" data-filter="all" type="button" aria-pressed="true">All <span>${written.length}</span></button>`;
  return (
    all +
    REVIEW_FILTERS.map(
      (f) => `<button data-filter="${f.key}" type="button" aria-pressed="false">${f.label} <span>${counts(f.key)}</span></button>`,
    ).join("")
  );
}

// Every review is in the HTML, in order. Without JavaScript the browser flows them into CSS columns;
// script.js deals them into masonry columns (shortest first) so expanding one card moves nothing else.
export function renderReviewMasonry(reviews) {
  return reviews
    .filter((review) => review.text || review.title)
    .map(reviewCard)
    .join("");
}

/**
 * Public LinkedIn posts (config/social-reviews.json) shown with LinkedIn's official
 * embed iframes. They load lazily, and each one has a plain link to the original post
 * underneath (also the fallback if a browser or blocker stops the embed).
 * Deliberately not marked up as schema.org Review: Google ignores reviews an
 * organization publishes about itself.
 */
const LINKEDIN_LOGO = `<svg class="wall-logo" viewBox="0 0 24 24" width="22" height="22" role="img" aria-label="LinkedIn"><rect width="24" height="24" rx="4" fill="#0a66c2"/><text x="12" y="17.5" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="14" font-weight="700" fill="#fff">in</text></svg>`;

const WALL_COLUMNS = 3;
// "embed": LinkedIn's official iframe in each tile. "text": a short quote card (crawlable, much lighter).
const WALL_TILE = "embed";
const EMBED_TILE_HEIGHT = 480;

function shortDate(iso) {
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
}

function embedTile(post, { copy = false } = {}) {
  // data-src: script.js sets src once the wall is near the viewport (the <noscript> copy covers no-JS).
  const embedUrl = `https://www.linkedin.com/embed/feed/update/${escapeHtml(post.embed)}?collapsed=1`;
  return `
          <div class="wall-cell"${copy ? ' aria-hidden="true"' : ""}>
            <article class="wall-tile is-embed" style="height: ${Number(post.height) || EMBED_TILE_HEIGHT}px">
              <iframe
                data-src="${embedUrl}"
                loading="lazy"
                allowfullscreen${copy ? ' tabindex="-1"' : ""}
                title="${escapeHtml(post.platform)} post by ${escapeHtml(post.name)}"
              ></iframe>
              <noscript><iframe src="${embedUrl}" title="${escapeHtml(post.platform)} post by ${escapeHtml(post.name)}"></iframe></noscript>
            </article>
          </div>`;
}

function wallTile(post, { copy = false } = {}) {
  if (WALL_TILE === "embed" && post.embed) return embedTile(post, { copy });
  const tab = copy ? ' tabindex="-1"' : "";
  const date = shortDate(post.date);
  return `
          <div class="wall-cell"${copy ? ' aria-hidden="true"' : ""}>
            <article class="wall-tile">
              <header class="wall-who">
                <span class="wall-avatar" aria-hidden="true">${escapeHtml(initials(post.name))}</span>
                <span class="wall-name">
                  <strong>${escapeHtml(post.name)}</strong>
                  ${post.meta ? `<span>${escapeHtml(post.meta)}</span>` : ""}
                </span>
                ${LINKEDIN_LOGO}
              </header>
              <blockquote cite="${escapeHtml(post.url)}">${escapeHtml(post.text)}</blockquote>
              <footer>
                ${date ? `<time datetime="${escapeHtml(post.date)}">${escapeHtml(date)}</time>` : "<span></span>"}
                <a href="${escapeHtml(post.url)}" target="_blank" rel="noopener noreferrer"${tab}>View on ${escapeHtml(post.platform)} ↗</a>
              </footer>
            </article>
          </div>`;
}

/**
 * A wall of LinkedIn posts in plain columns that drift up and down (alternate columns in
 * opposite directions; see .wall-col in styles.css). Every column lists all the posts, each
 * column starting at a different one, so any number of visible columns shows every post.
 * Only the first column is the "real" list: the others are hidden from assistive tech and
 * can't be tabbed to. Not marked up as schema.org Review: Google ignores reviews an
 * organization publishes about itself.
 */
export function renderSocialCards() {
  const count = socialReviews.length;
  if (!count) return "";
  const step = Math.max(1, Math.floor(count / WALL_COLUMNS));
  return Array.from({ length: WALL_COLUMNS }, (_, column) => {
    const tiles = Array.from({ length: count }, (_, row) =>
      wallTile(socialReviews[(row + column * step) % count], { copy: column > 0 }),
    );
    return `
        <div class="wall-col">${tiles.join("")}
        </div>`;
  }).join("");
}

// Videos with a named role/company lead (they carry more weight as social proof); otherwise newest first.
export function orderedVideos(reviews) {
  const withVideo = reviews.filter((review) => review.videoUrl);
  const known = (review) => (review.company || review.role ? 0 : 1);
  return withVideo
    .map((review, index) => ({ review, index }))
    .sort((a, b) => known(a.review) - known(b.review) || a.index - b.index)
    .map(({ review }) => review);
}

// Mux serves a public still frame for every video; the playback id is in the stream URL.
export function videoThumbnail(review, width = 640) {
  const id = String(review.videoUrl ?? "").match(/^https:\/\/stream\.mux\.com\/([^/]+)\//)?.[1];
  return id ? `https://image.mux.com/${id}/thumbnail.jpg?width=${width}&time=3` : "";
}

function videoCaptionHtml(review) {
  return `
    <div class="card-head">
      ${coursePill(review.course)}
      ${starsHtml(review.rating)}
    </div>
    <div class="review-person">
      <span class="avatar">${avatarHtml(review)}</span>
      <span>
        <span class="person-name">${escapeHtml(review.name)}</span>
        ${personMetaHtml(review)}
      </span>
    </div>`;
}

const PLAY_ICON = `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg>`;

function thumbHtml(review, { lazy = true } = {}) {
  const src = videoThumbnail(review, 640);
  return `<span class="thumb">${src ? `<img src="${escapeHtml(src)}" alt="" width="640" height="360" ${lazy ? 'loading="lazy"' : ""} decoding="async" />` : ""}<span class="thumb-play">${PLAY_ICON}</span></span>`;
}

function videoLinkText(review) {
  return `<strong>${escapeHtml(review.name)}</strong>${personMetaHtml(review)}`;
}

export function renderVideoSection(reviews) {
  const videos = orderedVideos(reviews);
  if (!videos.length) return "";
  const [featured] = videos;
  const rail = videos.slice(1, 1 + VIDEO_RAIL_COUNT);
  const grid = videos.slice(1 + VIDEO_RAIL_COUNT);
  const poster = videoThumbnail(featured, 1280);

  // Everything the script needs to swap or open a video (transcripts come from the written cards).
  const data = videos.map((review) => ({
    id: review.id ?? "",
    name: review.name,
    videoUrl: review.videoUrl,
    poster: videoThumbnail(review, 1280),
    thumb: videoThumbnail(review, 640),
    hasText: Boolean(review.text),
    caption: videoCaptionHtml(review),
  }));

  return `
        <div class="video-stage" id="videoStage">
          <div class="video-main">
            <div class="video-player" id="videoPlayer">
              ${poster ? `<img src="${escapeHtml(poster)}" alt="Video review by ${escapeHtml(featured.name)}" width="1280" height="720" loading="lazy" decoding="async" />` : ""}
              <a class="play-btn" id="videoPlay" href="${escapeHtml(featured.videoUrl)}" aria-label="Play video review by ${escapeHtml(featured.name)}">${PLAY_ICON}</a>
            </div>
            <div class="video-caption" id="videoCaption">${videoCaptionHtml(featured)}</div>
          </div>
          <div class="video-rail" id="videoRail" aria-label="More video reviews">
            ${rail
              .map(
                (review, slot) => `
            <a class="rail-item" href="${escapeHtml(review.videoUrl)}" data-slot="${slot}" data-index="${slot + 1}" aria-label="Play video review by ${escapeHtml(review.name)}">
              ${thumbHtml(review)}
              <span class="rail-text">${videoLinkText(review)}</span>
            </a>`,
              )
              .join("")}
          </div>
        </div>
        ${
          grid.length
            ? `<div class="video-grid is-initial" id="videoGrid">${grid
                .map(
                  (review, i) => `
          <a class="video-tile" href="${escapeHtml(review.videoUrl)}" data-index="${i + 1 + VIDEO_RAIL_COUNT}" aria-haspopup="dialog" aria-label="Play video review by ${escapeHtml(review.name)}">
            ${thumbHtml(review)}
            <span class="tile-body">
              <span class="tile-course">${escapeHtml(review.course ?? "")}</span>
              <span class="tile-who">${videoLinkText(review)}</span>
            </span>
          </a>`,
                )
                .join("")}</div>`
            : ""
        }
        <script type="application/json" id="videoData">${JSON.stringify(data).replaceAll("<", "\\u003c")}</script>`;
}

// schema.org VideoObject nodes (thumbnail, upload date and file URL are all real data).
export function videoNodes(reviews) {
  return orderedVideos(reviews)
    .map((review) => {
      const thumbnailUrl = videoThumbnail(review, 1280);
      const uploaded = new Date(String(review.date ?? "").replace(" ", "T").replace(/\+00$/, "Z"));
      if (!thumbnailUrl || Number.isNaN(uploaded.getTime())) return null;
      const about = review.course ? ` about ${review.course}` : "";
      const snippet = String(review.text ?? "").replace(/\s+/g, " ").trim().slice(0, 200);
      return {
        "@type": "VideoObject",
        name: `${review.name}${about}: video review of Vizuara AI Labs`,
        description: snippet || `Video testimonial from ${review.name}${about}.`,
        thumbnailUrl,
        uploadDate: uploaded.toISOString(),
        contentUrl: review.videoUrl,
        publisher: { "@id": ORG_ID },
      };
    })
    .filter(Boolean);
}

/**
 * Course nodes for JSON-LD, one per vizuara.ai course page that has reviews.
 * aggregateRating is opt-in (`"aggregateRating": true` in config/course-pages.json,
 * set only once a review label is confirmed to be exactly that course), and also
 * needs a single-course label (no " / " alias) with enough ratings. This keeps us
 * from attributing a combined or mismatched rating to the wrong course page.
 */
export function courseNodes(reviews) {
  const byUrl = new Map();
  for (const review of reviews) {
    const course = courseCatalog[review.course];
    if (!course) continue;
    const entry = byUrl.get(course.url) || { course, labels: new Set(), ratings: [] };
    entry.labels.add(review.course);
    if (typeof review.rating === "number" && review.rating > 0) entry.ratings.push(review.rating);
    byUrl.set(course.url, entry);
  }

  return [...byUrl.values()].map(({ course, labels, ratings }) => {
    const node = {
      "@type": "Course",
      "@id": `${course.url}#course`,
      name: course.name,
      description: course.description,
      url: course.url,
      provider: { "@id": ORG_ID },
    };
    const singleCourseLabel = [...labels].every((label) => !label.includes(" / "));
    if (course.aggregateRating === true && singleCourseLabel && ratings.length >= MIN_RATINGS_FOR_AGGREGATE) {
      node.aggregateRating = {
        "@type": "AggregateRating",
        ratingValue: Number((ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(2)),
        ratingCount: ratings.length,
        bestRating: 5,
        worstRating: 1,
      };
    }
    return node;
  });
}
