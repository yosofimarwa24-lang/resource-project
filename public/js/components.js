import { icon, esc, art, avatarHtml, safeUrl, timeAgo, fmtNum } from './ui.js';
import { store } from './api.js';

export const TYPE_ICON = { donation: 'gift', exchange: 'swap', sale: 'tag', repair: 'wrench', recycle: 'recycle' };

export function typeBadge(type) {
  const labels = {
    donation: 'Free donation',
    exchange: 'Exchange',
    sale: 'For sale',
    repair: 'Repair or reuse',
    recycle: 'Recycling',
  };
  return `<span class="badge badge-${type}">${icon(TYPE_ICON[type] || 'tag')}${esc(labels[type] || type)}</span>`;
}

export function statusBadge(status) {
  const map = {
    active: ['', 'Active'],
    reserved: ['badge-sale', 'Reserved'],
    completed: ['badge-donation', 'Reused ✓'],
    removed: ['badge-urgent', 'Removed'],
    open: ['', 'Open'],
    fulfilled: ['badge-donation', 'Fulfilled'],
    closed: ['badge-outline', 'Closed'],
  };
  const [cls, label] = map[status] || ['', status];
  return `<span class="badge ${cls}">${esc(label)}</span>`;
}

export function roleLabel(role) {
  return { individual: 'Individual', business: 'Business', organization: 'Organization', admin: 'Admin' }[role] || role;
}

export function verifiedMark(verified) {
  return verified
    ? `<span class="badge badge-verified" title="Verified by RE:SOURCE">${icon('shield')}Verified</span>`
    : '';
}

export function ownerLine(owner) {
  const name = owner.orgName || owner.name;
  return `${avatarHtml(name)}<span class="res-owner"><b>${esc(name)}</b>${owner.verified ? ` ${icon('shield', 'v-dot')}` : ''}</span>`;
}

export function listingCard(l) {
  const img = safeUrl(l.imageUrl);
  const media = img
    ? `<img src="${esc(img)}" alt="${esc(l.title)}" loading="lazy" />`
    : art(l.category);

  let price;
  if (l.listingType === 'sale') price = `<span class="res-price">${fmtNum(l.price)} <small>AFN</small></span>`;
  else if (l.listingType === 'donation') price = `<span class="res-price free">Free</span>`;
  else if (l.listingType === 'exchange') price = `<span class="res-price">Exchange</span>`;
  else if (l.listingType === 'repair') price = `<span class="res-price">For repair</span>`;
  else price = `<span class="res-price">Recycle</span>`;

  const favOn = store.favorites.has(l.id);
  const ownerName = l.owner.orgName || l.owner.name;
  const statusChip = l.status !== 'active'
    ? `<span class="badge ${l.status === 'completed' ? 'badge-donation' : 'badge-urgent'}" style="position:absolute;top:12px;right:56px;z-index:2">${l.status === 'completed' ? 'Reused' : l.status === 'reserved' ? 'Reserved' : 'Removed'}</span>`
    : '';

  return `<article class="res-card" data-go="/listing/${l.id}" data-tilt="3" tabindex="0" role="link" aria-label="${esc(l.title)}">
    <div class="res-media">
      ${media}
      <div class="res-badges">${typeBadge(l.listingType)}</div>
      ${statusChip}
      <button class="res-fav ${favOn ? 'is-on' : ''}" data-fav="${l.id}" aria-label="${favOn ? 'Remove from saved items' : 'Save item'}" aria-pressed="${favOn}">${icon('heart')}</button>
      ${l.aiLabel ? `<span class="res-ai">${icon('sparkles')}AI assisted · ${Math.round((l.aiConfidence || 0) * 100)}%</span>` : ''}
    </div>
    <div class="res-body">
      <h3 class="res-title">${esc(l.title)}</h3>
      <p class="res-desc">${esc(l.description)}</p>
      <div class="res-foot">
        ${price}
        <span class="res-meta">${icon('pin')}${esc(l.district || l.city)}</span>
      </div>
      <div class="res-owner">
        ${avatarHtml(ownerName)}
        <span>${esc(ownerName)}${l.owner.verified ? ' · verified' : ''}</span>
        <span style="margin-left:auto">${timeAgo(l.createdAt)}</span>
      </div>
    </div>
  </article>`;
}

export function requestCard(r, { matched = false } = {}) {
  const name = r.requester.orgName || r.requester.name;
  const urgency = r.urgency === 'high'
    ? `<span class="badge badge-urgent">${icon('clock')}Urgent</span>`
    : r.urgency === 'low'
      ? `<span class="badge badge-outline">Low priority</span>`
      : `<span class="badge">Normal</span>`;
  return `<article class="req-card" data-reveal>
    <div class="req-top">
      <span class="tag">${esc(r.categoryName || 'Any category')}</span>
      ${urgency}
    </div>
    <h4>${esc(r.title)}</h4>
    <p>${esc(r.description)}</p>
    <div class="req-foot">
      <span class="res-owner">${avatarHtml(name)}<span><b>${esc(name)}</b>${r.requester.verified ? ' · verified' : ''}</span></span>
      <span class="res-meta">${icon('pin')}${esc(r.district || r.city || 'Herat')}</span>
    </div>
    ${matched ? '' : `<div style="display:flex;gap:8px;margin-top:2px">
      <button class="btn btn-soft btn-sm" data-offer-request="${r.id}" data-offer-title="${esc(r.title)}" data-offer-user="${r.requester.id}">${icon('gift')}I can help</button>
      <span class="tiny muted" style="align-self:center">${timeAgo(r.createdAt)}</span>
    </div>`}
  </article>`;
}

