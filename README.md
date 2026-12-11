# Nes And Beans

A calm, beginner-friendly coffee journal built with HTML, CSS, vanilla
JavaScript, Markdown, and a small Node.js
static-site builder. The builder turns Markdown articles into ordinary HTML;
the published site does not need a server-side application.

## Project structure

```text
/
├── index.html                    # Homepage source
├── styles.css                    # Shared responsive design system
├── package.json                  # Build and preview commands
├── package-lock.json             # Exact npm dependency versions
├── netlify.toml                  # Optional Netlify build configuration
├── build/
│   ├── build-site.js             # Generates the pages in dist/
│   └── serve.js                  # Local preview server
├── js/
│   └── site.js                   # Search, theme, sharing, and navigation
├── content/
│   ├── posts/                    # One Markdown file per coffee article
│   └── pages/                    # About, Contact, legal, and 404 copy
├── templates/
│   ├── site-shell.html           # Shared site header, footer, and metadata
│   ├── article.html              # Shared article page
│   ├── listing.html              # Blog and category listings
│   └── content-page.html         # About, Contact, and legal pages
├── .github/
│   └── workflows/
│       └── deploy.yml            # Builds and deploys to GitHub Pages
├── dist/                         # Generated website; do not edit by hand
│   ├── blog/
│   │   ├── index.html
│   │   ├── articles/<slug>/      # Clean article URLs
│   │   └── categories/<slug>/    # Six coffee topic pages
│   ├── about/ contact/           # Supporting pages
│   ├── privacy-policy/ affiliate-disclosure/
│   ├── terms/ cookie-notice/
│   ├── 404.html
│   ├── search-index.json         # Client-side article search data
│   ├── sitemap.xml               # Search-engine page URLs
│   ├── robots.txt                # Crawler rules and sitemap location
│   ├── feed.xml                  # RSS feed for new articles
│   ├── index.html
│   ├── js/site.js
│   └── styles.css
├── coffee/                       # Earlier article drafts, left untouched
└── blog/                         # Unrelated earlier content, left untouched
```

The eight files in `content/posts/` include the imported coffee articles and
three clearly marked starter drafts. The earlier HTML articles in
`coffee/articles/` have been preserved and are not overwritten. Review the
imported articles and replace the starter drafts with your final copy before
launch.

## Run the site locally

You need Node.js LTS (version 20 or newer). From PowerShell in this folder:

1. Install the project packages once: `npm install`
2. Generate the pages: `npm run build`
3. Start the local preview: `npm run dev`
4. Open `http://localhost:8000` in your browser. Stop the server with
   `Ctrl+C`.

The generated site is written to `dist/`. Run the build again after changing
an article or page. The preview server serves the generated version, not the
source files.

The SEO files use `SITE_URL` as the public site origin. For local builds it
defaults to the reserved placeholder `https://nesandbeans.example` and prints
a warning. Before publishing, set your real HTTPS origin in the same
PowerShell window where you build:

```powershell
$env:SITE_URL = "https://your-real-domain.com"
$env:SITE_BASE_PATH = ""
npm run build
```

For a GitHub Pages project site without a custom domain, set
`SITE_BASE_PATH` to the repository name (for example, `nes-and-beans`) before
building. Canonical URLs, social URLs, the sitemap, and RSS links will use
that path. The feed is published as `feed.xml` at the site root, including
the configured base path.

The blog and category pages support live text search and category/tag filters.
The header includes a mobile menu and a saved light/dark theme preference.
Article pages include copy/share/Pinterest controls, a reading-progress bar,
and related-story navigation. The newsletter form is only a placeholder: it
does not collect or send addresses until connected to an email service.

Product boxes are editorial examples. Replace the sample wording and
`example.com` URL with verified product details and your affiliate link, and
add a clear disclosure before publishing. Never leave placeholder links on a
live site.

## Add an article

1. Copy an existing Markdown file in `content/posts/` and give the copy a
   unique filename and `slug`.
2. Update the front matter at the top. Required fields are `title`, `slug`,
   `date`, `category`, `tags`, `cover_image`, `cover_alt`, `excerpt`, and
   `reading_time`. Use one of the six exact category names shown in the
   examples.
3. Replace the sample article below the second `---` with your own Markdown.
   Use `##` for article section headings; the builder uses them for the
   automatic table of contents.
4. Run `npm run build` and review the new page in the local preview.

