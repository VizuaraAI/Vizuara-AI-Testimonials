// Reviews and videos are rendered into the HTML on the server (api/page.js) so
// crawlers can read all of them. This script adds the behaviour: the review masonry
// its theme filter, the full-review modal, and the video toggle.
// Without JavaScript, everything is still visible (CSS columns inside a scrollable box).

function focusCard(card) {
  if (!card) return;
  card.tabIndex = -1;
  card.focus({ preventScroll: true });
}

// ---- Written reviews: Pinterest-style masonry inside a scrollable box ----
const reviewBox = document.querySelector("#reviewBox");
const reviewFrame = document.querySelector("#reviewFrame");
const masonry = document.querySelector("#masonry");
const filterButtons = [...document.querySelectorAll("[data-filter]")];
const reviewCards = [...masonry.querySelectorAll(".review-card")];
let activeFilter = "all";
let builtCols = 0;

// Every card is opened in a modal by an invisible button that covers it (links stay clickable).
// Cards whose text is cut off also get a visible "Read full review" hint.
function enhanceCard(card) {
  const text = card.querySelector(".review-text");
  if (!text) return;
  if (!card.querySelector(".card-open")) {
    const name = card.querySelector(".person-name")?.textContent.trim() || "learner";
    const open = document.createElement("button");
    open.type = "button";
    open.className = "card-open";
    open.setAttribute("aria-haspopup", "dialog");
    open.setAttribute("aria-label", `Open full review by ${name}`);
    open.addEventListener("click", () => openReview(card));
    card.prepend(open);
  }
  const overflowing = text.scrollHeight > text.clientHeight + 1;
  card.classList.toggle("is-clamped", overflowing);
  let hint = card.querySelector(".read-hint");
  if (overflowing && !hint) {
    hint = document.createElement("span");
    hint.className = "read-hint";
    hint.setAttribute("aria-hidden", "true");
    hint.textContent = "Read full review →";
    text.after(hint);
  } else if (!overflowing && hint) {
    hint.remove();
  }
}

// ---- Modal (shared by written reviews and videos) ----
const modal = document.querySelector("#reviewModal");
const modalBody = document.querySelector("#modalBody");
const modalCount = document.querySelector("#modalCount");
const modalPrev = document.querySelector("#modalPrev");
const modalNext = document.querySelector("#modalNext");
let shownCards = [];
let modalItems = []; // one function per entry, each returning the nodes to show
let modalIndex = -1;

function showModalItem(index) {
  const build = modalItems[index];
  if (!build) return;
  modalIndex = index;
  modalBody.replaceChildren(...build());
  modalBody.scrollTop = 0;
  modalCount.textContent = `${index + 1} of ${modalItems.length}`;
  modalPrev.disabled = index === 0;
  modalNext.disabled = index === modalItems.length - 1;
}

function openModal(items, index) {
  if (typeof modal.showModal !== "function") return;
  // Never two videos at once: pause the one in the featured player.
  videoPlayer?.querySelector("video")?.pause();
  modalItems = items;
  showModalItem(index);
  if (!modal.open) modal.showModal();
}

function reviewNodes(card) {
  const copy = card.cloneNode(true);
  copy.querySelectorAll(".card-open, .read-hint").forEach((el) => el.remove());
  return [...copy.children];
}

function openReview(card) {
  openModal(shownCards.map((item) => () => reviewNodes(item)), shownCards.indexOf(card));
}

modalPrev.addEventListener("click", () => showModalItem(modalIndex - 1));
modalNext.addEventListener("click", () => showModalItem(modalIndex + 1));
document.querySelector("#modalClose").addEventListener("click", () => modal.close());
// A click on the dimmed backdrop (the dialog element itself, outside its content) closes it.
modal.addEventListener("click", (event) => {
  if (event.target === modal) modal.close();
});
modal.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") modalPrev.click();
  if (event.key === "ArrowRight") modalNext.click();
});
// Emptying the body on close also stops any video that was playing.
modal.addEventListener("close", () => modalBody.replaceChildren());

function columnCount() {
  return Number(getComputedStyle(reviewBox).getPropertyValue("--mcols")) || 1;
}

// Deal the cards (newest first) into columns, always onto the shortest one. Each column is
// its own stack, so opening a card only moves the cards below it in that column.
function buildMasonry() {
  const count = columnCount();
  const cols = Array.from({ length: count }, () => {
    const col = document.createElement("div");
    col.className = "masonry-col";
    return col;
  });
  masonry.replaceChildren(...cols);
  masonry.classList.add("is-built");
  builtCols = count;
  shownCards = reviewCards.filter(
    (card) => activeFilter === "all" || (card.dataset.tags || "").split(" ").includes(activeFilter),
  );
  shownCards.forEach((card) => {
    const shortest = cols.reduce((a, b) => (a.offsetHeight <= b.offsetHeight ? a : b));
    shortest.append(card);
    enhanceCard(card);
  });
  updateEnd();
}

function updateEnd() {
  const atEnd = reviewBox.scrollTop + reviewBox.clientHeight >= reviewBox.scrollHeight - 8;
  reviewFrame.classList.toggle("is-end", atEnd);
}

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    filterButtons.forEach((item) => {
      item.classList.toggle("active", item === button);
      item.setAttribute("aria-pressed", String(item === button));
    });
    activeFilter = button.dataset.filter;
    buildMasonry();
    reviewBox.scrollTo({ top: 0 });
  });
});

