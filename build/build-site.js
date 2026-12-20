import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import matter from "gray-matter";
import { marked } from "marked";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputRoot = path.join(projectRoot, "dist");
const postsRoot = path.join(projectRoot, "content", "posts");
const pagesRoot = path.join(projectRoot, "content", "pages");
const templatesRoot = path.join(projectRoot, "templates");
const defaultSiteUrl = "https://nesandbeans.example";
const configuredSiteUrl = String(process.env.SITE_URL || "").trim();
const parsedSiteUrl = new URL(configuredSiteUrl || defaultSiteUrl);
if (!["http:", "https:"].includes(parsedSiteUrl.protocol)
  || parsedSiteUrl.pathname !== "/"
  || parsedSiteUrl.search
  || parsedSiteUrl.hash
  || parsedSiteUrl.username
  || parsedSiteUrl.password) {
  throw new Error('SITE_URL must be an http(s) origin, such as "https://nesandbeans.com".');
}
const siteOrigin = parsedSiteUrl.origin;
const configuredBasePath = String(process.env.SITE_BASE_PATH || "").replace(/^\/+|\/+$/g, "");
if (configuredBasePath && configuredBasePath.split("/").some((part) => (
  part === "." || part === ".." || !/^[a-zA-Z0-9._~-]+$/.test(part)
))) {
  throw new Error("SITE_BASE_PATH must contain only simple URL path segments.");
}
const siteBasePath = configuredBasePath ? `/${configuredBasePath}/` : "/";
const fallbackSocialImage = "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&h=1800&q=85";

if (!configuredSiteUrl) {
  console.warn(`SITE_URL is not set; generated SEO URLs use the placeholder ${defaultSiteUrl}.`);
}

const categories = [
  {
    name: "Coffee for beginners",
    slug: "beginners",
    description: "Start with the friendly basics: coffee drinks, beans, and the first brews worth learning."
  },
  {
    name: "Machines & brewing",
    slug: "machines-brewing",
    description: "Find a brewing method that fits your mornings, your counter, and the way you like your coffee."
  },
  {
    name: "Mugs & accessories",
    slug: "mugs-accessories",
    description: "Thoughtful mugs and useful coffee accessories, with practical advice before you buy."
  },
  {
    name: "Coffee recipes",
    slug: "recipes",
    description: "Easy coffee drinks to make at home, with flexible ingredients and no special skills required."
  },
  {
    name: "Lifestyle & aesthetic",
    slug: "lifestyle",
    description: "Small rituals, cozy corners, and simple ways to make an everyday cup feel special."
  },
  {
    name: "Coffee industry",
    slug: "coffee-industry",
    description: "Stories about cafés, coffee culture, and the people and ideas shaping the industry."
  },
  {
    name: "Coffee business & operations",
    slug: "coffee-business",
    description: "Practical guides to café pricing, margins, waste, and the decisions that keep coffee businesses healthy."
  },
  {
    name: "Coffee technology & automation",
    slug: "coffee-technology",
    description: "A grounded look at automation and AI tools that can improve coffee quality, service, and operations."
  },
  {
    name: "Coffee products & market trends",
    slug: "coffee-trends",
    description: "Explore changing coffee tastes, new product formats, and the market forces behind them."
  },
  {
    name: "Coffee subscriptions & customer retention",
    slug: "coffee-subscriptions",
    description: "Ideas for building better coffee subscriptions and keeping customers coming back."
  }
];

const categoryByName = new Map(categories.map((category) => [category.name, category]));
const shellTemplate = readTemplate("site-shell.html");
const articleTemplate = readTemplate("article.html");
const listingTemplate = readTemplate("listing.html");
const contentPageTemplate = readTemplate("content-page.html");

function readTemplate(filename) {
  return fs.readFileSync(path.join(templatesRoot, filename), "utf8");
}

