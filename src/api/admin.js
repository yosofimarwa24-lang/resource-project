import { all, get, run } from '../db.js';
import { requireAdmin } from '../auth.js';
import { HttpError } from '../http.js';

export function register(router) {
  router.get('/api/admin/overview', ({ req }) => {
    requireAdmin(req);
    const counts = get(
      `SELECT
         (SELECT COUNT(*) FROM users) AS users,
         (SELECT COUNT(*) FROM users WHERE verified = 1) AS verified,
         (SELECT COUNT(*) FROM listings) AS listings,
         (SELECT COUNT(*) FROM listings WHERE status = 'active') AS activeListings,
         (SELECT COUNT(*) FROM requests WHERE status = 'open') AS openRequests,
         (SELECT COUNT(*) FROM impact_events) AS impactEvents,
         (SELECT COUNT(*) FROM reports WHERE status = 'open') AS openReports,
         (SELECT COUNT(*) FROM ai_analyses) AS analyses,
         (SELECT COUNT(*) FROM contact_messages) AS contactMessages`,
    );
    const users = all(
      `SELECT id, name, email, role, org_name, city, district, verified, created_at
       FROM users ORDER BY id DESC LIMIT 12`,
    );
    const listings = all(
      `SELECT l.id, l.title, l.status, l.created_at, u.name AS owner_name
       FROM listings l JOIN users u ON u.id = l.owner_id ORDER BY l.id DESC LIMIT 10`,
    );
    const reports = all(
      `SELECT r.*, u.name AS reporter_name FROM reports r
       LEFT JOIN users u ON u.id = r.reporter_id ORDER BY r.id DESC LIMIT 10`,
    );
    return { counts, users, listings, reports };
  });

  router.get('/api/admin/users', ({ req, query }) => {
    requireAdmin(req);
    const q = (query.get('q') || '').trim();
    const rows = q
      ? all(
          `SELECT id, name, email, role, org_name, city, district, verified, created_at
           FROM users WHERE name LIKE ? OR email LIKE ? OR org_name LIKE ? ORDER BY id DESC`,
          `%${q}%`, `%${q}%`, `%${q}%`,
        )
      : all(
          `SELECT id, name, email, role, org_name, city, district, verified, created_at
           FROM users ORDER BY id DESC`,
        );
    return {
      items: rows.map((u) => ({
        id: u.id, name: u.name, email: u.email, role: u.role, orgName: u.org_name,
        city: u.city, district: u.district, verified: !!u.verified, createdAt: u.created_at,
      })),
    };
  });

  router.post('/api/admin/users/:id/verify', ({ req, params, body }) => {
    requireAdmin(req);
    const id = Number(params.id);
    if (!get('SELECT id FROM users WHERE id = ?', id)) throw new HttpError(404, 'That account does not exist.');
    const verified = body.verified === false ? 0 : 1;
    run('UPDATE users SET verified = ? WHERE id = ?', verified, id);
    return { ok: true, verified: !!verified };
  });

  router.get('/api/admin/listings', ({ req }) => {
    requireAdmin(req);
    const rows = all(
      `SELECT l.id, l.title, l.status, l.listing_type, l.city, l.district, l.created_at,
              u.name AS owner_name, c.name AS category_name
       FROM listings l JOIN users u ON u.id = l.owner_id
       LEFT JOIN categories c ON c.id = l.category_id
       ORDER BY l.id DESC LIMIT 100`,
    );
    return { items: rows };
  });

  router.post('/api/admin/listings/:id/status', ({ req, params, body }) => {
    requireAdmin(req);
    const status = ['active', 'reserved', 'completed', 'removed'].includes(body.status) ? body.status : null;
    if (!status) throw new HttpError(400, 'Unknown listing status.');
    run('UPDATE listings SET status = ? WHERE id = ?', status, Number(params.id));
    return { ok: true };
  });

  router.post('/api/admin/reports/:id/resolve', ({ req, params }) => {
    requireAdmin(req);
    run(`UPDATE reports SET status = 'resolved' WHERE id = ?`, Number(params.id));
    return { ok: true };
  });

  router.get('/api/admin/contact', ({ req }) => {
    requireAdmin(req);
    return { items: all('SELECT * FROM contact_messages ORDER BY id DESC LIMIT 50') };
  });
}