reviewBox.addEventListener("scroll", updateEnd, { passive: true });
buildMasonry();

// Web fonts change line breaks after first paint; lay out again once they load.
document.fonts?.ready.then(buildMasonry);

let resizeFrame = 0;
window.addEventListener("resize", () => {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(() => {
    if (columnCount() !== builtCols) buildMasonry();
    else updateEnd();
  });
});

// ---- Videos: featured player + up-next rail, then a grid; grid tiles open in the modal ----
const videoData = (() => {
  try {
    return JSON.parse(document.querySelector("#videoData")?.textContent || "[]");
  } catch {
    return [];
  }
})();
const videoPlayer = document.querySelector("#videoPlayer");
const videoCaption = document.querySelector("#videoCaption");
const videoRail = document.querySelector("#videoRail");
const videoGrid = document.querySelector("#videoGrid");
const videoToggle = document.querySelector("#videoToggle");

function makeVideo(item, { autoplay = true } = {}) {
  const video = document.createElement("video");
  video.controls = true;
  video.autoplay = autoplay;
  video.playsInline = true;
  video.preload = "metadata";
  video.src = item.videoUrl;
  if (item.poster) video.poster = item.poster;
  video.setAttribute("aria-label", `Video review by ${item.name}`);
  return video;
}

// Transcripts are rendered once, in the written-review cards; look the text up there.
function transcriptFor(item) {
  const card = reviewCards.find((c) => c.dataset.id && c.dataset.id === item.id);
  return card?.querySelector(".review-text")?.textContent.trim() || "";
}

function videoNodes(item) {
  const player = document.createElement("div");
  player.className = "video-player";
  player.append(makeVideo(item));
  const caption = document.createElement("div");
  caption.className = "video-caption";
  caption.innerHTML = item.caption;
  const nodes = [player, caption];
  const text = transcriptFor(item);
  if (text) {
    const label = document.createElement("p");
    label.className = "transcript-label";
    label.textContent = "Transcript";
    nodes.push(label);
    const p = document.createElement("p");
    p.className = "review-text";
    p.textContent = text;
    nodes.push(p);
  }
  return nodes;
}

function openVideo(index) {
  openModal(videoData.map((item) => () => videoNodes(item)), index);
}

if (videoPlayer && videoData.length) {
  const railItems = videoRail ? [...videoRail.querySelectorAll(".rail-item")] : [];
  // slots[k] is the video index shown in rail slot k; featured is the one in the big player.
  const slots = railItems.map((el) => Number(el.dataset.index));
  let featured = 0;

  const showCaption = () => {
    const item = videoData[featured];
    videoCaption.innerHTML = item.caption;
    if (item.hasText) {
      const more = document.createElement("button");
      more.type = "button";
      more.className = "link-btn";
      more.textContent = "Read transcript";
      more.addEventListener("click", () => openVideo(featured));
      videoCaption.append(more);
    }
  };

  function onPlay(event) {
    event.preventDefault();
    videoPlayer.replaceChildren(makeVideo(videoData[featured]));
  }

  document.querySelector("#videoPlay")?.addEventListener("click", onPlay);
  showCaption();

  railItems.forEach((el, slot) => {
    el.addEventListener("click", (event) => {
      event.preventDefault();
      // Swap places: the clicked video becomes the featured one, the old one takes its slot.
      const next = slots[slot];
      slots[slot] = featured;
      featured = next;
      showCaption();
      videoPlayer.replaceChildren(makeVideo(videoData[featured]));
      railItems.forEach((item, k) => fillRailItem(item, slots[k]));
      videoPlayer.closest(".video-main").scrollIntoView({ block: "nearest", behavior: "smooth" });
    });
  });

  function fillRailItem(el, index) {
    const item = videoData[index];
    el.dataset.index = String(index);
    el.href = item.videoUrl;
    el.setAttribute("aria-label", `Play video review by ${item.name}`);
    const img = el.querySelector("img");
    if (img) img.src = item.thumb;
    const holder = document.createElement("div");
    holder.innerHTML = item.caption;
    const text = el.querySelector(".rail-text");
    text.replaceChildren(
      Object.assign(document.createElement("strong"), { textContent: item.name }),
      ...[...holder.querySelectorAll(".person-meta")],
    );
  }
}

if (videoGrid) {
  videoGrid.querySelectorAll(".video-tile").forEach((tile) => {
    tile.addEventListener("click", (event) => {
      event.preventDefault();
      openVideo(Number(tile.dataset.index));
    });
  });
  const tiles = [...videoGrid.querySelectorAll(".video-tile")];
  const initial = 6;
  let expanded = false;
  const renderTiles = () => {
    tiles.forEach((tile, i) => {
      tile.hidden = !expanded && i >= initial;
    });
    videoGrid.classList.remove("is-initial");
    videoToggle.hidden = tiles.length <= initial;
    videoToggle.setAttribute("aria-expanded", String(expanded));
    videoToggle.textContent = expanded ? "Show fewer videos" : `See all ${videoData.length} videos`;
  };
  videoToggle.addEventListener("click", () => {
    expanded = !expanded;
    renderTiles();
    if (expanded) focusCard(tiles[initial]);
    else videoGrid.scrollIntoView({ block: "start" });
  });
  renderTiles();
}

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
