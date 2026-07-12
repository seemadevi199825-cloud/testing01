# Metrics Markets CMS — Milestone 2.1: Backend Skeleton

This milestone adds an Express + SQLite backend around your existing static
site without changing its layout, animations, or markup. `index.html`,
`article.html`, `category.html`, `style.css`, and `script.js` were moved
into `/public` byte-for-byte — nothing inside them was edited.

## What's in this milestone

- Express server (`server.js`) serving `/public` as static files
- SQLite database (`better-sqlite3`), auto-created at `/data/metrics-markets.sqlite`
  on first run — no separate database server to install
- Schema for `articles`, `categories`, and `admin_users` (`db/schema.sql`)
- Seed data: your 12 existing articles + 12 categories (the original 6
  crypto topics plus Crypto, Stocks, AI, Technology, Business, World)
- Session middleware installed and configured, ready for the login system
  in Milestone 2.2 (not wired to any routes yet)

## Setup

```bash
npm install
cp .env.example .env
```

Open `.env` and set a real `SESSION_SECRET`. You can generate one with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Then start the server:

```bash
npm start
```

Visit **http://localhost:3000** — the site should look and behave exactly
as it did before (it's still reading from the hardcoded `NEWS_DATA` array
in `script.js`; the front end doesn't talk to the database yet).

Visit **http://localhost:3000/api/health** — you should see:

```json
{ "status": "ok", "message": "Metrics Markets CMS backend is running." }
```

Check your terminal output — you should see confirmation that the database
was created and seeded:

```
Seeded 12 categories.
Seeded 12 articles.
SQLite database ready at .../data/metrics-markets.sqlite
Metrics Markets CMS listening at http://localhost:3000
```

## Project structure

```
metrics-markets-cms/
├── server.js              Express entry point
├── package.json
├── .env.example            Copy to .env — holds SESSION_SECRET, PORT
├── .gitignore
├── db/
│   ├── schema.sql          Table definitions
│   └── database.js         Opens/initializes SQLite, seeds initial data
├── data/                   metrics-markets.sqlite is created here (gitignored)
└── public/                 Your existing static site, unmodified
    ├── index.html
    ├── article.html
    ├── category.html
    ├── style.css
    ├── script.js
    └── uploads/             Featured images will land here (Milestone 2.4)
```

## Milestone 2.2: Secure admin login

Adds a real authentication system:

- Passwords are hashed with **bcrypt** (12 salt rounds) — never stored in
  plain text, and the login endpoint gives the same error whether the
  username or the password was wrong, so it can't be used to guess valid
  usernames.
- Sessions use `express-session` with an **httpOnly** cookie — a
  session ID sits in the cookie, but the actual login state lives
  server-side, so it can't be read or forged from JavaScript in the
  browser.
- `req.session.regenerate()` runs on every successful login to prevent
  session fixation.
- `requireAuth` middleware protects any admin API route — try
  `GET /api/admin/ping` without logging in first and you'll get a 401.

### Create your admin account

This has to be run locally, in your own terminal — it's a CLI script, not
a web page, on purpose:

```bash
node scripts/create-admin.js
```

It'll prompt for a username and password (8+ characters minimum) and hash
it before storing it. Re-running it for the same username updates the
password instead of creating a duplicate.

### Try the full flow

```bash
npm start
```

1. Visit `http://localhost:3000/admin/login.html`
2. Log in with the account you just created
3. You'll land on `admin/dashboard.html` — a placeholder for now, but it
   proves the session is real: it calls `/api/session` on load and bounces
   back to the login page if you're not authenticated
4. Click the logout icon (top right) — you should be sent back to the
   login page, and `/api/admin/ping` should now return 401 again

## Project structure

```
metrics-markets-cms/
├── server.js
├── package.json
├── .env.example
├── .gitignore
├── db/
│   ├── schema.sql
│   └── database.js
├── scripts/
│   └── create-admin.js     Run locally to create/update the admin account
├── routes/
│   └── auth.routes.js       /api/login, /api/logout, /api/session, /api/admin/ping
├── middleware/
│   └── requireAuth.js       Guards any admin-only API route
├── data/                    metrics-markets.sqlite (gitignored)
└── public/
    ├── index.html, article.html, category.html, style.css, script.js   (unchanged)
    ├── uploads/              Featured images land here (Milestone 2.4)
    └── admin/
        ├── login.html
        ├── login.js
        ├── dashboard.html    Placeholder — real dashboard UI in 2.3
        ├── dashboard.js
        └── admin.css         Shared admin layout, built on style.css tokens
```

## Milestone 2.3: Admin dashboard

The dashboard is now real, backed by the database:

- `GET /api/admin/articles?status=&category=` (protected) returns the
  article list, optionally filtered by status (`draft`/`published`) and/or
  category ID
- `DELETE /api/admin/articles/:id` (protected) removes an article
- `GET /api/categories` (public) powers the category filter dropdown —
  this same endpoint will drive the public site's category nav from
  Milestone 2.5 onward
- The dashboard table shows title, category (with its accent color),
  status badge, last-updated date, and row actions
- Status filter uses the site's existing `.chip` component; category
  filter is a glass-styled `<select>`
- Delete asks for confirmation, then re-fetches the list
- "New article" and the per-row edit button are visibly present but
  disabled — they turn on in Milestone 2.4 once the editor exists, so you
  aren't left with dead links in the meantime

### Try it

```bash
npm start
```

Log in at `/admin/login.html`, and you should see all 12 seeded articles
in a table. Try:
- Clicking **Published** / **Draft** / **All** — the list should filter
  instantly (all 12 seeded articles are published, so **Draft** should
  show the empty state)
- Picking a category from the dropdown — the list should narrow to just
  that category
- Deleting an article — confirm the dialog, and it should disappear from
  the list (it's gone from the database, not just hidden)

## Project structure

```
metrics-markets-cms/
├── server.js
├── package.json
├── .env.example
├── .gitignore
├── db/
│   ├── schema.sql
│   └── database.js
├── scripts/
│   └── create-admin.js
├── routes/
│   ├── auth.routes.js        /api/login, /api/logout, /api/session, /api/admin/ping
│   └── articles.routes.js    /api/admin/articles (list, delete), /api/categories
├── middleware/
│   └── requireAuth.js
├── data/                      metrics-markets.sqlite (gitignored)
└── public/
    ├── index.html, article.html, category.html, style.css, script.js   (unchanged)
    ├── uploads/                Featured images land here (Milestone 2.4)
    └── admin/
        ├── login.html, login.js
        ├── dashboard.html      Real article table with filters + delete
        ├── dashboard.js
        └── admin.css           Toolbar, table, and badge styles added this milestone
```

## Milestone 2.4: Article editor

The dashboard's "New article" and edit buttons are now live, pointing at a
real create/edit form:

- `public/admin/editor.html` + `editor.js` — one page handles both modes:
  visiting `editor.html` creates a new article, `editor.html?id=5` edits
  article 5 (loads its data on open)
- **Featured image upload** — selecting a file immediately uploads it to
  `POST /api/upload` (protected, 5MB limit, JPEG/PNG/WEBP/GIF only,
  filename randomized server-side so nothing about the original filename
  is trusted), and shows a live preview
- **Save draft** vs **Publish** are two separate buttons, both hitting
  the same `POST /api/admin/articles` (create) or
  `PUT /api/admin/articles/:id` (edit) — only the `status` field differs
- Slugs are generated from the title automatically and kept unique
  (`my-headline`, `my-headline-2`, …) — recomputed on every save in case
  you change the title
- `published_at` is stamped the first time an article's status becomes
  `published`, and left alone after that even if you re-save it — so an
  article's original publish date doesn't drift every time you tweak a typo

### Try it

```bash
npm start
```

From the dashboard:
- Click **New article** — fill in a title, a paragraph or two of body
  HTML, pick a category, upload an image, then **Save draft**. It should
  return you to the dashboard with a new **Draft** row.
- Click that row's edit icon — your content should be pre-filled,
  including the image preview. Click **Publish** — the row's badge should
  flip to **Published**.
- Try uploading a non-image file, or one over 5MB — you should get a
  clear inline error instead of a crash.

## Project structure

```
metrics-markets-cms/
├── server.js
├── package.json
├── .env.example
├── .gitignore
├── db/
│   ├── schema.sql
│   └── database.js
├── scripts/
│   └── create-admin.js
├── routes/
│   ├── auth.routes.js        /api/login, /api/logout, /api/session, /api/admin/ping
│   ├── articles.routes.js    list, get-one, create, update, delete, /api/categories
│   └── upload.routes.js      /api/upload — featured image
├── middleware/
│   ├── requireAuth.js
│   └── upload.js              multer config: type/size validation, safe filenames
├── data/                      metrics-markets.sqlite (gitignored)
└── public/
    ├── index.html, article.html, category.html, style.css, script.js   (unchanged)
    ├── uploads/                 Uploaded featured images land here (gitignored)
    └── admin/
        ├── login.html, login.js
        ├── dashboard.html, dashboard.js   New article + edit now link to editor.html
        ├── editor.html, editor.js          New this milestone
        └── admin.css                       Editor form/image styles added this milestone
```

## Milestone 2.5: Go live / dynamic homepage

`index.html`, `category.html`, and `article.html` now fetch from the real
API (`GET /api/articles`, `GET /api/articles/:slug`, `GET /api/categories`)
instead of a hardcoded array. `article.html` reads a `?slug=` query param.
Publishing an article in the dashboard makes it appear on the homepage,
its category page, and its own article page immediately.

## Milestone 2.6: SEO, sitemap & structured data

- Per-page `<title>`, meta description, canonical URL, Open Graph, and
  Twitter Card tags — static on `index.html`, populated at runtime from
  the article/category data on `category.html` and `article.html`
- JSON-LD structured data (`Organization`/`WebSite` site-wide,
  `CollectionPage` on category pages, `Article` on article pages)
- `GET /sitemap.xml` (`routes/sitemap.routes.js`) — dynamically lists the
  homepage, every category, and every published article; drafts are
  excluded
- `robots.txt` pointing crawlers at the sitemap

## Milestone 2.6 Part 8: Mobile, accessibility & production release

The final pass before release, covering the whole project (public site
and `/admin`) without changing any architecture, routes, or data model:

- **Mobile** — the admin dashboard's article table now collapses into a
  stacked, labeled card layout below 720px instead of a cramped 5-column
  grid; the admin topbar, toolbar, and editor's image/action controls
  wrap and stack on small screens; tap targets are enlarged on
  touch devices (`(hover: none), (pointer: coarse)`) without affecting
  desktop sizing
- **Accessibility** — added a site-wide `:focus-visible` ring so every
  link, button, chip, card, and form control has a visible keyboard
  focus state (previously only the admin auth/editor inputs had one);
  the dashboard's status filter chips now use proper `role="tab"` /
  `aria-selected` semantics matching the pattern already used on
  `category.html`; raised `--text-tertiary` from 38% to 50% white so
  small/muted text (badges, table meta, hints) clears WCAG AA contrast
  (was ~3.5:1, now ~5.3:1) — all other text and accent-color tokens
  were audited and already pass
- **Production audit** — searched the full project for TODO/FIXME/
  placeholder/demo markers and any leftover "Nimbus" naming; none found
  outside of intentional UI copy (input placeholders, the "Coming soon"
  right-rail widget, and the documented Blogger-template loop markers,
  none of which are unfinished code). Verified every route, the SQLite
  connection, session auth, image upload, and all CMS features end to
  end: login/logout, session guard, create/edit/publish/unpublish/delete
  an article, image upload + serving, category/article/homepage API
  responses, `sitemap.xml`, and the custom 404 for both page and API
  requests
- **Stale docs** — this README previously stopped documenting at
  Milestone 2.4 even though 2.5 and 2.6 were already built; the sections
  above now match the shipped code, and a leftover "placeholder — full
  build in Milestone 2.3" comment in `admin.css` (from before the
  dashboard existed) was corrected

No architecture, folder structure, database schema, or API contract
changed in this pass — every edit was additive CSS/markup/JS on top of
the existing files.

## Project structure

```
metrics-markets-cms/
├── server.js
├── package.json
├── .env.example
├── .gitignore
├── db/
│   ├── schema.sql
│   └── database.js
├── scripts/
│   └── create-admin.js
├── routes/
│   ├── auth.routes.js        /api/login, /api/logout, /api/session, /api/admin/ping
│   ├── articles.routes.js    admin CRUD + /api/categories + public /api/articles
│   ├── upload.routes.js      /api/upload — featured image
│   └── sitemap.routes.js     /sitemap.xml
├── middleware/
│   ├── requireAuth.js
│   └── upload.js
├── data/                      metrics-markets.sqlite (gitignored)
└── public/
    ├── index.html, category.html, article.html   Dynamic, fetch from the API
    ├── style.css, script.js
    ├── robots.txt, 404.html
    ├── assets/                 Favicons + OG image
    ├── uploads/                 Uploaded featured images land here (gitignored)
    └── admin/
        ├── login.html, login.js
        ├── dashboard.html, dashboard.js   Responsive table/card layout
        ├── editor.html, editor.js
        └── admin.css
```

Milestone 2.6 is complete.
