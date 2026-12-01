// Reviews and videos are rendered into the HTML on the server (api/page.js) so
// crawlers can read all of them. This script only trims what is *shown* at first
// (a few reviews, a few videos) and wires up "show more" and the filter tabs.
// Without JavaScript, everything is simply visible.

const filterButtons = document.querySelectorAll("[data-filter]");
const reviewGrid = document.querySelector("#reviewGrid");
const reviewCards = [...reviewGrid.querySelectorAll(".review-card")];
const reviewCount = document.querySelector("#reviewCount");
const reviewEmpty = document.querySelector("#reviewEmpty");
const reviewMore = document.querySelector("#reviewMore");

const pageSize = Number(reviewGrid.dataset.pageSize) || 9;
let activeFilter = "all";
let visibleLimit = pageSize;

function focusCard(card) {
  if (!card) return;
  card.tabIndex = -1;
  card.focus({ preventScroll: true });
}

// Clamp long reviews and add a "Read more" toggle only where the text is actually cut off.
const clampCards = [...document.querySelectorAll(".review-card")];

function enhanceCards() {
  clampCards.forEach((card) => {
    if (card.hidden) return;
    const text = card.querySelector(".review-text");
    if (!text) return;
    let button = card.querySelector(".read-more");
    const expanded = card.classList.contains("is-expanded");
    const overflowing = text.scrollHeight > text.clientHeight + 1;
    if (!button && (overflowing || expanded)) {
      button = document.createElement("button");
      button.type = "button";
      button.className = "read-more";
      button.setAttribute("aria-expanded", "false");
      button.textContent = "Read more";
      button.addEventListener("click", () => {
        const open = card.classList.toggle("is-expanded");
        button.setAttribute("aria-expanded", String(open));
        button.textContent = open ? "Show less" : "Read more";
      });
      text.after(button);
    } else if (button && !overflowing && !expanded) {
      button.remove();
    }
  });
}

function renderReviews() {
  const matches = reviewCards.filter(
    (card) => activeFilter === "all" || (card.dataset.tags || "").split(" ").includes(activeFilter),
  );
  const matchSet = new Set(matches);
  reviewCards.forEach((card) => {
    card.hidden = !matchSet.has(card) || matches.indexOf(card) >= visibleLimit;
  });
  reviewGrid.classList.remove("is-initial");

  const shown = Math.min(visibleLimit, matches.length);
  const remaining = matches.length - shown;
  reviewCount.hidden = matches.length === 0;
  reviewCount.textContent = `Showing ${shown} of ${matches.length} review${matches.length === 1 ? "" : "s"}`;
  reviewEmpty.hidden = matches.length > 0;
  reviewMore.hidden = remaining <= 0;
  reviewMore.textContent = `Show ${Math.min(pageSize, remaining)} more reviews`;
  enhanceCards();
  return matches;
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    filterButtons.forEach((item) => {
      item.classList.toggle("active", item === button);
      item.setAttribute("aria-pressed", String(item === button));
    });
    activeFilter = button.dataset.filter;
    visibleLimit = pageSize;
    renderReviews();
  });
});

reviewMore.addEventListener("click", () => {
  const previouslyShown = visibleLimit;
  visibleLimit += pageSize;
  const matches = renderReviews();
  // The button may disappear after this click, so move focus to the first new card.
  focusCard(matches[previouslyShown]);
});

renderReviews();

// Web fonts can change line breaks after first paint; re-measure once they load.
document.fonts?.ready.then(enhanceCards);

let resizeFrame = 0;
window.addEventListener("resize", () => {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(enhanceCards);
});

// ---- Videos: a featured row, the rest behind a toggle ----
const videoGallery = document.querySelector("#videoGallery");
const videoToggle = document.querySelector("#videoToggle");
const videoCards = [...videoGallery.querySelectorAll(".video-card")];
const featuredCount = Number(videoGallery.dataset.featured) || 3;
let videosExpanded = false;

