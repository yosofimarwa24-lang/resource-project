# RE:SOURCE — A Second Life for Everything

RE:SOURCE is an AI-powered resource-reuse platform. It helps people, businesses, repair
workshops, recyclers and charities in Herat (and beyond) give usable items a second life:
snap a photo, get an instant analysis with reuse ideas, and publish it to a community that
can donate, exchange, sell, repair or recycle it.

Everything runs on a single Node.js process with a local SQLite database file and local
images. No CDN and no accounts to create. Google Gemini powers the optional photo scanner,
and the **Community Resources** board can store shared items in an online **Neon Postgres**
database (`pg`) when `DATABASE_URL` or `POSTGRES_URL` is set. Without a database URL the
whole app runs locally with no extra installs.

---

## Quick start

Requirements: **Node.js 22.13 or newer** (uses the built-in `node:sqlite` module). Nothing to
install for local use — the PostgreSQL driver (`pg`) is only loaded when `DATABASE_URL` or
`POSTGRES_URL` is set (run `npm install` once first if you connect Neon Postgres locally).

```powershell
# from the project folder
# 1. Turn on the AI photo scanner: put your free Google Gemini key in .env
#    (create one at https://aistudio.google.com/apikey)
#    .env  ->  GEMINI_API_KEY=your_key_here
# 2. Start the app
node server.js
```

Then open **http://localhost:3000** in your browser. Without `GEMINI_API_KEY`, every other
part of the app still works; only the photo scanner shows a "not connected yet" notice.

To use a different port:

```powershell
$env:PORT = "4173"; node server.js      # PowerShell
PORT=4173 node server.js                # macOS / Linux
```

Optional npm shortcuts: `npm start`, `npm run dev` (auto-restart on file changes),
`npm run seed`, `npm run reset`.

On first run the database is created automatically in `data/resource.db` and filled with
demo content (9 accounts, 22 listings, 7 community requests, 4 posts, 15 impact events). The
Community Resources board adds 4 realistic Herat shared items on its first load.

### Reset the demo data

```powershell
node scripts/reset.js
```

This wipes the database and uploaded images and re-seeds fresh demo content. (Stop the
server first, then start it again.)

---

## Demo accounts

All demo accounts use the password **`resource123`**. The login page also has one-click
buttons that fill these in for you.

| Email | Role | What you can try |
| --- | --- | --- |
| `zahra@example.com` | Individual | Dashboard, listings, requests, matches, favourites, messages, impact |
| `ahmad@example.com` | Individual | Listings, requests, matches |
| `wood@example.com` | Business (Herat Wood Workshop) | Business dashboard, surplus listings, offers |
| `textiles@example.com` | Business (Fatima Noori) | Textile listings, requests |
| `electronics@example.com` | Business (Emran Electronics Repair) | Electronics listings |
| `aid@example.com` | Organization (verified) | Organization dashboard, community requests |
| `maryam@example.com` | Individual | Listings, requests |
| `green@example.com` | Organization (verified, Green Herat Recyclers) | Recycling listings, impact |
| `admin@example.com` | Platform admin | Admin area: users, listings, reports, contact inbox |

---

## What you can do

- **Homepage (`#/`)** — a plain-language guide to the six possible futures for any item
  (Donate, Exchange, Set a Fair Price, Repair, Repurpose, Recycle) and how RE:SOURCE works:
  snap one photo, see the options, choose and connect, track the impact. Listing cards live
  only on Discover, with a "Browse Community Items →" shortcut from the homepage.
- **AI Resource Scanner (`#/scan`)** — upload a photo or take one with your phone camera. The
  browser resizes and compresses the photo, then Google Gemini vision AI analyzes it and
  returns the item name and condition, three creative second-life ideas (with difficulty,
  time and tools), an estimate of waste and CO₂e saved, safety notes and a best next action
  (keep or repurpose it, list it for free for neighbors, or recycle it). You can review and
  edit everything, then publish the listing straight from the result.
- **Second-Life Generator (`#/second-life`)** — describe any item in words (or pick an example)
  and get transformation ideas without publishing anything.
- **Discover (`#/discover`)** — search and filter resources by type, category, district and
  condition; sort by newest; save favourites.