function imageUrl(image, root) {
  if (/^https?:\/\//i.test(image)) {
    return image;
  }
  if (/^(?:javascript|data):/i.test(image)) {
    throw new Error(`Unsupported cover image URL: ${image}`);
  }
  return `${root}${image.replace(/^\/+/, "")}`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function fillTemplate(template, values) {
  return template.replace(/\{\{(\w+)\}\}/g, (_match, key) => String(values[key] ?? ""));
}

function absoluteSiteUrl(route = "") {
  const cleanRoute = String(route).replace(/^\/+/, "");
  return new URL(`${siteBasePath}${cleanRoute}`, `${siteOrigin}/`).href;
}

function absoluteImageUrl(image) {
  const value = String(image || fallbackSocialImage);
  if (/^https?:\/\//i.test(value)) {
    return value;
  }
  if (/^(?:javascript|data):/i.test(value)) {
    throw new Error(`Unsupported social image URL: ${value}`);
  }
  return absoluteSiteUrl(value);
}

function safeJsonForHtml(value) {
  return JSON.stringify(value).replace(/[<>&\u2028\u2029]/g, (character) => ({
    "<": "\\u003c",
    ">": "\\u003e",
    "&": "\\u0026",
    "\u2028": "\\u2028",
    "\u2029": "\\u2029"
  })[character]);
}

function escapeXml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function organizationStructuredData() {
  return {
    "@type": "Organization",
    "@id": `${absoluteSiteUrl()}#organization`,
    name: "Nes And Beans",
    url: absoluteSiteUrl(),
    description: "A cozy, beginner-friendly coffee journal with simple brewing advice, thoughtful gear guides, recipes, and coffee stories."
  };
}

function websiteStructuredData() {
  return {
    "@type": "WebSite",
    "@id": `${absoluteSiteUrl()}#website`,
    url: absoluteSiteUrl(),
    name: "Nes And Beans",
    publisher: { "@id": `${absoluteSiteUrl()}#organization` }
  };
}

function breadcrumbStructuredData(items) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteSiteUrl(item.route)
    }))
  };
}

function slugify(value) {
  return String(value)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function formatDate(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`Invalid article date: ${value}`);
  }
  return {
    iso: date.toISOString().slice(0, 10),
    display: new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" }).format(date)
  };
}

function writeOutput(relativePath, contents) {
  const destination = path.resolve(outputRoot, relativePath);
  if (!destination.startsWith(`${outputRoot}${path.sep}`)) {
    throw new Error(`Refusing to write outside the output directory: ${relativePath}`);
  }
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.writeFileSync(destination, contents);
}

function renderShell({
  title,
  description,
  body,
  root,
  year,
  canonicalPath,
  ogType = "website",
  ogImage = fallbackSocialImage,
  ogImageAlt = "A warm cup of coffee on a sunlit wooden table",
  ogImageWidth = 1200,
  ogImageHeight = 1800,
  breadcrumbItems = [],
  extraSchema = [],
  noindex = false
}) {
  const canonicalUrl = canonicalPath == null ? "" : absoluteSiteUrl(canonicalPath);
  const graph = [
    organizationStructuredData(),
    websiteStructuredData(),
    ...(breadcrumbItems.length ? [breadcrumbStructuredData(breadcrumbItems)] : []),
    ...extraSchema
  ];
  return fillTemplate(shellTemplate, {
    title: escapeHtml(title.includes("Nes And Beans") ? title : `${title} | Nes And Beans`),
    description: escapeHtml(description),
    body,
    root,
    year,
    canonicalTag: canonicalPath == null ? "" : `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`,
    robotsTag: noindex ? '<meta name="robots" content="noindex, nofollow" />' : "",
    ogType: escapeHtml(ogType),
    openGraphUrlTag: canonicalPath == null ? "" : `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`,
    ogImage: escapeHtml(absoluteImageUrl(ogImage)),
    ogImageAlt: escapeHtml(ogImageAlt),
    ogImageWidth: escapeHtml(ogImageWidth),
    ogImageHeight: escapeHtml(ogImageHeight),
    rssUrl: escapeHtml(absoluteSiteUrl("feed.xml")),
    structuredData: safeJsonForHtml({ "@context": "https://schema.org", "@graph": graph })
  });
}

function readMarkdownFiles(directory) {
  if (!fs.existsSync(directory)) {
    return [];
  }
  return fs.readdirSync(directory)
    .filter((filename) => filename.endsWith(".md"))
    .sort()
    .map((filename) => {
      const source = fs.readFileSync(path.join(directory, filename), "utf8");
      const parsed = matter(source);
      return { data: parsed.data, content: parsed.content.trim(), filename };
    });
}

