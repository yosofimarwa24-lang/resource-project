import { api, store } from '../api.js';
import { icon, esc, fmtNum, fmtMonth, timeAgo, initMotion } from '../ui.js';

const KIND = {
  donation: ['Donation', 'gift'],
  exchange: ['Exchange', 'swap'],
  sale: ['Sale', 'tag'],
  reuse: ['Repair / reuse', 'wrench'],
  recycle: ['Recycling', 'recycle'],
};

export default async function impact(root, ctx) {
  root.innerHTML = `<section class="section"><div class="container"><div class="skeleton" style="height:360px"></div></div></section>`;
  let data;
  try { data = await api.get('/api/impact'); } catch (err) {
    root.innerHTML = `<section class="section"><div class="container"><div class="empty"><div class="e-ic">${icon('alert')}</div><h3>Could not load impact data</h3><p>${esc(err.message)}</p></div></div></section>`;
    return;
  }
  store.impact = data;
  const { totals, counts, byCategory, monthly, recent, assumptions } = data;

  const maxKg = Math.max(1, ...monthly.map((m) => m.kg));
  const maxCat = Math.max(1, ...byCategory.map((c) => c.kg));

  root.innerHTML = `
  <section class="page-head">
    <div class="container">
      <span class="eyebrow">Environmental Impact Tracker</span>
      <h1 class="h1">Proof that reuse adds up.</h1>
      <p>Every time an item changes hands instead of going to waste, the tracker records it. Here is what the Herat pilot has kept in use so far — with estimates clearly separated from verified measurements.</p>
    </div>
  </section>

  <section class="section section-warm">
    <div class="container">
      <div class="metric-grid">
        <div class="metric" data-reveal><div class="m-ic">${icon('recycle')}</div><div class="m-n"><span data-count="${totals.itemsReused}">0</span></div><div class="m-l">Items given a second life</div></div>
        <div class="metric" data-reveal style="--d:70ms"><div class="m-ic">${icon('gift')}</div><div class="m-n"><span data-count="${totals.donations}">0</span></div><div class="m-l">Free donations recorded</div></div>
        <div class="metric" data-reveal style="--d:140ms"><div class="m-ic">${icon('layers')}</div><div class="m-n"><span data-count="${totals.kgRecovered}">0</span><small>kg</small></div><div class="m-l">Estimated material recovered</div></div>
        <div class="metric" data-reveal style="--d:210ms"><div class="m-ic">${icon('leaf')}</div><div class="m-n"><span data-count="${totals.co2Avoided}">0</span><small>kg CO₂e</small></div><div class="m-l">Estimated emissions avoided</div></div>
      </div>

      <div class="feature-strip" style="margin-top:22px">
        <span class="fs-item">${icon('users')}${fmtNum(counts.members)} members</span>
        <span class="fs-item">${icon('tag')}${fmtNum(counts.activeListings)} active listings</span>
        <span class="fs-item">${icon('gift')}${fmtNum(counts.openRequests)} open requests</span>
        <span class="fs-item">${icon('building')}${fmtNum(counts.organizations)} businesses &amp; organizations</span>
        <span class="fs-item">${icon('globe')}Pilot: Herat, Afghanistan</span>
      </div>
    </div>
  </section>

  <section class="section section-white">
    <div class="container two-col" style="grid-template-columns:1fr 1fr">
      <div class="panel">
        <div class="panel-head"><h3>${icon('grid')}Material recovered by category</h3><span class="badge badge-outline">Estimated kg</span></div>
        ${byCategory.length ? `<div class="cat-bars">
          ${byCategory.map((c, i) => `<div class="cat-bar-row" data-reveal style="--d:${i * 50}ms">
            <span>${esc(c.name)}</span>
            <div class="cat-bar-track"><i style="width:${Math.max(4, Math.round((c.kg / maxCat) * 100))}%"></i></div>
            <b>${fmtNum(c.kg)} kg</b>
          </div>`).join('')}
        </div>` : `<p class="muted">No completed reuse events yet.</p>`}
        <p class="footnote">Based on the weight recorded when each listing was marked as reused.</p>
      </div>

      <div class="panel">
        <div class="panel-head"><h3>${icon('chart')}Recovery by month</h3><span class="badge badge-outline">Last ${monthly.length} month${monthly.length === 1 ? '' : 's'}</span></div>
        ${monthly.length ? `<div class="bars light-bars" style="height:210px">
          ${monthly.map((m) => `<div class="bar-col">
            <div class="bar" style="height:${Math.max(6, Math.round((m.kg / maxKg) * 100))}%"><span>${fmtNum(m.kg)} kg</span></div>
            <span class="bar-lbl">${esc(fmtMonth(m.month))}</span>
          </div>`).join('')}
        </div>` : `<p class="muted">No activity yet.</p>`}
        <div class="legend-note" style="color:var(--muted)"><i></i>Completed reuse events per month · weight in kg</div>
      </div>
    </div>
  </section>

  <section class="section section-warm">
    <div class="container two-col">
      <div class="panel">
        <div class="panel-head"><h3>${icon('clock')}Recent reuse activity</h3><span class="badge badge-verified">${icon('checkCircle')}Recorded</span></div>
        ${recent.length ? `<div class="feed">
          ${recent.map((r) => {
            const [label, ic] = KIND[r.kind] || ['Reuse', 'recycle'];
            return `<div class="feed-item">
              <div class="f-ic">${icon(ic)}</div>
              <div class="f-body">
                <div class="f-title">${esc(r.note || label)}</div>
                <div class="f-meta">${esc(label)} · ${r.userName ? esc(r.userName) + ' · ' : ''}${esc(r.city || 'Herat')} · ${timeAgo(r.createdAt)}</div>
              </div>
              <div class="f-kg">${fmtNum(r.weightKg)} kg</div>
            </div>`;
          }).join('')}
        </div>` : `<p class="muted">Nothing recorded yet.</p>`}
      </div>

      <div>
        <div class="panel">
          <div class="panel-head"><h3>${icon('shield')}How we calculate this</h3></div>
          <div class="ai-banner">${icon('info')}<span>${esc(assumptions)}</span></div>
          <ul class="check-list">
            <li>${icon('check')}<span><strong>Weight:</strong> taken from the AI category estimate when an item is scanned, otherwise from the median weight of its category.</span></li>
            <li>${icon('check')}<span><strong>CO₂e avoided:</strong> estimated weight multiplied by a published material factor for that category (for example 2.4 kg CO₂e per kg of woodwork, 15.2 for textiles).</span></li>
            <li>${icon('check')}<span><strong>Verified vs estimated:</strong> figures derived from typical values are labelled as estimates. Verified measurements can be attached to a reuse event when available.</span></li>
            <li>${icon('check')}<span><strong>Counted once:</strong> an event is recorded only when a listing is marked as reused by its owner or a moderator.</span></li>
          </ul>
        </div>
        <div class="panel" style="background:var(--forest-900);color:#eaf6ef;border-color:var(--forest-800)">
          <h3 class="h3" style="color:#fff">Add your own impact</h3>
          <p style="color:#b8d3c6;font-size:14.5px;margin:10px 0 20px;line-height:1.65">Every item you donate, repair, exchange, sell or recycle adds to these numbers — and shows up in your personal impact report.</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap">
            <a class="btn btn-primary" href="#/scan">${icon('sparkles')}Scan an item</a>
            <a class="btn btn-ghost" href="#/dashboard/impact">${icon('chart')}My impact</a>
          </div>
        </div>
      </div>
    </div>
  </section>`;

  initMotion(root);
}