- **Listing page (`#/listing/:id`)** — full details, AI analysis summary, smart matches
  (requests that fit this item), message the owner, offer the item to a matching request,
  edit / mark as reused / remove your own listings, report a listing.
- **Community (`#/community`)** — share success stories and initiatives, browse open community
  needs (requests), post a request, or offer an item to a request. The **Community Resources**
  board at the top of the page lets anyone give away a free item with the **+ Share an Item**
  button (title, category, condition, location, description, contact and an optional photo)
  and shows every shared item newest first. Items posted by neighbours are saved in Neon
  Postgres when a database URL is configured, so everyone sees the same board.
- **Impact tracker (`#/impact`)** — items reused, material recovered (kg), estimated emissions
  avoided (CO₂e), breakdown by category and month, clearly labelled as estimates.
- **Dashboard (`#/dashboard`)** — overview, my listings, my requests, smart matches,
  favourites, messages (conversations and chat), my impact, and profile settings.
- **Admin (`#/admin`)** — overview metrics, member verification, listing moderation, reports
  from members, contact messages. Only admin accounts can open it.
- **Static pages** — how it works (`#/how`), about (`#/about`), contact (`#/contact`) with a
  working contact form that lands in the admin inbox.

### Security and trust features

- Passwords hashed with scrypt (never stored in plain text).
- Signed, HttpOnly session cookies (30 days); sessions survive server restarts.
- Role checks on every protected endpoint (individual / business / organization / admin).
- Input validation and length limits on all forms and API bodies.
- Image uploads validated by magic bytes (PNG, JPEG, WebP; max 4 MB) and stored with random
  names; HTML is escaped before rendering.
- Reporting flow for unsafe or misleading listings; admin moderation queue.
- Exact addresses are never shown — only the district.

---

## How the AI works

The **AI Resource Scanner** (`#/scan` → `POST /api/ai/analyse`) uses **Google Gemini vision
AI** (`src/vision.js`, default model `gemini-2.5-flash`). It needs a `GEMINI_API_KEY` and an
internet connection.

1. In the browser (`public/js/imaging.js`) the photo is resized (max 1100 px) and compressed
   to a JPEG data URL. Nothing leaves the device until you press **Analyze Item**.
2. The server validates the image (JPG, PNG or WebP, max 5 MB), then sends it — together with
   an optional note you typed — to the Gemini API, asking for structured JSON that matches a
   fixed schema.
3. The response is checked and normalized: item name and condition, three second-life ideas,
   estimated kg of waste and CO₂e saved, safety notes and a best next action (`Keep or
   repurpose it`, `List it for free for neighbors`, or `Recycle it`). Results are clearly shown
   as **AI recommendations and estimates** — you review and correct everything before
   publishing.
4. Clear error messages cover the common failures: no photo, unreadable image, item not
   visible, rejected API key, rate limit, timeout and service outage. The key never reaches
   the browser.

`GET /api/ai/status` reports whether the scanner is configured and which model is in use.
The **Second-Life Generator** (`#/second-life`) and the listing scanner analysis used by
`src/ai.js` (`secondLife()`, category list) still run on the local engine without any API key.

For local tests, `GEMINI_API_URL` can point the server at a mock Gemini-compatible endpoint.

---

## Community Resources board (Neon Postgres)

The **Community Resources** section on `#/community` lets anyone share a free item with
neighbours using the **+ Share an Item** button (title, category, condition, location,
description, contact and an optional photo). The board is powered by `/api/resources`:

- `GET /api/resources` — returns all shared items, newest first (`{ items, total, storage }`).
  Optional `?category=`, `?location=` and `?q=` query parameters filter by case-insensitive
  partial match (for example `/api/resources?category=Books&location=Injil`).
- `POST /api/resources` — validates the fields and saves the item, returning `{ ok, item }`
  immediately.

### AI agent discovery and CORS

External AI agents can discover and call the public API without any setup:

- `GET /.well-known/ai-plugin.json` and `GET /api/agent-info` — JSON manifest describing
  RE:SOURCE ("AI-powered resource reuse & community sharing platform for Herat, Afghanistan"),
  its capabilities and links to its API endpoints.
