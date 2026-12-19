import { all, get } from './db.js';
import { HttpError } from './http.js';

export const LISTING_TYPES = {
  donation: { label: 'Free donation', verb: 'donated', impactKind: 'donation' },
  exchange: { label: 'Exchange', verb: 'exchanged', impactKind: 'exchange' },
  sale: { label: 'For sale', verb: 'sold', impactKind: 'sale' },
  repair: { label: 'Repair or reuse', verb: 'repaired', impactKind: 'reuse' },
  recycle: { label: 'Recycling', verb: 'recycled', impactKind: 'recycle' },
};

export const CONDITIONS = {
  new: 'Like new',
  good: 'Good',
  fair: 'Fair',
  poor: 'Needs repair',
};

export const LISTING_SELECT = `
  SELECT l.*,
         c.name AS category_name, c.slug AS category_slug, c.icon AS category_icon,
         u.name AS owner_name, u.role AS owner_role, u.verified AS owner_verified,
         u.org_name AS owner_org, u.district AS owner_district,
         (SELECT COUNT(*) FROM favorites f WHERE f.listing_id = l.id) AS favorite_count
  FROM listings l
  LEFT JOIN categories c ON c.id = l.category_id
  JOIN users u ON u.id = l.owner_id
`;

export function shapeListing(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    description: row.description || '',
    categoryId: row.category_id,
    category: row.category_slug,
    categoryName: row.category_name || 'Other',
    condition: row.condition,
    conditionLabel: CONDITIONS[row.condition] || row.condition,
    listingType: row.listing_type,
    listingTypeLabel: LISTING_TYPES[row.listing_type]?.label || row.listing_type,
    price: row.price,
    city: row.city,
    district: row.district,
    imageUrl: row.image_url,
    status: row.status,
    views: row.views,
    favoriteCount: row.favorite_count ?? 0,
    aiLabel: row.ai_label,
    aiConfidence: row.ai_confidence,
    aiSummary: row.ai_summary,
    createdAt: row.created_at,
    owner: {
      id: row.owner_id,
      name: row.owner_name,
      role: row.owner_role,
      verified: !!row.owner_verified,
      orgName: row.owner_org,
      district: row.owner_district,
    },
  };
}

export function getListing(id) {
  const row = get(`${LISTING_SELECT} WHERE l.id = ?`, id);
  if (!row) throw new HttpError(404, 'That listing could not be found.');
  return shapeListing(row);
}

export function categoryId(slug) {
  if (!slug) return null;
  const row = get('SELECT id FROM categories WHERE slug = ?', slug);
  return row ? row.id : null;
}

export function categoryNameFor(slug) {
  const row = get('SELECT id, name FROM categories WHERE slug = ?', slug || '');
  return row || null;
}

export function listCategories() {
  return all('SELECT id, slug, name, icon, blurb FROM categories ORDER BY id');
}