function preparePosts() {
  const posts = readMarkdownFiles(postsRoot).map((post) => {
    const slug = String(post.data.slug || path.basename(post.filename, ".md"));
    const category = categoryByName.get(post.data.category);
    if (!category) {
      throw new Error(`Unknown category "${post.data.category}" in ${post.filename}`);
    }

    const requiredFields = ["title", "date", "excerpt", "cover_image", "cover_alt", "reading_time"];
    for (const field of requiredFields) {
      if (!post.data[field]) {
        throw new Error(`Missing "${field}" in ${post.filename}`);
      }
    }
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new Error(`Invalid article slug "${slug}" in ${post.filename}`);
    }

    post.slug = slug;
    post.category = category;
    post.date = formatDate(post.data.date);
    post.title = String(post.data.title);
    post.excerpt = String(post.data.excerpt);
    post.tags = Array.isArray(post.data.tags) ? post.data.tags.map(String) : [];
    post.readingTime = Number(post.data.reading_time);
    if (!Number.isInteger(post.readingTime) || post.readingTime < 1) {
      throw new Error(`"reading_time" must be a positive whole number in ${post.filename}`);
    }
    post.coverImage = String(post.data.cover_image);
    post.coverAlt = String(post.data.cover_alt);
    post.coverWidth = Number(post.data.cover_width) || 1200;
    post.coverHeight = Number(post.data.cover_height) || 1800;
    post.html = renderMarkdown(post.content);
    return post;
  });

  return posts.sort((a, b) => b.date.iso.localeCompare(a.date.iso));
}

function renderMarkdown(markdown) {
  const rendered = marked.parse(markdown, { gfm: true });
  const headings = [];
  const counts = new Map();
  const html = rendered.replace(/<h([2-6])>([\s\S]*?)<\/h\1>/g, (_match, depth, inner) => {
    const plainText = inner.replace(/<[^>]*>/g, "");
    const baseId = slugify(plainText) || "section";
    const count = counts.get(baseId) || 0;
    counts.set(baseId, count + 1);
    const id = count === 0 ? baseId : `${baseId}-${count + 1}`;
    headings.push({ depth: Number(depth), id, label: plainText });
    return `<h${depth} id="${id}">${inner}</h${depth}>`;
  });
  return { html, headings };
}

function renderPostCards(posts, root) {
  if (posts.length === 0) {
    return '<p class="empty-list">There are no articles in this topic yet. We are brewing some new reads.</p>';
  }
  return posts.map((post) => `
    <article class="listing-card">
      <a class="listing-card__image" href="${root}blog/articles/${post.slug}/">
        <img src="${escapeHtml(imageUrl(post.coverImage, root))}" alt="${escapeHtml(post.coverAlt)}" width="${post.coverWidth}" height="${post.coverHeight}" loading="lazy" />
      </a>
      <div class="listing-card__copy">
        <p class="story-meta"><a href="${root}blog/categories/${post.category.slug}/">${escapeHtml(post.category.name)}</a><time datetime="${post.date.iso}">${post.date.display}</time><span>${post.readingTime} min read</span></p>
        <h2><a href="${root}blog/articles/${post.slug}/">${escapeHtml(post.title)}</a></h2>
        <p>${escapeHtml(post.excerpt)}</p>
        <a class="text-link" href="${root}blog/articles/${post.slug}/">Read the story <span aria-hidden="true">→</span></a>
      </div>
    </article>
  `).join("");
}