- `GET /openapi.json` — valid OpenAPI 3.0.3 specification documenting
  `GET/POST /api/resources`, `GET /api/listings`, `POST /api/ai/second-life`, plus agent
  info, categories and health.
- All `/api/*`, `/.well-known/ai-plugin.json` and `/openapi.json` responses include
  `Access-Control-Allow-Origin: *`; `OPTIONS` preflight requests return `204` with the
  allowed methods and headers so browser-based agents can call the API directly.

Storage is chosen automatically by `src/api/resources.js`:

1. **Online Neon Postgres** when `DATABASE_URL` or `POSTGRES_URL` is set. The first request
   creates the `shared_items` table if needed (`id SERIAL PRIMARY KEY`, `title`, `category`,
   `condition`, `location`, `description`, `contact`, `image_url`, `created_at`) and seeds
   4 realistic Herat items when the table is empty. Inserts are then visible to every
   visitor on every serverless instance. SSL is enabled automatically for Neon hosts.
2. **Local SQLite fallback** when neither variable is set — the same table lives in
   `data/resource.db` (or the in-browser SQLite in the standalone build), seeded with the
   same 4 demo items. Local development never crashes for lack of a database.

To switch on cloud storage on the challenge Vercel deployment, attach Neon Postgres to the
Vercel project (the challenge admin does this from the Vercel dashboard) and make sure
`DATABASE_URL` (or `POSTGRES_URL`) is set in the project's environment variables. `pg` is
already listed in `package.json` and installed automatically by Vercel. Never paste the
connection string into source files or commit it; `.env` is gitignored. If a database URL
is set but the database cannot be reached, the API answers with a clear 503 message instead
of crashing the app.

---

## Project structure

```
server.js               Node HTTP server: static files, /api router, CORS, discovery, /uploads, SPA fallback
src/
  db.js                 SQLite connection (node:sqlite DatabaseSync), schema init
  auth.js               scrypt password hashing, signed session cookie (rs_session)
  http.js               JSON body reading, responses, static file serving, safe path join
  router.js             tiny method + path-pattern router
  queries.js            shared SQL queries / serialisers
  matching.js           smart matching between listings and requests
  upload.js             image data-URL validation and storage
  vision.js             Google Gemini vision client, prompt + schema, response validation
  ai.js                 local reuse library (categories, second-life generator)
  seed.js               demo data
  api/                  auth, listings, requests, messages, ai, impact, community, resources, discovery, admin
public/
  index.html            app shell (header, mobile nav, main, footer, toasts, modal)
  css/app.css           design system and animations (emerald / forest / warm white)
  js/
    main.js             hash SPA router, header & mobile nav, global handlers
    api.js              fetch wrapper, store, categories, auth state
    ui.js               icons, formatting, toasts, modals, reveal/tilt/parallax helpers
    imaging.js          client-side photo validation, resize + compression
    components.js       listing/request cards, badges, analysis block, score ring
    views/              home, discover, listing, scan, secondlife, community, impact,
                        pages (how/about/contact), auth, dashboard, admin
  fonts/                local Space Grotesk & Inter woff2 files
data/
  resource.db           SQLite database (created on first run)
  uploads/              uploaded listing photos
  .session-secret       random session-signing key (created on first run)
scripts/
  reset.js              wipe + re-seed database and uploads
  seed-cli.js           seed only if the database is empty
  smoke.mjs             API regression test (56 checks)
standalone/
  index.html            single-file offline version — double-click, no server or Node.js needed
.standalone-build/      sources used to rebuild standalone/index.html (esbuild + browser shims)
```

Environment variables:

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | Port the local server listens on |
| `DATA_DIR` | `./data` | Where the database, uploads and session secret are stored |
| `GEMINI_API_KEY` | _(none)_ | **Required for the photo scanner.** Free key from https://aistudio.google.com/apikey |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Optional Gemini model override |
| `GEMINI_API_URL` | `https://generativelanguage.googleapis.com/v1beta` | Optional API base URL override (used for local mock testing) |
| `GEMINI_TIMEOUT_MS` | `45000` | Optional request timeout for the Gemini call |
| `DATABASE_URL` | _(none)_ | **Online storage for Community Resources.** Neon Postgres connection string (e.g. `postgresql://user:password@host/db?sslmode=require`); when set, shared items use Postgres instead of local SQLite |
| `POSTGRES_URL` | _(none)_ | Alternative name for the same Postgres connection string, used when `DATABASE_URL` is not set (Vercel/Neon integrations often set this) |