export function matchScoreRing(score, light = true) {
  return `<div class="score-ring ${light ? 'light' : ''}" style="--p:${score}" title="Match score ${score} out of 100"><b>${score}</b></div>`;
}

export function analysisBlock(analysis, { compact = false } = {}) {
  if (!analysis) return '';
  const confidence = Math.round((analysis.confidence || 0) * 100);
  const features = analysis.featuresSeen || {};
  const swatches = (features.dominantColors || [])
    .map((c) => `<span class="swatch" style="background:${esc(c)}" title="${esc(c)}"></span>`)
    .join('');
  const materials = (analysis.materials || []).map((m) => `<span class="tag">${esc(m)}</span>`).join('');
  const ideas = (analysis.reuseIdeas || [])
    .map((idea, i) => `<div class="idea" data-reveal style="--d:${i * 70}ms">
      <div class="idea-top">
        <div>
          <h4>${esc(idea.title)}</h4>
          <p>${esc(idea.desc)}</p>
        </div>
      </div>
      <div class="idea-meta">
        <span class="tag">${icon('chart')}${esc(idea.difficulty)}</span>
        <span class="tag">${icon('clock')}${esc(idea.time)}</span>
        ${(idea.tools || []).slice(0, 4).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}
      </div>
    </div>`).join('');

  const safety = (analysis.safety || []).length
    ? `<div class="safety" style="margin-top:16px">${icon('alert')}<div><strong style="display:block;margin-bottom:2px">Safety notes</strong><ul>${analysis.safety.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div></div>`
    : '';

  const est = analysis.estimate
    ? `<div class="est-grid" style="margin-top:18px">
        <div class="est"><div class="e-n">${esc(analysis.estimate.weightKg ?? analysis.weightKg ?? '—')}<small>kg</small></div><div class="e-l">Waste kept out of landfill</div></div>
        <div class="est"><div class="e-n">${esc(analysis.estimate.co2Kg ?? analysis.co2Kg ?? '—')}<small>kg CO₂e</small></div><div class="e-l">Emissions avoided</div></div>
        ${analysis.estimate.priceLow !== undefined ? `<div class="est"><div class="e-n">${fmtNum(analysis.estimate.priceLow)}–${fmtNum(analysis.estimate.priceHigh)}<small>AFN</small></div><div class="e-l">Local resale band</div></div>` : ''}
      </div>
      <p class="footnote">${esc(analysis.estimate.assumptions || 'Weight and CO₂e are estimates from typical item mass and published material factors — not a verified measurement.')}</p>`
    : '';

  const seen = (features.brightness !== null && features.brightness !== undefined) || swatches
    ? `<div class="feature-strip">
        ${swatches ? `<span class="small muted">Colours seen</span><div class="swatches">${swatches}</div>` : ''}
        ${typeof features.brightness === 'number' ? `<span class="fs-item">${icon('spark')}Brightness ${Math.round(features.brightness * 100)}%</span>` : ''}
        ${typeof features.edgeDensity === 'number' ? `<span class="fs-item">${icon('layers')}Texture ${Math.round(features.edgeDensity * 100)}%</span>` : ''}
      </div>`
    : '';

  return `<div class="panel" data-reveal>
    <div class="panel-head">
      <h3>${icon('sparkles')}AI analysis</h3>
      <span class="badge badge-outline">${esc(analysis.engine || 'Vision AI')}</span>
    </div>
    <div class="ai-banner">${icon('info')}<span>AI-generated recommendation — not a verified technical assessment. Review and correct anything that looks wrong.</span></div>
    <div class="ai-verdict">
      <span class="v-label">${esc(analysis.itemLabel)}</span>
      <span class="badge">${esc(analysis.categoryName || analysis.category || '')}</span>
      <span class="conf"><span class="conf-bar"><i style="width:${confidence}%"></i></span>${confidence}% confidence</span>
    </div>
    ${analysis.conditionHint ? `<p class="small muted" style="margin-bottom:10px">${esc(analysis.conditionHint)}</p>` : ''}
    ${materials ? `<div class="feature-chips">${materials}</div>` : ''}
    ${seen}
    ${analysis.nextAction ? `<div class="ai-banner" style="margin-top:18px;background:var(--paper);border-color:var(--line-2);color:var(--ink-2)">${icon(TYPE_ICON[analysis.nextAction.type] || 'checkCircle')}<span><strong>${esc(analysis.nextAction.label)}.</strong> ${esc(analysis.nextAction.detail)}</span></div>` : ''}
    ${ideas ? `<h4 class="h4" style="margin:20px 0 12px">Second-life ideas</h4><div class="idea-list">${ideas}</div>` : ''}
    ${safety}
    ${est}
    ${compact ? '' : ''}
  </div>`;
}
