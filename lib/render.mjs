import courseCatalog from "../config/course-pages.json" with { type: "json" };
import socialReviews from "../config/social-reviews.json" with { type: "json" };

export const SITE_URL = "https://reviews.vizuara.ai/";
export const MAIN_URL = "https://vizuara.ai/";
export const COURSES_URL = `${MAIN_URL}courses/`;
export const ORG_ID = `${MAIN_URL}#organization`;

export const FEATURED_VIDEO_COUNT = 3;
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

function videoHtml(review, preload = "metadata") {
  if (!review.videoUrl) return "";
  return `
    <div class="video-wrap">
      <video controls preload="${preload}" playsinline aria-label="Video review by ${escapeHtml(review.name)}">
        <source src="${escapeHtml(review.videoUrl)}" type="video/mp4" />
        Your browser does not support this video testimonial.
      </video>
    </div>
  `;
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

export function renderReviewCards(reviews) {
  return reviews
    .filter((review) => review.text || review.title)
    .map((review) => {
      const tags = impactTags(review);
      // The player lives in the video gallery; written cards keep the transcript only.
      const videoBadge = review.videoUrl ? `<a class="video-badge" href="#videos">▶ Video review</a>` : "";
      return `
        <article class="review-card ${review.hasVideo && !review.text ? "video-only" : ""}" data-tags="${tags.join(" ")}">
          <div>
            <div class="card-head">
              ${coursePill(review.course)}
              ${starsHtml(review.rating)}
            </div>
            ${review.title ? `<h3 class="review-title">${escapeHtml(review.title)}</h3>` : ""}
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
    })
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

export function renderVideoCards(reviews) {
  return reviews
    .filter((review) => review.videoUrl)
    .map((review, index) => {
      const featured = index < FEATURED_VIDEO_COUNT;
      return `
        <article class="video-card">
          <div class="card-head">
            ${coursePill(review.course)}
            ${starsHtml(review.rating)}
          </div>
          ${videoHtml(review, featured ? "metadata" : "none")}
          <footer class="review-person">
            <span class="avatar">${avatarHtml(review)}</span>
            <span>
              <span class="person-name">${escapeHtml(review.name)}</span>
              ${personMetaHtml(review)}
            </span>
          </footer>
        </article>
      `;
    })
    .join("");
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
