"use strict";

const currentScript = document.currentScript;
const siteRoot = currentScript ? currentScript.dataset.siteRoot || "" : "";

function setupMobileNavigation() {
  const button = document.querySelector("[data-menu-toggle]");
  const navigation = document.querySelector("#main-navigation");
  if (!button || !navigation) return;

  function setOpen(isOpen) {
    button.setAttribute("aria-expanded", String(isOpen));
    button.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
    navigation.classList.toggle("is-open", isOpen);
  }

  button.addEventListener("click", () => {
    setOpen(button.getAttribute("aria-expanded") !== "true");
  });
  navigation.addEventListener("click", (event) => {
    if (event.target.closest("a")) setOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setOpen(false);
  });
  window.addEventListener("resize", () => {
    if (window.innerWidth > 760) setOpen(false);
  });
}

function setupThemeToggle() {
  const button = document.querySelector("[data-theme-toggle]");
  if (!button) return;

  let savedTheme = null;
  try {
    savedTheme = window.localStorage.getItem("nes-and-beans-theme");
  } catch (error) {
    console.warn("The saved theme preference could not be read.", error);
  }

  function applyTheme(theme) {
    const isDark = theme === "dark";
    document.documentElement.dataset.theme = isDark ? "dark" : "light";
    button.setAttribute("aria-pressed", String(isDark));
    button.setAttribute("aria-label", isDark ? "Switch to light theme" : "Switch to dark theme");
    const icon = button.querySelector(".theme-toggle__icon");
    if (icon) icon.textContent = isDark ? "☼" : "◐";
  }

  applyTheme(savedTheme === "dark" ? "dark" : "light");
  button.addEventListener("click", () => {
    const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(nextTheme);
    try {
      window.localStorage.setItem("nes-and-beans-theme", nextTheme);
    } catch (error) {
      console.warn("The theme changed, but the preference could not be saved.", error);
    }
  });
}

function setupBackToTop() {
  const button = document.querySelector("[data-back-to-top]");
  if (!button) return;

  function updateVisibility() {
    const isVisible = window.scrollY > 500;
    button.classList.toggle("is-visible", isVisible);
    button.setAttribute("aria-hidden", String(!isVisible));
    button.tabIndex = isVisible ? 0 : -1;
  }

  window.addEventListener("scroll", updateVisibility, { passive: true });
  updateVisibility();
}

function setupReadingProgress() {
  const progress = document.querySelector("[data-reading-progress] span");
  if (!progress) return;

  let frameRequested = false;
  function updateProgress() {
    if (frameRequested) return;
    frameRequested = true;
    window.requestAnimationFrame(() => {
      const scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
      const amount = scrollableHeight > 0 ? Math.min(window.scrollY / scrollableHeight, 1) : 0;
      progress.style.transform = `scaleX(${amount})`;
      frameRequested = false;
    });
  }

  window.addEventListener("scroll", updateProgress, { passive: true });
  window.addEventListener("resize", updateProgress);
  updateProgress();
}

function setShareStatus(message) {
  const status = document.querySelector("[data-share-status]");
  if (status) status.textContent = message;
}

async function copyArticleUrl() {
  const url = window.location.href;
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(url);
    setShareStatus("Article link copied.");
    return;
  }

  const previousFocus = document.activeElement;
  const textArea = document.createElement("textarea");
  textArea.value = url;
  textArea.setAttribute("readonly", "");
  textArea.className = "copy-helper";
  document.body.append(textArea);
  textArea.select();

  try {
    if (typeof document.execCommand !== "function") {
      throw new Error("This browser does not support copying from the page.");
    }
    const copied = document.execCommand("copy");
    if (!copied) throw new Error("The browser did not copy the article link.");
    setShareStatus("Article link copied.");
  } finally {
    textArea.remove();
    previousFocus?.focus();
  }
}

function setupArticleSharing() {
  const copyButton = document.querySelector("[data-copy-link]");
  const shareButton = document.querySelector("[data-share-article]");
  const pinterestLink = document.querySelector("[data-pinterest-link]");
  if (!copyButton && !shareButton && !pinterestLink) return;

  const title = document.querySelector("h1")?.textContent.trim() || document.title;
  const description = document.querySelector('meta[name="description"]')?.content || "";
  const cover = document.querySelector(".article-cover img");
  if (pinterestLink && cover) {
    const params = new URLSearchParams({
      url: window.location.href,
      media: cover.currentSrc || cover.src,
      description: `${title} — ${description}`
    });
    pinterestLink.href = `https://www.pinterest.com/pin/create/button/?${params.toString()}`;
  }

  copyButton?.addEventListener("click", async () => {
    try {
      await copyArticleUrl();
    } catch (error) {
      console.error("Could not copy the article link.", error);
      setShareStatus("The link could not be copied. You can copy it from your browser's address bar.");
    }
  });

  shareButton?.addEventListener("click", async () => {
    try {
      if (navigator.share) {
        await navigator.share({ title, text: description, url: window.location.href });
        setShareStatus("Thanks for sharing.");
      } else {
        await copyArticleUrl();
      }
    } catch (error) {
      if (error.name === "AbortError") return;
      console.error("Could not share the article.", error);
      setShareStatus("Sharing is unavailable in this browser.");
    }
  });
}

