import {
  COURSES_URL,
  FEATURED_VIDEO_COUNT,
  MAIN_URL,
  ORG_ID,
  SITE_URL,
  coursePill,
  courseNodes,
  dateRangeLabel,
  escapeHtml,
  normalizeDataset,
  renderReviewCards,
  renderSocialCards,
  renderThemeChips,
  renderVideoCards,
} from "./render.mjs";

const SITE_NAME = "Vizuara AI Reviews";
const ORG_NAME = "Vizuara AI Labs";
const OG_IMAGE = `${MAIN_URL}og-default.png`;
const OG_IMAGE_ALT = "Vizuara AI Labs";
const SOCIAL_PROFILES = [
  "https://www.linkedin.com/company/vizuara",
  "https://www.youtube.com/@vizuara",
  "https://x.com/vizuaraai",
  "https://www.instagram.com/vizuara_ai",
];

function jsonLd(reviews, { title, description }) {
  const graph = [
    {
      "@type": "EducationalOrganization",
      "@id": ORG_ID,
      name: ORG_NAME,
      url: MAIN_URL,
      logo: `${MAIN_URL}logo.png`,
      sameAs: [MAIN_URL, ...SOCIAL_PROFILES],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}#website`,
      url: SITE_URL,
      name: SITE_NAME,
      inLanguage: "en",
      publisher: { "@id": ORG_ID },
    },
    {
      "@type": "CollectionPage",
      "@id": `${SITE_URL}#webpage`,
      url: SITE_URL,
      name: title,
      description,
      inLanguage: "en",
      isPartOf: { "@id": `${SITE_URL}#website` },
      about: { "@id": ORG_ID },
      publisher: { "@id": ORG_ID },
      primaryImageOfPage: { "@type": "ImageObject", url: OG_IMAGE },
    },
    ...courseNodes(reviews),
  ];
  // "<" is escaped so review-derived strings can never close the script tag.
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replaceAll("<", "\\u003c");
}