function renderSearchFilters(posts, showCategoryFilter) {
  const tags = [...new Set(posts.flatMap((post) => post.tags))].sort((a, b) => a.localeCompare(b));
  const categoryFilter = showCategoryFilter
    ? `<label class="filter-field" for="category-filter">
        <span>Category</span>
        <select id="category-filter" data-category-filter>
          <option value="">All categories</option>
          ${categories.map((category) => `<option value="${category.slug}">${escapeHtml(category.name)}</option>`).join("")}
        </select>
      </label>`
    : "";
  return `<div class="search-tools" role="search" aria-label="Search and filter articles">
    <label class="filter-field filter-field--search" for="article-search">
      <span>Search articles</span>
      <input id="article-search" type="search" placeholder="Try “pour-over” or “mugs”" autocomplete="off" data-article-search />
    </label>
    ${categoryFilter}
    <label class="filter-field" for="tag-filter">
      <span>Tag</span>
      <select id="tag-filter" data-tag-filter>
        <option value="">All tags</option>
        ${tags.map((tag) => `<option value="${escapeHtml(tag)}">${escapeHtml(tag)}</option>`).join("")}
      </select>
    </label>
    <button class="clear-filters" type="button" data-clear-filters>Clear filters</button>
  </div>`;
}

function renderTopicLinks(root) {
  return `<nav class="topic-nav" id="topics" aria-label="Browse coffee topics">
    ${categories.map((category) => `<a href="${root}blog/categories/${category.slug}/">${escapeHtml(category.name)} <span aria-hidden="true">↗</span></a>`).join("")}
  </nav>`;
}

function renderTableOfContents(headings) {
  const items = headings.filter((heading) => heading.depth === 2);
  if (items.length < 2) {
    return "";
  }
  return `<nav class="toc" aria-label="Table of contents">
    <h2>In this article</h2>
    <ol>${items.map((heading) => `<li><a href="#${heading.id}">${escapeHtml(heading.label)}</a></li>`).join("")}</ol>
  </nav>`;
}

function renderNeighbors(post, posts, root) {
  const index = posts.findIndex((item) => item.slug === post.slug);
  const previous = posts[index + 1];
  const next = posts[index - 1];
  const link = (item, direction) => item
    ? `<a href="${root}blog/articles/${item.slug}/"><span>${direction}</span><strong>${escapeHtml(item.title)}</strong></a>`
    : `<span class="article-neighbors__empty"></span>`;
  return `${link(previous, "Previous article")}${link(next, "Next article")}`;
}

function articleStructuredData(post) {
  const articleUrl = absoluteSiteUrl(`blog/articles/${post.slug}/`);
  return {
    "@type": "Article",
    "@id": `${articleUrl}#article`,
    mainEntityOfPage: { "@type": "WebPage", "@id": articleUrl },
    headline: post.title,
    description: post.excerpt,
    image: [absoluteImageUrl(post.coverImage)],
    datePublished: post.date.iso,
    author: {
      "@type": "Organization",
      name: "Nes And Beans Editorial",
      url: absoluteSiteUrl("about/")
    },
    publisher: { "@id": `${absoluteSiteUrl()}#organization` },
    articleSection: post.category.name,
    keywords: post.tags
  };
}

function renderArticle(post, posts, root) {
  const related = posts
    .filter((item) => item.slug !== post.slug && item.category.name === post.category.name)
    .concat(posts.filter((item) => item.slug !== post.slug && item.category.name !== post.category.name))
    .slice(0, 2);
  const content = post.html.html;
  const toc = renderTableOfContents(post.html.headings);
  const article = fillTemplate(articleTemplate, {
    root,
    category: escapeHtml(post.category.name),
    categorySlug: post.category.slug,
    date: `<time datetime="${post.date.iso}">${post.date.display}</time>`,
    title: escapeHtml(post.title),
    excerpt: escapeHtml(post.excerpt),
    readingTime: post.readingTime,
    tags: post.tags.map((tag) => `<li>${escapeHtml(tag)}</li>`).join(""),
    draftNote: post.data.starter_draft
      ? '<p class="starter-note">Starter draft: use this structure as a template for your own article.</p>'
      : "",
    coverImage: escapeHtml(imageUrl(post.coverImage, root)),
    coverAlt: escapeHtml(post.coverAlt),
    coverWidth: post.coverWidth,
    coverHeight: post.coverHeight,
    toc,
    content,
    neighbors: renderNeighbors(post, posts, root),
    related: renderPostCards(related, root)
  });
  return renderShell({
    title: post.title,
    description: post.excerpt,
    body: article,
    root,
    year: new Date().getFullYear(),
    canonicalPath: `blog/articles/${post.slug}/`,
    ogType: "article",
    ogImage: post.coverImage,
    ogImageAlt: post.coverAlt,
    ogImageWidth: post.coverWidth,
    ogImageHeight: post.coverHeight,
    breadcrumbItems: [
      { name: "Home", route: "" },
      { name: "The Coffee Journal", route: "blog/" },
      { name: post.category.name, route: `blog/categories/${post.category.slug}/` },
      { name: post.title, route: `blog/articles/${post.slug}/` }
    ],
    extraSchema: [articleStructuredData(post)]
  });
}

