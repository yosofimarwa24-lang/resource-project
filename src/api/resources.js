/**
 * Community Resources — the "Share an Item" board.
 *
 * When DATABASE_URL or POSTGRES_URL is set (for example a Neon Postgres
 * database attached on Vercel), shared items live in that online database so
 * every visitor sees the same board. Without a database URL the same API uses
 * the local SQLite database, seeded with four demo items on first use.
 */
import { all, get, run } from '../db.js';
import { HttpError } from '../http.js';

const MAX_IMAGE_URL_CHARS = 1000;
const MAX_DATA_IMAGE_CHARS = 2_500_000;

const PG_SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS shared_items (
    id          SERIAL PRIMARY KEY,
    title       TEXT NOT NULL,
    category    TEXT NOT NULL,
    condition   TEXT NOT NULL,
    location    TEXT NOT NULL,
    description TEXT NOT NULL,
    contact     TEXT,
    image_url   TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );
`;

const SEED_ITEMS = [
  {
    title: 'Warm winter coats for children (ages 6–12)',
    category: 'Clothing & textiles',
    condition: 'Good',
    location: 'District 4, Herat',
    description: 'Four clean, gently used winter coats — two for ages 6–8 and two for ages 9–12. Washed and ready to keep children warm this winter.',
    contact: 'Zahra Ahmadi · 0700 000 101',
    hoursAgo: 3,
  },
  {
    title: 'Low wooden study table',
    category: 'Furniture & woodwork',
    condition: 'Like new',
    location: 'District 7, Herat',
    description: 'Solid pine study table, 100 × 50 cm, with one small scratch on a corner. Sturdy and clean — ideal for a student or a small home office.',
    contact: 'Ahmad Reshad · 0700 000 102',
    hoursAgo: 27,
  },
  {
    title: 'School notebooks and Dari story books',
    category: 'Books & paper',
    condition: 'Good',
    location: 'Injil, Herat',
    description: 'About 30 lined notebooks and 12 Dari story books for primary school children. Most are unused; the rest are clean and carefully kept.',
    contact: 'Mariam Noori · 0700 000 103',
    hoursAgo: 52,
  },
  {
    title: 'Cooking pots and serving trays',
    category: 'Kitchen & household',
    condition: 'Fair',
    location: 'District 3, Herat',
    description: 'Three aluminium cooking pots with lids and two metal serving trays. Well used with a few scratches, but no holes and everything still cooks well.',
    contact: 'Herat Community Kitchen · 0700 000 104',
    hoursAgo: 96,
  },
];

/* ---------- Input handling ---------- */

function clean(value, max) {
  return String(value ?? '').replace(/\u0000/g, '').trim().slice(0, max);
}

function normalizeImage(value) {
  const raw = String(value ?? '').trim();
  if (!raw) return null;
  if (raw.length <= MAX_IMAGE_URL_CHARS && /^https?:\/\/[^\s]+$/i.test(raw)) return raw;
  if (raw.length <= MAX_DATA_IMAGE_CHARS && /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(raw)) return raw;
  throw new HttpError(400, 'The photo must be a JPG, PNG or WebP image.');
}

function validateInput(body) {
  const data = body && typeof body === 'object' ? body : {};
  const title = clean(data.title, 120);
  const category = clean(data.category, 60);
  const condition = clean(data.condition, 40);
  const location = clean(data.location, 120);
  const description = clean(data.description, 1500);
  const contact = clean(data.contact, 160);
  const imageUrl = normalizeImage(data.imageUrl ?? data.image_url ?? data.image ?? '');

  if (title.length < 3) throw new HttpError(400, 'Please add a clear title for the item.');
  if (category.length < 2) throw new HttpError(400, 'Please choose a category.');
  if (condition.length < 2) throw new HttpError(400, 'Please choose the item condition.');
  if (location.length < 2) throw new HttpError(400, 'Please add where the item can be collected.');
  if (description.length < 5) throw new HttpError(400, 'Please write a short description of the item.');
  if (contact.length < 3) throw new HttpError(400, 'Please add a phone number, WhatsApp or email so neighbours can reach you.');

  return { title, category, condition, location, description, contact, imageUrl };
}

function filtersFromQuery(query) {
  const read = (key, max) => clean(query && typeof query.get === 'function' ? query.get(key) ?? '' : '', max);
  return {
    category: read('category', 80),
    location: read('location', 120),
    q: read('q', 120),
  };
}

function toIso(value) {
  if (value instanceof Date) return value.toISOString();
  const s = String(value ?? '');
  return /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(s) ? `${s.replace(' ', 'T')}Z` : s;
}

function shapeItem(row) {
  return {
    id: Number(row.id),
    title: String(row.title ?? ''),
    category: String(row.category ?? ''),
    condition: String(row.condition ?? ''),
    location: String(row.location ?? ''),
    description: String(row.description ?? ''),
    contact: row.contact == null ? '' : String(row.contact),
    imageUrl: row.image_url == null || row.image_url === '' ? null : String(row.image_url),
    createdAt: toIso(row.created_at),
  };
}

/* ---------- PostgreSQL (Neon) storage ---------- */

function databaseUrl() {
  if (typeof process === 'undefined' || !process.env) return '';
  return String(process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim();
}

function poolConfig(connectionString) {
  const config = {
    connectionString,
    max: 3,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 10_000,
  };
  let url;
  try {
    url = new URL(connectionString);
  } catch {
    return config; // Let pg report malformed connection strings itself.
  }
  const host = url.hostname.toLowerCase();
  const local = host === 'localhost' || host === '127.0.0.1' || host === '::1' || host === '[::1]';
  const sslMode = (url.searchParams.get('sslmode') || '').toLowerCase();

  // Neon URLs sometimes include channel_binding=require, which node-postgres does not use.
  url.searchParams.delete('channel_binding');
  if (sslMode) url.searchParams.delete('sslmode');
  config.connectionString = url.toString();

  if (sslMode === 'disable') config.ssl = false;
  else if (sslMode) config.ssl = { rejectUnauthorized: sslMode === 'verify-ca' || sslMode === 'verify-full' };
  else config.ssl = local ? false : { rejectUnauthorized: false };

  return config;
}

let pgState = null;

async function ensurePgSchema(pool) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Serialises table creation and the first-run seed when several serverless instances start together.
    await client.query("SELECT pg_advisory_xact_lock(hashtext('resource_shared_items_seed_v1'))");
    await client.query(PG_SCHEMA_SQL);
    const { rows } = await client.query('SELECT COUNT(*)::int AS count FROM shared_items');
    if (rows[0].count === 0) {
      for (const item of SEED_ITEMS) {
        await client.query(
          `INSERT INTO shared_items
             (title, category, condition, location, description, contact, image_url, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
          [
            item.title, item.category, item.condition, item.location, item.description,
            item.contact, item.imageUrl || null,
            new Date(Date.now() - item.hoursAgo * 3600 * 1000),
          ],
        );
      }
    }
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

