import { all, get, run } from '../db.js';
import { HttpError } from '../http.js';
import { categoryId } from '../queries.js';
import { scoreMatch } from '../matching.js';
import { LISTING_SELECT, shapeListing } from '../queries.js';

const REQUEST_SELECT = `
  SELECT r.*, c.name AS category_name, c.slug AS category_slug,
         u.name AS requester_name, u.role AS requester_role,
         u.verified AS requester_verified, u.org_name AS requester_org
  FROM requests r
  LEFT JOIN categories c ON c.id = r.category_id
  JOIN users u ON u.id = r.requester_id
`;

function shapeRequest(row) {
  return {
    id: row.id,
    title: row.title,
    description: row.description || '',
    category: row.category_slug,
    categoryName: row.category_name || 'Any category',
    urgency: row.urgency,
    city: row.city,
    district: row.district,
    status: row.status,
    createdAt: row.created_at,
    requester: {
      id: row.requester_id,
      name: row.requester_name,
      role: row.requester_role,
      verified: !!row.requester_verified,
      orgName: row.requester_org,
    },
  };
}

export function register(router) {
  router.get('/api/requests', ({ query }) => {
    const where = [];
    const params = [];
    const status = query.get('status') || 'open';
    if (status !== 'all') {
      where.push('r.status = ?');
      params.push(status);
    }
    const category = query.get('category');
    if (category && category !== 'all') {
      where.push('c.slug = ?');
      params.push(category);
    }
    if (query.get('mine') === '1') {
      // filtered by the caller below
    }
    const limit = Math.min(60, Math.max(1, Number(query.get('limit')) || 24));
    const items = all(
      `${REQUEST_SELECT} ${where.length ? `WHERE ${where.join(' AND ')}` : ''}
       ORDER BY CASE r.urgency WHEN 'high' THEN 0 WHEN 'normal' THEN 1 ELSE 2 END, r.created_at DESC
       LIMIT ?`,
      ...params, limit,
    ).map(shapeRequest);
    return { items, total: items.length };
  });

  router.get('/api/requests/mine', ({ user }) => {
    if (!user) throw new HttpError(401, 'Please log in to see your requests.');
    return {
      items: all(`${REQUEST_SELECT} WHERE r.requester_id = ? ORDER BY r.created_at DESC`, user.id).map(shapeRequest),
    };
  });

  router.post('/api/requests', ({ user, body }) => {
    if (!user) throw new HttpError(401, 'Please log in to post a request.');
    const title = String(body.title || '').trim().slice(0, 120);
    if (title.length < 4) throw new HttpError(400, 'Please describe what you need in a few words.');
    const urgency = ['low', 'normal', 'high'].includes(body.urgency) ? body.urgency : 'normal';
    const result = run(
      `INSERT INTO requests (requester_id, title, description, category_id, urgency, city, district)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      user.id,
      title,
      String(body.description || '').trim().slice(0, 1200) || null,
      categoryId(body.category),
      urgency,
      String(body.city || 'Herat').trim().slice(0, 80),
      String(body.district || '').trim().slice(0, 80) || null,
    );
    const row = get(`${REQUEST_SELECT} WHERE r.id = ?`, Number(result.lastInsertRowid));
    return { request: shapeRequest(row) };
  });

  router.patch('/api/requests/:id', ({ user, params, body }) => {
    if (!user) throw new HttpError(401, 'Please log in to continue.');
    const id = Number(params.id);
    const row = get('SELECT * FROM requests WHERE id = ?', id);
    if (!row) throw new HttpError(404, 'That request could not be found.');
    if (row.requester_id !== user.id && user.role !== 'admin') {
      throw new HttpError(403, 'You can only change your own requests.');
    }
    const status = ['open', 'fulfilled', 'closed'].includes(body.status) ? body.status : row.status;
    run('UPDATE requests SET status = ? WHERE id = ?', status, id);
    return { request: shapeRequest(get(`${REQUEST_SELECT} WHERE r.id = ?`, id)) };
  });

  /**
   * Smart matching: pairs the caller's listings with open requests,
   * and the caller's requests with available listings.
   */
  router.get('/api/matches', ({ user }) => {
    if (!user) throw new HttpError(401, 'Please log in to see your matches.');

    const myListings = all(`${LISTING_SELECT} WHERE l.owner_id = ? AND l.status = 'active'`, user.id).map(shapeListing);
    const myRequests = all(`${REQUEST_SELECT} WHERE r.requester_id = ? AND r.status = 'open'`, user.id).map(shapeRequest);
    const openRequests = all(`${REQUEST_SELECT} WHERE r.status = 'open'`).map(shapeRequest);
    const activeListings = all(`${LISTING_SELECT} WHERE l.status = 'active'`).map(shapeListing);

    const forListings = myListings.map((listing) => ({
      listing,
      matches: openRequests
        .filter((r) => r.requester.id !== user.id)
        .map((request) => ({ request, ...scoreMatch(get('SELECT * FROM listings WHERE id = ?', listing.id), get('SELECT * FROM requests WHERE id = ?', request.id)) }))
        .filter((m) => m.score >= 20)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3),
    }));

    const forRequests = myRequests.map((request) => ({
      request,
      matches: activeListings
        .filter((l) => l.owner.id !== user.id)
        .map((listing) => ({
          listing,
          ...scoreMatch(get('SELECT * FROM listings WHERE id = ?', listing.id), get('SELECT * FROM requests WHERE id = ?', request.id)),
        }))
        .filter((m) => m.score >= 20)
        .sort((a, b) => b.score - a.score)
        .slice(0, 3),
    }));

    return { forListings, forRequests };
  });
}