function renderListing({ title, description, eyebrow, heading, intro, posts, root, topics, categorySlug }) {
  const canonicalPath = categorySlug ? `blog/categories/${categorySlug}/` : "blog/";
  const breadcrumbItems = [
    { name: "Home", route: "" },
    { name: "The Coffee Journal", route: "blog/" }
  ];
  if (categorySlug) {
    breadcrumbItems.push({ name: title, route: canonicalPath });
  }
  const body = fillTemplate(listingTemplate, {
    eyebrow: escapeHtml(eyebrow),
    heading: escapeHtml(heading),
    intro: escapeHtml(intro),
    topics: topics ? renderTopicLinks(root) : "",
    filters: renderSearchFilters(posts, !categorySlug),
    categorySlug: categorySlug || "",
    cards: renderPostCards(posts, root)
  });
  return renderShell({
    title,
    description,
    body,
    root,
    year: new Date().getFullYear(),
    canonicalPath,
    breadcrumbItems
  });
}

function buildSearchIndex(posts) {
  const entries = posts.map((post) => ({
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    category: post.category.name,
    categorySlug: post.category.slug,
    tags: post.tags,
    date: post.date.iso,
    readingTime: post.readingTime,
    coverImage: post.coverImage,
    coverAlt: post.coverAlt,
    coverWidth: post.coverWidth,
    coverHeight: post.coverHeight,
    searchText: post.content
      .replace(/<[^>]*>/g, " ")
      .replace(/[`*_#>\[\]()]/g, " ")
      .replace(/\s+/g, " ")
      .trim()
  }));
  writeOutput("search-index.json", `${JSON.stringify(entries, null, 2)}\n`);
}

function buildBlogPages(posts) {
  writeOutput("blog/index.html", renderListing({
    title: "The Coffee Journal",
    description: "Browse friendly coffee guides, recipes, gear advice, and stories from Nes And Beans.",
    eyebrow: "The coffee journal",
    heading: "Good reads for your next pour.",
    intro: "Simple, thoughtful coffee advice for beginners and home brewers. Pick a topic and settle in.",
    posts,
    root: "../",
    topics: true,
    categorySlug: ""
  }));

  for (const category of categories) {
    const categoryPosts = posts.filter((post) => post.category.name === category.name);
    writeOutput(`blog/categories/${category.slug}/index.html`, renderListing({
      title: category.name,
      description: category.description,
      eyebrow: "Explore a topic",
      heading: category.name,
      intro: category.description,
      posts: categoryPosts,
      root: "../../../",
      topics: true,
      categorySlug: category.slug
    }));
  }

  for (const post of posts) {
    writeOutput(`blog/articles/${post.slug}/index.html`, renderArticle(post, posts, "../../../"));
  }
}

function buildContentPages(pages) {
  for (const page of pages) {
    const slug = String(page.data.slug || path.basename(page.filename, ".md"));
    const title = String(page.data.title || slug);
    const description = String(page.data.description || "");
    const root = slug === "404" ? siteBasePath : "../";
    const markdown = slug === "404" ? fillTemplate(page.content, { root }) : page.content;
    const body = fillTemplate(contentPageTemplate, {
      heading: escapeHtml(title),
      intro: escapeHtml(String(page.data.intro || "")),
      content: renderMarkdown(markdown).html
    });
    const output = slug === "404" ? "404.html" : `${slug}/index.html`;
    writeOutput(output, renderShell({
      title,
      description,
      body,
      root,
      year: new Date().getFullYear(),
      canonicalPath: slug === "404" ? null : `${slug}/`,
      breadcrumbItems: slug === "404"
        ? []
        : [
            { name: "Home", route: "" },
            { name: title, route: `${slug}/` }
          ],
      noindex: slug === "404"
    }));
  }
}

function buildHomeAndStaticAssets() {
  fs.mkdirSync(outputRoot, { recursive: true });
  const homepageTemplate = fs.readFileSync(path.join(projectRoot, "index.html"), "utf8");
  const homepageDescription = "Nes And Beans is a cozy, beginner-friendly coffee journal with simple brewing advice, thoughtful gear guides, recipes, and coffee stories.";
  const homepageSchema = {
    "@context": "https://schema.org",
    "@graph": [
      organizationStructuredData(),
      websiteStructuredData(),
      breadcrumbStructuredData([{ name: "Home", route: "" }])
    ]
  };
  writeOutput("index.html", fillTemplate(homepageTemplate, {
    description: escapeHtml(homepageDescription),
    canonicalUrl: escapeHtml(absoluteSiteUrl()),
    ogImage: escapeHtml(fallbackSocialImage),
    rssUrl: escapeHtml(absoluteSiteUrl("feed.xml")),
    structuredData: safeJsonForHtml(homepageSchema)
  }));
  fs.copyFileSync(path.join(projectRoot, "styles.css"), path.join(outputRoot, "styles.css"));
  fs.mkdirSync(path.join(outputRoot, "js"), { recursive: true });
  fs.copyFileSync(path.join(projectRoot, "js", "site.js"), path.join(outputRoot, "js", "site.js"));
  const imagesRoot = path.join(projectRoot, "assets", "images");
  if (fs.existsSync(imagesRoot)) {
    fs.cpSync(imagesRoot, path.join(outputRoot, "assets", "images"), { recursive: true });
  }
}

function buildSitemap(posts, pages) {
  const pageRoutes = pages
    .map((page) => String(page.data.slug || path.basename(page.filename, ".md")))
    .filter((slug) => slug !== "404")
    .map((slug) => `${slug}/`);
  const routes = [
    "",
    "blog/",
    ...categories.map((category) => `blog/categories/${category.slug}/`),
    ...posts.map((post) => `blog/articles/${post.slug}/`),
    ...pageRoutes
  ];
  const uniqueRoutes = [...new Set(routes)];
  const locations = uniqueRoutes
    .map((route) => `  <url><loc>${escapeXml(absoluteSiteUrl(route))}</loc></url>`)
    .join("\n");
  writeOutput("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${locations}\n</urlset>\n`);
}

function buildRobots() {
  writeOutput("robots.txt", `User-agent: *\nAllow: /\nSitemap: ${absoluteSiteUrl("sitemap.xml")}\n`);
}

function buildRssFeed(posts) {
  const homepageUrl = absoluteSiteUrl();
  const feedUrl = absoluteSiteUrl("feed.xml");
  const items = posts.map((post) => {
    const url = absoluteSiteUrl(`blog/articles/${post.slug}/`);
    const publicationDate = new Date(`${post.date.iso}T00:00:00.000Z`).toUTCString();
    return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      <pubDate>${escapeXml(publicationDate)}</pubDate>
      <category>${escapeXml(post.category.name)}</category>
      <description>${escapeXml(post.excerpt)}</description>
    </item>`;
  }).join("\n");
  writeOutput("feed.xml", `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Nes And Beans</title>
    <link>${escapeXml(homepageUrl)}</link>
    <description>A cozy, beginner-friendly coffee journal with simple brewing advice, thoughtful gear guides, recipes, and coffee stories.</description>
    <language>en-us</language>
    <lastBuildDate>${escapeXml(new Date().toUTCString())}</lastBuildDate>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />
${items}
  </channel>
</rss>
`);
}

const posts = preparePosts();
if (posts.length === 0) {
  throw new Error("No Markdown articles found in content/posts.");
}
const contentPages = readMarkdownFiles(pagesRoot);
buildHomeAndStaticAssets();
buildBlogPages(posts);
buildContentPages(contentPages);
buildSearchIndex(posts);
buildSitemap(posts, contentPages);
buildRobots();
buildRssFeed(posts);
console.log(`Built ${posts.length} articles and ${categories.length} category pages in dist/.`);