export function renderPage(dataset) {
  const { reviews, stats } = normalizeDataset(dataset);
  const total = stats.totalReviews;
  const average = Number(stats.averageRating || 0).toFixed(2);
  const range = dateRangeLabel(reviews);
  const videoCount = reviews.filter((review) => review.videoUrl).length;

  const title = `${SITE_NAME}: ${average}/5 from ${total} Learners | ${ORG_NAME}`;
  const description = `Read ${total} learner reviews of ${ORG_NAME} courses, rated ${average}/5 on average. Written and video testimonials on LLMs, agents, RAG, computer vision and robotics.`;
  const year = new Date().getFullYear();

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${SITE_URL}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <meta name="theme-color" content="#ffffff" />

    <link rel="icon" href="/favicon.ico" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />

    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${ORG_NAME}" />
    <meta property="og:locale" content="en_IN" />
    <meta property="og:url" content="${SITE_URL}" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:image" content="${OG_IMAGE}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${OG_IMAGE_ALT}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:site" content="@vizuaraai" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />
    <meta name="twitter:image" content="${OG_IMAGE}" />
    <meta name="twitter:image:alt" content="${OG_IMAGE_ALT}" />

    <script type="application/ld+json">${jsonLd(reviews, { title, description })}</script>
    <script>document.documentElement.classList.add("js");</script>
    <link rel="preload" href="/assets/fonts/figtree-latin.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="preload" href="/assets/fonts/geist-mono-latin.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="stylesheet" href="/styles.css" />
  </head>
  <body>
    <div class="ribbon" aria-hidden="true"></div>

    <a class="skip-link" href="#top">Skip to content</a>

    <header class="nav" id="siteNav">
      <a class="brand" href="${MAIN_URL}" aria-label="Vizuara AI Labs home">
        <img class="brand-logo" src="/assets/vizuara-logo.webp" alt="" width="28" height="28" />
        <span>Vizuara</span>
        <span class="brand-sub">Reviews</span>
      </a>
      <a class="nav-rating" href="#reviews" aria-label="Rated ${average} out of 5 from ${total} reviews">
        <span aria-hidden="true">★ ${average}</span>
        <span class="nav-rating-count" aria-hidden="true">${total} reviews</span>
      </a>
      <button class="nav-toggle" id="navToggle" type="button" aria-expanded="false" aria-controls="navLinks" aria-label="Open menu">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"></path></svg>
      </button>
      <nav class="nav-links" id="navLinks" aria-label="Page sections">
        <a href="#impact">Impact</a>
        <a href="#videos">Videos</a>
        <a href="#reviews">Reviews</a>
        <a href="#community">LinkedIn</a>
        <a class="nav-cta" href="${COURSES_URL}">Explore courses ↗</a>
      </nav>
    </header>

    <main id="top">
      <section class="hero">
        <div class="eyebrow">
          <span class="dot"></span>
          ${total} learner stories${range ? ` collected from ${escapeHtml(range)}` : ""}
        </div>
        <h1>
          <span class="rainbow-text">Vizuara AI reviews:</span>
          <span>advanced AI skills, built for real work.</span>
        </h1>
        <p class="hero-copy">
          Learners describe <a class="inline-link" href="${MAIN_URL}">Vizuara AI Labs</a> programs as rigorous, visual,
          research-driven, and deeply practical. The reviews come from people at Bosch, Ford, Walmart, ISRO, Synopsys,
          Confluent, HSBC, Ramco, Ericsson, startups, and students preparing for serious AI careers.
          Browse the <a class="inline-link" href="${COURSES_URL}">courses behind these reviews</a>.
        </p>
        <div class="hero-actions">
          <a class="btn primary" href="#reviews">Read learner stories</a>
          <a class="btn secondary" href="${COURSES_URL}">Explore Vizuara courses</a>
        </div>

        <div class="hero-grid" id="impact">
          <article class="metric-card accent-pink">
            <span class="metric-label">Total reviews</span>
            <strong>${total}</strong>
            <span class="metric-note">Filtered to Vizuara AI learning reviews</span>
          </article>
          <article class="metric-card accent-gold">
            <span class="metric-label">Average rating</span>
            <strong>${average}</strong>
            <span class="metric-note">Across all non-zero rated reviews</span>
          </article>
          <article class="metric-card accent-green">
            <span class="metric-label">5-star reviews</span>
            <strong>${stats.fiveStarReviews}</strong>
            <span class="metric-note">Learners repeatedly mention clarity</span>
          </article>
          <article class="metric-card accent-blue">
            <span class="metric-label">Video reviews</span>
            <strong>${stats.videoReviews}</strong>
            <span class="metric-note">Playable learner testimonials</span>
          </article>
        </div>
      </section>

      <section class="section narrative" id="themes">
        <div>
          <p class="section-kicker">What the reviews say</p>
          <h2>Impact shows up in three repeat patterns.</h2>
          <p class="theme-label">Most mentioned in the reviews</p>
          <ul class="theme-chips">${renderThemeChips(reviews)}</ul>
        </div>
        <div class="narrative-grid">
          <article>
            <span class="mini-num">01</span>
            <h3>Clarity on hard topics</h3>
            <p>
              Learners repeatedly call out the ability to break down transformers, agents, RAG,
              GPU parallelism, computer vision, world models, robot learning, and RL into first-principles explanations.
            </p>
          </article>
          <article>
            <span class="mini-num">02</span>
            <h3>Hands-on technical confidence</h3>
            <p>
              Reviews mention coding from scratch, production trade-offs, real robot arms, system design, assignments,
              live examples, and projects that move learners beyond passive consumption.
            </p>
          </article>
          <article>
            <span class="mini-num">03</span>
            <h3>Research-grade ambition</h3>
            <p>
              Several reviewers connect the programs to independent research, publications,
              startup building, and confidence to enter new AI domains.
            </p>
          </article>
        </div>
      </section>

      <section class="section split" id="voices">
        <div class="quote-feature">
          <div class="quote-mark">"</div>
          <blockquote>
            Vizuara is repeatedly described as a place where advanced AI becomes structured, intuitive,
            and usable: a bridge from fundamentals to research papers, live coding, production systems,
            and real-world applications.
          </blockquote>
        </div>
        <div class="audience-card">
          <p class="section-kicker">Who is learning here</p>
          <h2>Not one narrow audience.</h2>
          <div class="audience-list">
            <span>AI engineers</span>
            <span>Senior developers</span>
            <span>Scientists</span>
            <span>Founders and CTOs</span>
            <span>Students</span>
            <span>Researchers</span>
            <span>Product builders</span>
            <span>Engineering leaders</span>
          </div>
        </div>
      </section>

      <section class="section companies">
        <div class="section-heading compact">
          <p class="section-kicker">Company and institution signal</p>
          <h2>People from serious technical environments are learning with Vizuara.</h2>
          <p>
            These are reviewer affiliations shared in their reviews. They show the audience Vizuara is reaching:
            engineers, scientists, founders, managers, students, and researchers already connected to demanding workplaces.
          </p>
        </div>
        <div class="company-strip" aria-label="Selected reviewer affiliations">
          <span class="spotlight">Bosch</span>
          <span>Walmart</span>
          <span>Ford Motor Company</span>
          <span>Indian Space Research Organization</span>
          <span>Synopsys</span>
          <span>Confluent</span>
          <span>HSBC Technology India</span>
          <span>Ramco Systems</span>
          <span>Ericsson</span>
          <span>Whirlpool Corporation</span>
          <span>CDAC Pune</span>
          <span>TheMathCompany</span>
        </div>
      </section>

      <section class="section" id="videos">
        <div class="section-heading">
          <p class="section-kicker">Video testimonial gallery</p>
          <h2>Watch learners talk about their Vizuara experience.</h2>
          <p>
            Course-related video testimonials from learners of Vizuara's AI and machine learning programs.
          </p>
        </div>
        <div class="video-gallery is-initial" id="videoGallery" data-featured="${FEATURED_VIDEO_COUNT}">${renderVideoCards(reviews)}</div>
        <div class="load-more">
          <button class="btn secondary" id="videoToggle" type="button" hidden aria-expanded="false" aria-controls="videoGallery">
            See all ${videoCount} videos
          </button>
        </div>
      </section>

      <section class="section outcomes" id="outcomes">
        <div class="section-heading">
          <p class="section-kicker">Career and opportunity outcomes</p>
          <h2>Reviews that connect learning to visible career momentum.</h2>
          <p>
            The strongest claims here are learner-reported. These reviews point to job-relevant capability:
            production systems, hands-on implementation, project confidence, and modern AI skills that map to real work.
          </p>
        </div>
        <div class="outcome-grid">
          <article class="outcome-card">
            ${coursePill("SciML Research Bootcamp")}
            <blockquote>
              “I had applied SciML in Sustainable Agriculture... it was published in arXiv and the abstract was accepted in EGU26.”
            </blockquote>
            <footer>GVV Satyanarayana Raju · ex Chief Project Manager · Indian Railways</footer>
          </article>
          <article class="outcome-card">
            ${coursePill("Modern Software Engineering")}
            <blockquote>
              “I learned how to develop projects end-to-end using Claude Code... testing pyramids, CI/CD workflows, and cloud deployment.”
            </blockquote>
            <footer>Saineelima Revuru</footer>
          </article>
          <article class="outcome-card">
            ${coursePill("Foundation of AI Models")}
            <blockquote>
              “I feel well-equipped to pursue exciting opportunities in the world of AI and data science.”
            </blockquote>
            <footer>Abhishek Kamat · Electronics and Telecommunication Engineer</footer>
          </article>
          <article class="outcome-card">
            ${coursePill("Transformers for Vision / Computer Vision")}
            <blockquote>
              “The hands-on coding sessions in PyTorch made these complex papers feel much more accessible.”
            </blockquote>
            <footer>Ram · CV Engineer · Bosch</footer>
          </article>
          <article class="outcome-card">
            ${coursePill("Production-grade RAG Pipeline")}
            <blockquote>
              “I feel competent to take on RAG projects now.”
            </blockquote>
            <footer>Tripat Singh · Managing Director</footer>
          </article>
          <article class="outcome-card">
            ${coursePill("5D Parallelism / GPU Systems")}
            <blockquote>
              “Real resource constraints and system-level trade-offs provided a much clearer understanding of how large-scale GPU workloads are actually designed.”
            </blockquote>
            <footer>Hrishabh Gupta · Staff Software Engineer · Confluent</footer>
          </article>
          <article class="outcome-card">
            ${coursePill("AI Agents Bootcamp")}
            <blockquote>
              “The clarity and depth... sparked new ways of thinking, particularly around building intelligent, goal-driven systems.”
            </blockquote>
            <footer>G J P V Narayana · VP Technology · Ramco Systems Ltd</footer>
          </article>
        </div>
      </section>

      <section class="section" id="reviews">
        <div class="review-top">
          <div>
            <p class="section-kicker">Written testimonials</p>
            <h2>Written reviews, with the actual Vizuara program shown on each card.</h2>
          </div>
          <div class="filter-tabs" role="group" aria-label="Filter testimonials">
            <button class="active" data-filter="all" type="button" aria-pressed="true">All written</button>
            <button data-filter="clarity" type="button" aria-pressed="false">Clarity</button>
            <button data-filter="hands-on" type="button" aria-pressed="false">Hands-on</button>
            <button data-filter="research" type="button" aria-pressed="false">Research</button>
            <button data-filter="production" type="button" aria-pressed="false">Production</button>
          </div>
        </div>
        <p class="review-count" id="reviewCount" role="status" aria-live="polite" hidden></p>
        <div class="review-grid is-initial" id="reviewGrid" data-page-size="9">${renderReviewCards(reviews)}</div>
        <p class="review-empty" id="reviewEmpty" hidden>No reviews match this filter yet.</p>
        <div class="load-more">
          <button class="btn secondary" id="reviewMore" type="button" hidden aria-controls="reviewGrid"></button>
        </div>
      </section>

      <section class="section" id="community">
        <div class="wall-head">
          <div class="wall-title">
            <p class="section-kicker shimmer reveal">In the wild</p>
            <h2 class="reveal" style="--d: 80ms">What learners say about Vizuara on LinkedIn.</h2>
            <p class="social-note reveal" style="--d: 160ms">Public posts from learners, from LinkedIn, each linking to the original.</p>
          </div>
        </div>
        <div class="wall-frame reveal" style="--d: 320ms">
          <div class="wall" role="group" aria-label="LinkedIn posts from Vizuara learners">${renderSocialCards()}</div>
        </div>
      </section>
    </main>

    <footer class="footer">
      <div class="footer-main">
        <p>
          © ${year} <a href="${MAIN_URL}">${ORG_NAME}</a>. Learner testimonials for Vizuara courses.
          Learner contact details are never displayed.
        </p>
        <nav class="footer-links" aria-label="Vizuara AI Labs">
          <a href="${MAIN_URL}">vizuara.ai</a>
          <a href="${COURSES_URL}">All courses</a>
          <a href="${MAIN_URL}free-courses/">Free courses</a>
          <a href="${MAIN_URL}about-us/">About us</a>
          <a href="${MAIN_URL}contact-us/">Contact</a>
        </nav>
      </div>
      <a href="#top">Back to top</a>
    </footer>

    <script src="/script.js" defer></script>
  </body>
</html>
`;
}
