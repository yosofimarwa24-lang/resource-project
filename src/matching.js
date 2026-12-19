/** Scores how well an open request fits an available listing (0-100). */
export function scoreMatch(listing, request) {
  let score = 0;
  const reasons = [];

  if (listing.category_id && request.category_id && listing.category_id === request.category_id) {
    score += 42;
    reasons.push('Same category');
  } else if (listing.category_id && request.category_id) {
    score += 10;
    reasons.push('Related category');
  }

  const cityA = (listing.city || '').toLowerCase();
  const cityB = (request.city || '').toLowerCase();
  if (cityA && cityA === cityB) {
    score += 12;
    reasons.push('Same city');
  }
  const districtA = (listing.district || '').toLowerCase();
  const districtB = (request.district || '').toLowerCase();
  if (districtA && districtA === districtB) {
    score += 16;
    reasons.push('Same district');
  }

  if (request.urgency === 'high') {
    score += 10;
    reasons.push('Urgent need');
  } else if (request.urgency === 'normal') {
    score += 4;
  }

  if (listing.listing_type === 'donation') {
    score += 8;
    reasons.push('Free to collect');
  } else if (listing.listing_type === 'exchange') {
    score += 4;
    reasons.push('Open to exchange');
  }

  if (listing.condition === 'new' || listing.condition === 'good') {
    score += 6;
    reasons.push('Good condition');
  } else if (listing.condition === 'poor') {
    score -= 8;
  }

  const ageDays = (Date.now() - new Date(`${listing.created_at}Z`).getTime()) / 86400000;
  if (ageDays < 7) {
    score += 5;
    reasons.push('Newly listed');
  }

  return { score: Math.max(0, Math.min(100, Math.round(score))), reasons };
}
