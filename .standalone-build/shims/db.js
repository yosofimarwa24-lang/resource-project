/**
 * Browser replacement for src/db.js.
 * Keeps the exact same query API as the Node version, but runs SQLite inside
 * the page with sql.js (WebAssembly) so the standalone build needs no server.
 */
let conn = null;

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'individual',
    org_name      TEXT,
    about         TEXT,
    city          TEXT DEFAULT 'Herat',
    district      TEXT,
    phone         TEXT,
    verified      INTEGER NOT NULL DEFAULT 0,
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS categories (
    id    INTEGER PRIMARY KEY AUTOINCREMENT,
    slug  TEXT NOT NULL UNIQUE,
    name  TEXT NOT NULL,
    icon  TEXT,
    blurb TEXT
  );

  CREATE TABLE IF NOT EXISTS listings (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    owner_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title        TEXT NOT NULL,
    description  TEXT,
    category_id  INTEGER REFERENCES categories(id),
    condition    TEXT NOT NULL DEFAULT 'good',
    listing_type TEXT NOT NULL DEFAULT 'donation',
    price        INTEGER,
    city         TEXT DEFAULT 'Herat',
    district     TEXT,
    image_url    TEXT,
    status       TEXT NOT NULL DEFAULT 'active',
    views        INTEGER NOT NULL DEFAULT 0,
    ai_label     TEXT,
    ai_confidence REAL,
    ai_summary   TEXT,
    created_at   TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS ai_analyses (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    listing_id     INTEGER REFERENCES listings(id) ON DELETE CASCADE,
    user_id        INTEGER,
    item_label     TEXT,
    category_slug  TEXT,
    confidence     REAL,
    materials      TEXT,
    condition_hint TEXT,
    reuse_ideas    TEXT,
    safety         TEXT,
    next_action    TEXT,
    weight_kg      REAL,
    co2_kg         REAL,
    engine         TEXT,
    features       TEXT,
    created_at     TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS requests (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    requester_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title        TEXT NOT NULL,
    description  TEXT,
    category_id  INTEGER REFERENCES categories(id),
    urgency      TEXT NOT NULL DEFAULT 'normal',
    city         TEXT DEFAULT 'Herat',
    district     TEXT,
    status       TEXT NOT NULL DEFAULT 'open',
    created_at   TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS favorites (
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    listing_id INTEGER NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, listing_id)
  );

  CREATE TABLE IF NOT EXISTS conversations (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    listing_id INTEGER REFERENCES listings(id) ON DELETE CASCADE,
    user_a     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_b     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (listing_id, user_a, user_b)
  );

  CREATE TABLE IF NOT EXISTS messages (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    sender_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    body            TEXT NOT NULL,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS impact_events (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    listing_id INTEGER REFERENCES listings(id) ON DELETE SET NULL,
    user_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
    kind       TEXT NOT NULL,
    weight_kg  REAL NOT NULL DEFAULT 0,
    co2_kg     REAL NOT NULL DEFAULT 0,
    note       TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS community_posts (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    author_id  INTEGER REFERENCES users(id) ON DELETE SET NULL,
    title      TEXT NOT NULL,
    body       TEXT,
    kind       TEXT NOT NULL DEFAULT 'story',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS shared_items (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT NOT NULL,
    category    TEXT NOT NULL,
    condition   TEXT NOT NULL,
    location    TEXT NOT NULL,
    description TEXT NOT NULL,
    contact     TEXT,
    image_url   TEXT,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS reports (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    reporter_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    target_type TEXT NOT NULL,
    target_id   INTEGER,
    reason      TEXT NOT NULL,
    status      TEXT NOT NULL DEFAULT 'open',
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS contact_messages (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT,
    email      TEXT,
    topic      TEXT,
    body       TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_listings_status ON listings(status);
  CREATE INDEX IF NOT EXISTS idx_listings_owner ON listings(owner_id);
  CREATE INDEX IF NOT EXISTS idx_listings_cat ON listings(category_id);
  CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id);
  CREATE INDEX IF NOT EXISTS idx_impact_user ON impact_events(user_id);
`;

export function initDb(SQL, bytes) {
  conn = bytes ? new SQL.Database(bytes) : new SQL.Database();
  conn.exec('PRAGMA foreign_keys = ON;');
  conn.exec(SCHEMA);
}

export function exportDb() {
  return conn.export();
}

export function all(sql, ...params) {
  const stmt = conn.prepare(sql);
  try {
    if (params.length) stmt.bind(params);
    const rows = [];
    while (stmt.step()) rows.push(stmt.getAsObject());
    return rows;
  } finally {
    stmt.free();
  }
}

export function get(sql, ...params) {
  const stmt = conn.prepare(sql);
  try {
    if (params.length) stmt.bind(params);
    return stmt.step() ? stmt.getAsObject() : undefined;
  } finally {
    stmt.free();
  }
}

export function run(sql, ...params) {
  conn.run(sql, params);
  const changes = conn.getRowsModified();
  const row = get('SELECT last_insert_rowid() AS id');
  return { changes, lastInsertRowid: Number(row?.id ?? 0) };
}

export function tx(fn) {
  conn.exec('BEGIN');
  try {
    const result = fn();
    conn.exec('COMMIT');
    return result;
  } catch (err) {
    conn.exec('ROLLBACK');
    throw err;
  }
}