Put these in a `.env` file next to `server.js` (loaded automatically on start) or in your
hosting provider's environment variables. `.env` is gitignored — see `.env.example`.

---

## Testing

With the server running on the default port (or set `BASE`):

```powershell
$env:BASE = "http://localhost:3000"; node scripts/smoke.mjs
```

The smoke test creates temporary rows — run `node scripts/reset.js` afterwards to restore
clean demo data.

---

## Notes on offline use and deployment

- **Offline:** fonts, styles, scripts, database and the Second-Life Generator are all local.
  The photo scanner is the one feature that needs the internet (it calls Google Gemini) and a
  `GEMINI_API_KEY`. Phone camera capture works on `localhost` in modern browsers; on other
  devices on the same network, use a browser that allows camera on HTTP or serve over HTTPS.
- **Hosting:** the app stores most of its data in a local SQLite file and local images, so for
  permanent data it needs a host with a persistent disk (a small VPS, Render/Railway/Fly with a
  volume, etc.). `vercel.json` + the default export in `server.js` also let it run as a Vercel
  serverless function: by default demo data goes to `/tmp/resource-data`, uploaded photos are
  stored inline in the database, and everything resets to the seeded demo content whenever the
  serverless instance restarts. The **Community Resources** board is the exception: once Neon
  Postgres is attached to the Vercel project and `DATABASE_URL`/`POSTGRES_URL` is set, items
  shared with **+ Share an Item** are saved in Postgres and stay visible to everyone across
  restarts and instances. For a fully permanent online version, move the remaining SQLite
  tables and uploaded photos to hosted storage too, keeping the same API surface.

---

## Standalone offline version (double-click, no server)

`standalone/index.html` packs the complete app — page markup, styles, fonts, scripts and a
small SQLite engine that runs in the browser (sql.js) — into **one file**. It needs no
Node.js, no server, no database install and no internet connection.

- **Open it:** double-click `standalone/index.html` (or drag it into Chrome, Edge, Firefox
  or Safari). Every page works: Home, Discover, listing pages, AI Scanner (local heuristic
  scan — the Gemini-powered scanner lives in the full app), Second Life generator, Community
  (including the Community Resources **+ Share an Item** board), Impact, How it works, About,
  Contact, Log in / Register, Dashboard (all tabs, messages, settings) and the Admin panel.
- **Demo login:** the same demo accounts work (`zahra@example.com` / `resource123`, or use the
  one-click buttons on the login page). First launch seeds the same demo content; every change
  you make is saved automatically on this computer.
- **Where data lives:** in the browser's own storage for that file (IndexedDB, with a
  localStorage fallback). Close the file or the browser and reopen it — your listings, photos,
  messages, posts, shared Community Resources items and login are still there. The offline
  build always uses this in-browser SQLite database (not Neon Postgres), seeded with the same
  4 Community Resources demo items. Clearing the browser's site data for the file resets it to
  fresh demo content. Different browsers keep separate copies.
- **Photos** are stored inside the local database as compressed data URLs (same as the Vercel
  demo mode), so the single file stays portable and nothing is uploaded anywhere.
- **Rebuild it** after changing anything in `src/` or `public/`:

  ```powershell
  cd .standalone-build
  npm install
  node build.mjs
  ```

  `.standalone-build/shims/` holds the small browser replacements for the Node-only modules
  (`db.js`, `auth.js`, `http.js`, `upload.js`); the rest is bundled straight from the normal
  app sources. `standalone/index.html` is generated — do not edit it by hand.

---

## Brand & design

- Name: **RE:SOURCE** — *A Second Life for Everything*
- Palette: emerald green, dark forest green, warm white, soft gray
- Local fonts: Space Grotesk (display) and Inter (body), stored in `public/fonts/`
- Motion: CSS reveals, parallax, tilt and the animated "reuse sphere" on the home hero —
  everything respects `prefers-reduced-motion`
- Mobile-first responsive layout tested down to 320 px wide