async function getPgPool() {
  const url = databaseUrl();
  if (!url) return null;

  try {
    if (!pgState || pgState.url !== url) {
      if (pgState?.pool) pgState.pool.end().catch(() => {});
      const pg = await import('pg');
      const Pool = pg.Pool || pg.default?.Pool;
      if (!Pool) throw new Error('The pg driver did not provide a Pool.');
      const pool = new Pool(poolConfig(url));
      pool.on('error', (err) => console.error('[resources] PostgreSQL pool error:', err?.message || err));
      pgState = { url, pool, ready: null };
    }

    const state = pgState;
    if (!state.ready) {
      state.ready = ensurePgSchema(state.pool).catch((err) => {
        if (pgState === state) state.ready = null;
        throw err;
      });
    }
    await state.ready;
    return state.pool;
  } catch (err) {
    console.error('[resources] PostgreSQL connection failed:', err?.message || err);
    throw new HttpError(503, 'The community resources database is not reachable right now. Please try again shortly.');
  }
}

async function listPg(pool, filters = {}) {
  const where = [];
  const params = [];
  if (filters.category) {
    params.push(`%${filters.category}%`);
    where.push(`category ILIKE $${params.length}`);
  }
  if (filters.location) {
    params.push(`%${filters.location}%`);
    where.push(`location ILIKE $${params.length}`);
  }
  if (filters.q) {
    params.push(`%${filters.q}%`);
    const n = params.length;
    where.push(`(title ILIKE $${n} OR description ILIKE $${n})`);
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const { rows } = await pool.query(
    `SELECT id, title, category, condition, location, description, contact, image_url, created_at
     FROM shared_items
     ${clause}
     ORDER BY created_at DESC, id DESC`,
    params,
  );
  return rows.map(shapeItem);
}

async function insertPg(pool, input) {
  const { rows } = await pool.query(
    `INSERT INTO shared_items (title, category, condition, location, description, contact, image_url)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id, title, category, condition, location, description, contact, image_url, created_at`,
    [input.title, input.category, input.condition, input.location, input.description, input.contact, input.imageUrl],
  );
  return shapeItem(rows[0]);
}

/* ---------- Local SQLite fallback (no DATABASE_URL set) ---------- */

let localSeeded = false;

function ensureLocalSeeded() {
  if (localSeeded) return;
  const row = get('SELECT COUNT(*) AS count FROM shared_items');
  if (Number(row?.count || 0) === 0) {
    for (const item of SEED_ITEMS) {
      run(
        `INSERT INTO shared_items
           (title, category, condition, location, description, contact, image_url, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now', ?))`,
        item.title, item.category, item.condition, item.location, item.description,
        item.contact, item.imageUrl || null, `-${item.hoursAgo} hours`,
      );
    }
  }
  localSeeded = true;
}

function listLocal(filters = {}) {
  ensureLocalSeeded();
  const where = [];
  const params = [];
  if (filters.category) {
    params.push(`%${filters.category}%`);
    where.push('LOWER(category) LIKE LOWER(?)');
  }
  if (filters.location) {
    params.push(`%${filters.location}%`);
    where.push('LOWER(location) LIKE LOWER(?)');
  }
  if (filters.q) {
    params.push(`%${filters.q}%`, `%${filters.q}%`);
    where.push('(LOWER(title) LIKE LOWER(?) OR LOWER(description) LIKE LOWER(?))');
  }
  const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
  return all(
    `SELECT id, title, category, condition, location, description, contact, image_url, created_at
     FROM shared_items
     ${clause}
     ORDER BY created_at DESC, id DESC`,
    ...params,
  ).map(shapeItem);
}

function insertLocal(input) {
  ensureLocalSeeded();
  const result = run(
    `INSERT INTO shared_items (title, category, condition, location, description, contact, image_url)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    input.title, input.category, input.condition, input.location, input.description, input.contact, input.imageUrl,
  );
  const row = get(
    `SELECT id, title, category, condition, location, description, contact, image_url, created_at
     FROM shared_items WHERE id = ?`,
    Number(result.lastInsertRowid),
  );
  return shapeItem(row);
}

/* ---------- Routes ---------- */

const DB_DOWN_MESSAGE = 'The community resources database is not reachable right now. Please try again shortly.';

export function register(router) {
  router.get('/api/resources', async ({ query }) => {
    const filters = filtersFromQuery(query);
    const pool = await getPgPool();
    if (pool) {
      try {
        const items = await listPg(pool, filters);
        return { items, total: items.length, storage: 'postgres' };
      } catch (err) {
        console.error('[resources] PostgreSQL read failed:', err?.message || err);
        throw new HttpError(503, DB_DOWN_MESSAGE);
      }
    }
    const items = listLocal(filters);
    return { items, total: items.length, storage: 'local' };
  });

  router.post('/api/resources', async ({ body }) => {
    const input = validateInput(body);
    const pool = await getPgPool();
    if (pool) {
      try {
        const item = await insertPg(pool, input);
        return { ok: true, item, storage: 'postgres' };
      } catch (err) {
        console.error('[resources] PostgreSQL insert failed:', err?.message || err);
        throw new HttpError(503, DB_DOWN_MESSAGE);
      }
    }
    const item = insertLocal(input);
    return { ok: true, item, storage: 'local' };
  });
}