function setupNewsletterForm() {
  const form = document.querySelector("[data-newsletter-form]");
  const status = document.querySelector("[data-newsletter-status]");
  if (!form || !status) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    status.textContent = "Thanks for your interest. The newsletter is not connected yet, so your email was not sent.";
  });
}

function setupContactForm() {
  const form = document.querySelector("[data-contact-form]");
  const status = document.querySelector("[data-contact-status]");
  if (!form || !status) return;

  const button = form.querySelector("button[type='submit']");

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    status.textContent = "Sending your message…";
    if (button) button.disabled = true;

    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
      });

      if (response.ok) {
        form.reset();
        status.textContent = "Thank you! Your message was sent. We’ll reply as soon as we can.";
      } else {
        const data = await response.json().catch(() => ({}));
        const details = Array.isArray(data.errors) ? data.errors.map((item) => item.message).join(" ") : "";
        status.textContent = details || "Sorry, something went wrong. Please try again in a moment.";
      }
    } catch (error) {
      console.error("Could not send the contact form.", error);
      status.textContent = "Sorry, your message could not be sent. Please check your connection and try again.";
    } finally {
      if (button) button.disabled = false;
    }
  });
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getImageUrl(image) {
  if (/^https?:\/\//i.test(image)) return image;
  return `${siteRoot}${String(image).replace(/^\/+/, "")}`;
}

function renderSearchCard(article) {
  const articleUrl = `${siteRoot}blog/articles/${encodeURIComponent(article.slug)}/`;
  const categoryUrl = `${siteRoot}blog/categories/${encodeURIComponent(article.categorySlug)}/`;
  const date = new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" })
    .format(new Date(`${article.date}T00:00:00Z`));
  return `<article class="listing-card">
    <a class="listing-card__image" href="${articleUrl}">
      <img src="${escapeHtml(getImageUrl(article.coverImage))}" alt="${escapeHtml(article.coverAlt)}" width="${article.coverWidth}" height="${article.coverHeight}" loading="lazy" />
    </a>
    <div class="listing-card__copy">
      <p class="story-meta"><a href="${categoryUrl}">${escapeHtml(article.category)}</a><time datetime="${escapeHtml(article.date)}">${escapeHtml(date)}</time><span>${article.readingTime} min read</span></p>
      <h2><a href="${articleUrl}">${escapeHtml(article.title)}</a></h2>
      <p>${escapeHtml(article.excerpt)}</p>
      <a class="text-link" href="${articleUrl}">Read the story <span aria-hidden="true">→</span></a>
    </div>
  </article>`;
}

function setupArticleSearch() {
  const list = document.querySelector("#article-list");
  const page = document.querySelector("[data-current-category]");
  const search = document.querySelector("[data-article-search]");
  const category = document.querySelector("[data-category-filter]");
  const tag = document.querySelector("[data-tag-filter]");
  const clear = document.querySelector("[data-clear-filters]");
  const status = document.querySelector("[data-search-status]");
  if (!list || !page || !search || !tag || !clear || !status) return;

  async function loadIndex() {
    const response = await fetch(`${siteRoot}search-index.json`);
    if (!response.ok) {
      throw new Error(`Search index request failed with status ${response.status}.`);
    }
    const articles = await response.json();
    if (!Array.isArray(articles)) throw new Error("The search index is not a list of articles.");
    return articles;
  }

  loadIndex().then((articles) => {
    const fixedCategory = page.dataset.currentCategory;
    function updateResults() {
      const query = search.value.trim().toLocaleLowerCase();
      const selectedCategory = fixedCategory || (category ? category.value : "");
      const selectedTag = tag.value;
      const filtered = articles.filter((article) => {
        const matchesCategory = !selectedCategory || article.categorySlug === selectedCategory;
        const matchesTag = !selectedTag || article.tags.includes(selectedTag);
        const searchable = `${article.title} ${article.excerpt} ${article.category} ${article.tags.join(" ")} ${article.searchText}`
          .toLocaleLowerCase();
        return matchesCategory && matchesTag && searchable.includes(query);
      });

      list.innerHTML = filtered.length
        ? filtered.map(renderSearchCard).join("")
        : '<p class="empty-list">No articles match those filters. Try another word or clear your filters.</p>';
      status.textContent = `Showing ${filtered.length} ${filtered.length === 1 ? "article" : "articles"}.`;
    }

    search.addEventListener("input", updateResults);
    category?.addEventListener("change", updateResults);
    tag.addEventListener("change", updateResults);
    clear.addEventListener("click", () => {
      search.value = "";
      if (category) category.value = "";
      tag.value = "";
      updateResults();
      search.focus();
    });
    updateResults();
  }).catch((error) => {
    console.error("Article search could not be initialized.", error);
    for (const control of [search, category, tag, clear]) {
      if (control) control.disabled = true;
    }
    status.textContent = "Search is unavailable right now. The article list is still available below.";
  });
}

setupMobileNavigation();
setupThemeToggle();
setupBackToTop();
setupReadingProgress();
setupArticleSharing();
setupNewsletterForm();
setupContactForm();
setupArticleSearch();
