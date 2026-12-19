import { all, get } from '../db.js';

export function register(router) {
  router.get('/api/impact', () => {
    const totals = get(
      `SELECT
         COUNT(*) AS events,
         COALESCE(SUM(weight_kg), 0) AS kg,
         COALESCE(SUM(co2_kg), 0) AS co2,
         SUM(CASE WHEN kind = 'donation' THEN 1 ELSE 0 END) AS donations
       FROM impact_events`,
    );

    const byCategory = all(
      `SELECT COALESCE(c.name, 'Other') AS name, COUNT(*) AS count, ROUND(COALESCE(SUM(e.weight_kg), 0), 1) AS kg
       FROM impact_events e
       LEFT JOIN listings l ON l.id = e.listing_id
       LEFT JOIN categories c ON c.id = l.category_id
       GROUP BY c.name
       ORDER BY kg DESC
       LIMIT 6`,
    );

    const monthly = all(
      `SELECT strftime('%Y-%m', created_at) AS month, COUNT(*) AS count, ROUND(SUM(weight_kg), 1) AS kg
       FROM impact_events GROUP BY month ORDER BY month DESC LIMIT 6`,
    ).reverse();

    const recent = all(
      `SELECT e.kind, e.weight_kg, e.co2_kg, e.note, e.created_at, u.name AS user_name, l.city
       FROM impact_events e
       LEFT JOIN users u ON u.id = e.user_id
       LEFT JOIN listings l ON l.id = e.listing_id
       ORDER BY e.id DESC LIMIT 8`,
    );

    const counts = get(
      `SELECT
         (SELECT COUNT(*) FROM users) AS members,
         (SELECT COUNT(*) FROM listings WHERE status = 'active') AS activeListings,
         (SELECT COUNT(*) FROM requests WHERE status = 'open') AS openRequests,
         (SELECT COUNT(*) FROM users WHERE role IN ('organization', 'business')) AS orgs`,
    );

    return {
      totals: {
        itemsReused: totals.events,
        donations: totals.donations || 0,
        kgRecovered: Math.round(totals.kg),
        co2Avoided: Math.round(totals.co2),
      },
      counts: {
        members: counts.members,
        activeListings: counts.activeListings,
        openRequests: counts.openRequests,
        organizations: counts.orgs,
      },
      byCategory,
      monthly,
      recent: recent.map((r) => ({
        kind: r.kind,
        weightKg: r.weight_kg,
        co2Kg: r.co2_kg,
        note: r.note,
        createdAt: r.created_at,
        userName: r.user_name,
        city: r.city,
      })),
      assumptions:
        'Impact figures combine item-level estimates with completed reuse events. Weight is estimated from category averages unless measured; CO₂e uses published material factors. Estimates are labelled separately from verified measurements.',
    };
  });

  router.get('/api/impact/me', ({ user }) => {
    if (!user) return { error: 'auth' };
    const totals = get(
      `SELECT COUNT(*) AS events, COALESCE(SUM(weight_kg),0) AS kg, COALESCE(SUM(co2_kg),0) AS co2
       FROM impact_events WHERE user_id = ?`,
      user.id,
    );
    const events = all(
      `SELECT kind, weight_kg, co2_kg, note, created_at FROM impact_events
       WHERE user_id = ? ORDER BY id DESC LIMIT 20`,
      user.id,
    );
    return {
      totals: { itemsReused: totals.events, kgRecovered: Math.round(totals.kg), co2Avoided: Math.round(totals.co2) },
      events,
    };
  });
}
