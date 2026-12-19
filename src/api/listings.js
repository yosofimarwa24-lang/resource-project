import { all, get, run } from '../db.js';
import { HttpError } from '../http.js';
import { requireUser, requireAdmin } from '../auth.js';
import { LISTING_SELECT, LISTING_TYPES, CONDITIONS, shapeListing, categoryId } from '../queries.js';
import { saveImage } from '../upload.js';
import { scoreMatch } from '../matching.js';

export const IMPACT_DEFAULT_KG = {
  furniture: 18, textiles: 2, electronics: 1.5, appliances: 25, kitchenware: 2,
  'glass-ceramics': 1.5, 'books-paper': 4, metal: 12, bicycles: 14, toys: 2,
  'shoes-bags': 1, construction: 40, packaging: 3, garden: 6, other: 3,
};

const clampInt = (value, min, max, fallback) => {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

export function register(router) {
  router.get('/api/listings', ({ query, user }) => {
    const where = [];
    const params = [];
    const q = (query.get('q') || '').trim();
    const status = query.get('status') || 'active';
    const owner = query.get('owner');
    const category = query.get('category');
    const type = query.get('type');
    const condition = query.get('condition');
    const city = query.get('city');
    const district = query.get('district');

    if (owner === 'me') {
      if (!user) throw new HttpError(401, 'Please log in to see your listings.');
      where.push('l.owner_id = ?');
      params.push(user.id);
      if (status && status !== 'all') {
        where.push('l.status = ?');
        params.push(status);
      }
    } else {
      where.push('l.status = ?');
      params.push(status === 'all' ? 'active' : status);
    }

    if (q) {
      where.push('(l.title LIKE ? OR l.description LIKE ? OR l.ai_label LIKE ?)');
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    if (category && category !== 'all') {
      where.push('c.slug = ?');
      params.push(category);
    }
    if (type && type !== 'all') {
      where.push('l.listing_type = ?');
      params.push(type);
    }
    if (condition && condition !== 'all') {
      where.push('l.condition = ?');
      params.push(condition);
    }
    if (city) {
      where.push('l.city = ?');
      params.push(city);
    }
    if (district) {
      where.push('l.district = ?');
      params.push(district);
    }
    if (query.get('favorites') === '1') {
      if (!user) throw new HttpError(401, 'Please log in to see your saved items.');
      where.push('l.id IN (SELECT listing_id FROM favorites WHERE user_id = ?)');
      params.push(user.id);
    }

    const clause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const sortMap = {
      recent: 'l.created_at DESC, l.id DESC',
      popular: 'l.views DESC, l.created_at DESC',
      price_low: 'l.price IS NULL, l.price ASC',
      price_high: 'l.price DESC',
    };
    const order = sortMap[query.get('sort')] || sortMap.recent;
    const limit = clampInt(query.get('limit'), 1, 60, 24);
    const offset = clampInt(query.get('offset'), 0, 100000, 0);

    const items = all(
      `${LISTING_SELECT} ${clause} ORDER BY ${order} LIMIT ? OFFSET ?`,
      ...params, limit, offset,
    ).map(shapeListing);

    const total = get(
      `SELECT COUNT(*) AS n FROM listings l LEFT JOIN categories c ON c.id = l.category_id ${clause}`,
      ...params,
    ).n;

    return { items, total, limit, offset };
  });

  router.get('/api/listings/:id', ({ params }) => {
    run('UPDATE listings SET views = views + 1 WHERE id = ?', Number(params.id));
    const row = get(`${LISTING_SELECT} WHERE l.id = ?`, Number(params.id));
    if (!row) throw new HttpError(404, 'That listing could not be found.');
    const listing = shapeListing(row);
    const analysisRow = get(
      'SELECT * FROM ai_analyses WHERE listing_id = ? ORDER BY id DESC LIMIT 1',
      listing.id,
    );
    const analysis = analysisRow
      ? {
          itemLabel: analysisRow.item_label,
          confidence: analysisRow.confidence,
          materials: analysisRow.materials ? JSON.parse(analysisRow.materials) : [],
          conditionHint: analysisRow.condition_hint,
          reuseIdeas: analysisRow.reuse_ideas ? JSON.parse(analysisRow.reuse_ideas) : [],
          safety: analysisRow.safety ? JSON.parse(analysisRow.safety) : [],
          nextAction: analysisRow.next_action ? JSON.parse(analysisRow.next_action) : null,
          weightKg: analysisRow.weight_kg,
          co2Kg: analysisRow.co2_kg,
          engine: analysisRow.engine,
        }
      : null;

    const similar = all(
      `${LISTING_SELECT} WHERE l.status = 'active' AND l.id != ? AND (l.category_id = ? OR l.owner_id = ?)
       ORDER BY l.created_at DESC LIMIT 3`,
      listing.id, row.category_id ?? -1, row.owner_id,
    ).map(shapeListing);

    return { listing, analysis, similar };
  });

  router.post('/api/listings', ({ user, body }) => {
    if (!user) throw new HttpError(401, 'Please log in to post an item.');
    const title = String(body.title || '').trim().slice(0, 120);
    const description = String(body.description || '').trim().slice(0, 2000);
    const condition = CONDITIONS[body.condition] ? body.condition : 'good';
    const listingType = LISTING_TYPES[body.listingType] ? body.listingType : 'donation';
    const price = listingType === 'sale' ? clampInt(body.price, 0, 100000000, 0) : null;

    if (title.length < 4) throw new HttpError(400, 'Please give your item a clear title (at least 4 characters).');
    if (listingType === 'sale' && !price) throw new HttpError(400, 'Please add a price for a sale listing.');

    const imageUrl = saveImage(body.image);
    const ai = body.ai && typeof body.ai === 'object' ? body.ai : null;

    const result = run(
      `INSERT INTO listings
        (owner_id, title, description, category_id, condition, listing_type, price, city, district, image_url, ai_label, ai_confidence, ai_summary)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      user.id,
      title,
      description || null,
      categoryId(body.category),
      condition,
      listingType,
      price,
      String(body.city || 'Herat').trim().slice(0, 80),
      String(body.district || '').trim().slice(0, 80) || null,
      imageUrl,
      ai?.itemLabel || null,
      typeof ai?.confidence === 'number' ? ai.confidence : null,
      ai?.summary || null,
    );
    const id = Number(result.lastInsertRowid);

    if (ai) {
      run(
        `INSERT INTO ai_analyses
          (listing_id, user_id, item_label, category_slug, confidence, materials, condition_hint,
           reuse_ideas, safety, next_action, weight_kg, co2_kg, engine, features)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id,
        user.id,
        ai.itemLabel || null,
        ai.category || null,
        typeof ai.confidence === 'number' ? ai.confidence : null,
        JSON.stringify(ai.materials || []),
        ai.conditionHint || null,
        JSON.stringify(ai.reuseIdeas || []),
        JSON.stringify(ai.safety || []),
        ai.nextAction ? JSON.stringify(ai.nextAction) : null,
        ai.estimate?.weightKg ?? null,
        ai.estimate?.co2Kg ?? null,
        ai.engine || 'resource-heuristics-v1',
        JSON.stringify(ai.featuresSeen || {}),
      );
    }

    const row = get(`${LISTING_SELECT} WHERE l.id = ?`, id);
    return { listing: shapeListing(row) };
  });

  router.patch('/api/listings/:id', ({ user, params, body }) => {
    if (!user) throw new HttpError(401, 'Please log in to continue.');
    const id = Number(params.id);
    const existing = get('SELECT * FROM listings WHERE id = ?', id);
    if (!existing) throw new HttpError(404, 'That listing could not be found.');
    if (existing.owner_id !== user.id && user.role !== 'admin') {
      throw new HttpError(403, 'You can only edit your own listings.');
    }

    const title = body.title !== undefined ? String(body.title).trim().slice(0, 120) : existing.title;
    const description = body.description !== undefined ? String(body.description).trim().slice(0, 2000) : existing.description;
    const condition = CONDITIONS[body.condition] ? body.condition : existing.condition;
    const listingType = LISTING_TYPES[body.listingType] ? body.listingType : existing.listing_type;
    const price = listingType === 'sale'
      ? clampInt(body.price ?? existing.price, 0, 100000000, 0)
      : null;
    const status = ['active', 'reserved', 'completed', 'removed'].includes(body.status)
      ? body.status
      : existing.status;

    run(
      `UPDATE listings SET title = ?, description = ?, category_id = ?, condition = ?,
         listing_type = ?, price = ?, district = ?, status = ? WHERE id = ?`,
      title,
      description,
      body.category !== undefined ? categoryId(body.category) : existing.category_id,
      condition,
      listingType,
      price,
      body.district !== undefined ? String(body.district).trim().slice(0, 80) || null : existing.district,
      status,
      id,
    );
    return { listing: shapeListing(get(`${LISTING_SELECT} WHERE l.id = ?`, id)) };
  });

  router.delete('/api/listings/:id', ({ user, params }) => {
    if (!user) throw new HttpError(401, 'Please log in to continue.');
    const id = Number(params.id);
    const existing = get('SELECT owner_id FROM listings WHERE id = ?', id);
    if (!existing) throw new HttpError(404, 'That listing could not be found.');
    if (existing.owner_id !== user.id && user.role !== 'admin') {
      throw new HttpError(403, 'You can only remove your own listings.');
    }
    run(`UPDATE listings SET status = 'removed' WHERE id = ?`, id);
    return { ok: true };
  });

  router.post('/api/listings/:id/favorite', ({ user, params }) => {
    if (!user) throw new HttpError(401, 'Please log in to save items.');
    const id = Number(params.id);
    if (!get('SELECT id FROM listings WHERE id = ?', id)) throw new HttpError(404, 'That listing could not be found.');
    const existing = get('SELECT 1 AS x FROM favorites WHERE user_id = ? AND listing_id = ?', user.id, id);
    if (existing) {
      run('DELETE FROM favorites WHERE user_id = ? AND listing_id = ?', user.id, id);
      return { favorited: false };
    }
    run('INSERT INTO favorites (user_id, listing_id) VALUES (?, ?)', user.id, id);
    return { favorited: true };
  });

  router.post('/api/listings/:id/complete', ({ user, params, body }) => {
    if (!user) throw new HttpError(401, 'Please log in to continue.');
    const id = Number(params.id);
    const listing = get('SELECT * FROM listings WHERE id = ?', id);
    if (!listing) throw new HttpError(404, 'That listing could not be found.');
    if (listing.owner_id !== user.id && user.role !== 'admin') {
      throw new HttpError(403, 'Only the owner can close this listing.');
    }
    if (listing.status === 'completed') throw new HttpError(409, 'This item is already marked as reused.');

    const analysis = get('SELECT weight_kg, co2_kg FROM ai_analyses WHERE listing_id = ? ORDER BY id DESC LIMIT 1', id);
    const categoryRow = get('SELECT slug FROM categories WHERE id = ?', listing.category_id ?? -1);
    const fallback = IMPACT_DEFAULT_KG[categoryRow?.slug] ?? 3;
    const weight = Number(body.weightKg) > 0 ? Number(body.weightKg) : (analysis?.weight_kg || fallback);
    const co2 = analysis?.co2_kg || +(weight * 2.2).toFixed(1);
    const kind = LISTING_TYPES[listing.listing_type]?.impactKind || 'reuse';

    run(`UPDATE listings SET status = 'completed' WHERE id = ?`, id);
    run(
      `INSERT INTO impact_events (listing_id, user_id, kind, weight_kg, co2_kg, note)
       VALUES (?, ?, ?, ?, ?, ?)`,
      id, user.id, kind, +Number(weight).toFixed(1), +Number(co2).toFixed(1),
      `${listing.title} — ${LISTING_TYPES[listing.listing_type]?.verb || 'reused'}`,
    );
    return { ok: true, impact: { weightKg: +Number(weight).toFixed(1), co2Kg: +Number(co2).toFixed(1), kind } };
  });

  router.get('/api/listings/:id/matches', ({ params }) => {
    const listing = get('SELECT * FROM listings WHERE id = ?', Number(params.id));
    if (!listing) throw new HttpError(404, 'That listing could not be found.');
    const requests = all(
      `SELECT r.*, c.name AS category_name, c.slug AS category_slug, u.name AS requester_name,
              u.role AS requester_role, u.verified AS requester_verified, u.org_name AS requester_org
       FROM requests r
       LEFT JOIN categories c ON c.id = r.category_id
       JOIN users u ON u.id = r.requester_id
       WHERE r.status = 'open'`,
    );
    return {
      matches: requests
        .map((request) => ({ request, ...scoreMatch(listing, request) }))
        .filter((m) => m.score >= 25)
        .sort((a, b) => b.score - a.score)
        .slice(0, 5)
        .map(({ request, score, reasons }) => ({
          score,
          reasons,
          request: {
            id: request.id,
            title: request.title,
            description: request.description,
            urgency: request.urgency,
            district: request.district,
            city: request.city,
            categoryName: request.category_name,
            createdAt: request.created_at,
            requester: {
              id: request.requester_id,
              name: request.requester_name,
              role: request.requester_role,
              verified: !!request.requester_verified,
              orgName: request.requester_org,
            },
          },
        })),
    };
  });
}