function renderVideos() {
  videoCards.forEach((card, index) => {
    const show = videosExpanded || index < featuredCount;
    card.hidden = !show;
    if (!show) return;
    // Videos past the featured row start as preload="none"; load their first frame once shown.
    card.querySelectorAll('video[preload="none"]').forEach((video) => {
      video.preload = "metadata";
      video.load();
    });
  });
  videoGallery.classList.remove("is-initial");
  videoToggle.hidden = videoCards.length <= featuredCount;
  videoToggle.setAttribute("aria-expanded", String(videosExpanded));
  videoToggle.textContent = videosExpanded ? "Show fewer videos" : `See all ${videoCards.length} videos`;
}

videoToggle.addEventListener("click", () => {
  videosExpanded = !videosExpanded;
  renderVideos();
  if (videosExpanded) focusCard(videoCards[featuredCount]);
  else videoGallery.scrollIntoView({ block: "start" });
});

renderVideos();

// ---- Scroll-in reveal for the LinkedIn wall header (styles are in .js .reveal) ----
const revealItems = [...document.querySelectorAll(".reveal")];
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -8% 0px" },
  );
  revealItems.forEach((item) => observer.observe(item));
  // Safety net: never leave the content hidden if the observer is throttled or blocked.
  setTimeout(() => revealItems.forEach((item) => item.classList.add("is-visible")), 6000);
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

// ---- LinkedIn wall: start loading the embeds only when the wall is about to be seen ----
const wallFrame = document.querySelector(".wall-frame");
function loadWallEmbeds() {
  // Columns hidden at this screen width (display: none) are skipped and picked up on resize.
  document.querySelectorAll(".wall-col").forEach((column) => {
    if (column.offsetParent === null) return;
    column.querySelectorAll("iframe[data-src]").forEach((frame) => {
      frame.src = frame.dataset.src;
      frame.removeAttribute("data-src");
    });
  });
}

if (wallFrame) {
  let wallNear = false;
  const wallObserver = "IntersectionObserver" in window
    ? new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          wallNear = true;
          loadWallEmbeds();
          wallObserver.disconnect();
        },
        { rootMargin: "300px 0px" },
      )
    : null;
  if (wallObserver) wallObserver.observe(wallFrame);
  else {
    wallNear = true;
    loadWallEmbeds();
  }
  let wallResize = 0;
  window.addEventListener("resize", () => {
    cancelAnimationFrame(wallResize);
    wallResize = requestAnimationFrame(() => wallNear && loadWallEmbeds());
  });
}

// ---- Header: mobile menu and highlighting the section being read ----
const siteNav = document.querySelector("#siteNav");
const navToggle = document.querySelector("#navToggle");
if (siteNav && navToggle) {
  const setMenu = (open) => {
    siteNav.classList.toggle("is-open", open);
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  };
  navToggle.addEventListener("click", () => setMenu(!siteNav.classList.contains("is-open")));
  siteNav.querySelectorAll(".nav-links a").forEach((link) => link.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && siteNav.classList.contains("is-open")) {
      setMenu(false);
      navToggle.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (!siteNav.contains(event.target)) setMenu(false);
  });

  const spyLinks = [...siteNav.querySelectorAll('.nav-links a[href^="#"]')]
    .map((link) => ({ link, target: document.querySelector(link.getAttribute("href")) }))
    .filter((item) => item.target);
  // Every section counts (not only the ones with a nav link), so a section without a link clears the highlight.
  const spySections = [...document.querySelectorAll("main section[id], #impact")];
  let spyFrame = 0;
  const updateActive = () => {
    spyFrame = 0;
    const line = 140;
    let currentSection = null;
    spySections.forEach((section) => {
      const rect = section.getBoundingClientRect();
      if (rect.top <= line && rect.bottom > line) currentSection = section;
    });
    spyLinks.forEach((item) => {
      const on = item.target === currentSection;
      item.link.classList.toggle("is-active", on);
      if (on) item.link.setAttribute("aria-current", "location");
      else item.link.removeAttribute("aria-current");
    });
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!spyFrame) spyFrame = requestAnimationFrame(updateActive);
    },
    { passive: true },
  );
  updateActive();
}