`starter_draft: true` adds a visible reminder on sample articles. Remove that
line when replacing a draft with finished editorial copy. `cover_image` can
be an HTTPS image URL or a path to a local image under `assets/images/`.
Use a vertical 2:3 cover for Pinterest previews, write useful alt text, and
confirm you have permission to publish each image.

For the contact page, replace `YOUR_FORM_ID` in `content/pages/contact.md`
with your Formspree form ID before publishing. Until then, the form is a
non-working placeholder. The privacy, affiliate, terms, and cookie pages are
starter copy; review and adapt them for your business, services, and
jurisdiction before launch.

## Stage status

1. **Structure and design:** homepage, brand colors and type, responsive layout.
2. **Pages and content:** generated blog, article, category, About, Contact,
   legal, and 404 pages are in place.
3. **Features:** search, category/tag filtering, theme toggle, mobile menu,
   article sharing, reading tools, and a newsletter placeholder are in place.
4. **SEO and sharing:** canonical and social metadata, Article,
   BreadcrumbList, and Organization structured data, sitemap, robots, and RSS
   are in place. Configure `SITE_URL` before publishing.
5. **Deployment:** GitHub Pages workflow and setup instructions are in place;
   the site has not been published to a public host yet.

The earlier `coffee/` and `blog/` folders have not been deleted or modified by
the new build. The finished website is served from `dist/`.

## Deploy with GitHub Pages

The included GitHub Actions workflow builds the Markdown site and publishes
the contents of `dist/` whenever you push to the `main` branch.

1. Create a GitHub repository. For a personal site, name it
   `<your-username>.github.io`; otherwise use a project name such as
   `nes-and-beans`.
2. From PowerShell in the project folder, connect the files to your repository:

   ```powershell
   git init
   git add .
   git commit -m "Create Nes And Beans coffee blog"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
   git push -u origin main
   ```

3. In the GitHub repository, open **Settings → Pages** and choose **GitHub
   Actions** as the build and deployment source.
4. In **Settings → Secrets and variables → Actions → Variables**, add a
   repository variable named `SITE_BASE_PATH` with the repository name (for
   example, `nes-and-beans`). Personal repositories named
   `<your-username>.github.io` should leave this variable unset.
5. The workflow derives `SITE_URL` as `https://<your-username>.github.io` by
   default. For a custom domain, add an Actions variable named `SITE_URL` with
   the HTTPS origin (for example, `https://coffee.example.com`), leave
   `SITE_BASE_PATH` unset, and configure the domain under **Settings → Pages**
   with the DNS records provided by GitHub.
6. Open the **Actions** tab and wait for **Build and deploy Nes And Beans** to
   finish. GitHub Pages shows the published address under **Settings → Pages**.
   Future pushes to `main` rebuild and deploy the site automatically.

To create a later local build for the same project URL, set `SITE_URL` and
`SITE_BASE_PATH` in your PowerShell window before running `npm run build`.
The generated `dist/` folder is intentionally ignored by Git; the workflow
recreates it from the Markdown and templates on every deployment.

Netlify can use the same source repository instead: set the build command to
`npm ci && npm run build`, the publish directory to `dist`, and configure
`SITE_URL` and `SITE_BASE_PATH` as environment variables in the site settings.

## Final launch checklist

- Replace every starter article draft or confirm `starter_draft: true` is
  removed after the copy is final.
- Replace the sample product-box link and text; keep `rel="sponsored nofollow
  noopener"` on any active affiliate link.
- Review the privacy, affiliate disclosure, terms, and cookie pages for the
  applicable jurisdiction and connected services.
- Replace `YOUR_FORM_ID` in `content/pages/contact.md`, or connect a Netlify
  Forms submission handler.
- Connect the newsletter placeholder to Mailchimp, Buttondown, ConvertKit, or
  another email provider before promising sign-ups.
- Set `SITE_URL` to the real HTTPS domain and set `SITE_BASE_PATH` correctly.
- Verify clean URLs, one H1 per page, canonical tags, sitemap, RSS, and the
  custom 404 page after deployment.
- Test desktop and narrow mobile widths; confirm the menu, search, filters,
  theme toggle, links, and forms work by keyboard and with a pointer.
- Run Lighthouse in Chrome on the homepage and an article page. Improve image
  size/WebP format and remove unused CSS or JavaScript if needed.
  web final URL by netfly https://gleeful-marzipan-c639e9.netlify.app
