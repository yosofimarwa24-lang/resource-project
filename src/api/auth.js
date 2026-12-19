import { HttpError } from '../http.js';
import { all, get, run } from '../db.js';
import { hashPassword, verifyPassword, createSession, clearSession } from '../auth.js';

const ROLES = ['individual', 'business', 'organization'];

export function shapeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    orgName: row.org_name,
    about: row.about,
    city: row.city,
    district: row.district,
    phone: row.phone,
    verified: !!row.verified,
    createdAt: row.created_at,
  };
}

const clean = (value, max = 200) => String(value ?? '').trim().slice(0, max);

function publicRow(id) {
  return get('SELECT * FROM users WHERE id = ?', id);
}

export function register(router) {
  router.post('/api/auth/register', ({ res, body }) => {
    const name = clean(body.name, 80);
    const email = clean(body.email, 160).toLowerCase();
    const password = String(body.password ?? '');
    const role = ROLES.includes(body.role) ? body.role : 'individual';

    if (name.length < 2) throw new HttpError(400, 'Please enter your name.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) throw new HttpError(400, 'That email address does not look right.');
    if (password.length < 6) throw new HttpError(400, 'Please choose a password with at least 6 characters.');
    if (get('SELECT id FROM users WHERE email = ?', email)) {
      throw new HttpError(409, 'An account with this email already exists. Try logging in instead.');
    }
    if (role !== 'individual' && clean(body.orgName, 120).length < 2) {
      throw new HttpError(400, 'Please add the name of your business or organization.');
    }

    const result = run(
      `INSERT INTO users (name, email, password_hash, role, org_name, city, district, about)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      name,
      email,
      hashPassword(password),
      role,
      role === 'individual' ? null : clean(body.orgName, 120),
      clean(body.city, 80) || 'Herat',
      clean(body.district, 80) || null,
      clean(body.about, 600) || null,
    );

    const id = Number(result.lastInsertRowid);
    createSession(res, id);
    return { user: shapeUser(publicRow(id)) };
  });

  router.post('/api/auth/login', ({ res, body }) => {
    const email = clean(body.email, 160).toLowerCase();
    const password = String(body.password ?? '');
    const row = get('SELECT * FROM users WHERE email = ?', email);
    if (!row || !verifyPassword(password, row.password_hash)) {
      throw new HttpError(401, 'That email and password do not match. Please check and try again.');
    }
    createSession(res, row.id);
    return { user: shapeUser(row) };
  });

  router.post('/api/auth/logout', ({ res }) => {
    clearSession(res);
    return { ok: true };
  });

  router.get('/api/auth/me', ({ user }) => {
    if (!user) return { user: null };
    const stats = get(
      `SELECT
         (SELECT COUNT(*) FROM listings WHERE owner_id = ? AND status = 'active') AS activeListings,
         (SELECT COUNT(*) FROM listings WHERE owner_id = ? AND status = 'completed') AS completedListings,
         (SELECT COUNT(*) FROM requests WHERE requester_id = ? AND status = 'open') AS openRequests,
         (SELECT COUNT(*) FROM favorites WHERE user_id = ?) AS favorites,
         (SELECT COALESCE(SUM(weight_kg), 0) FROM impact_events WHERE user_id = ?) AS kgRecovered,
         (SELECT COALESCE(SUM(co2_kg), 0) FROM impact_events WHERE user_id = ?) AS co2Avoided,
         (SELECT COUNT(*) FROM impact_events WHERE user_id = ?) AS impactEvents`,
      user.id, user.id, user.id, user.id, user.id, user.id, user.id,
    );
    const favorites = all('SELECT listing_id FROM favorites WHERE user_id = ?', user.id).map((f) => f.listing_id);
    return { user: shapeUser(publicRow(user.id)), stats, favorites };
  });

  router.patch('/api/auth/me', ({ user, body }) => {
    if (!user) throw new HttpError(401, 'Please log in to continue.');
    const name = clean(body.name, 80) || user.name;
    run(
      `UPDATE users SET name = ?, org_name = ?, about = ?, city = ?, district = ?, phone = ? WHERE id = ?`,
      name,
      clean(body.orgName, 120) || null,
      clean(body.about, 600) || null,
      clean(body.city, 80) || user.city,
      clean(body.district, 80) || null,
      clean(body.phone, 40) || null,
      user.id,
    );
    return { user: shapeUser(publicRow(user.id)) };
  });
}
