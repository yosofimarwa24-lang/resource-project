import { api, store } from '../api.js';
import { icon, esc, debounce, skeletonCards, emptyState, bindTilt, initMotion, DISTRICTS } from '../ui.js';
import { listingCard } from '../components.js';

const TYPES = [
  ['all', 'All resources', 'grid'],
  ['donation', 'Free donation', 'gift'],
  ['exchange', 'Exchange', 'swap'],
  ['sale', 'For sale', 'tag'],
  ['repair', 'Repair or reuse', 'wrench'],
  ['recycle', 'Recycling', 'recycle'],
];

export default async function discover(root, ctx) {
  const q = ctx.query;
  const state = {
    q: q.get('q') || '',
    type: q.get('type') || 'all',
    category: q.get('category') || 'all',
    district: q.get('district') || 'all',
    condition: q.get('condition') || 'all',
    sort: q.get('sort') || 'recent',
    offset: 0,
    limit: 12,
    total: 0,
    loading: false,
    requestId: 0,
  };

  const cats = store.categories;
  const catOptions = cats.map((c) => `<option value="${esc(c.slug)}" ${c.slug === state.category ? 'selected' : ''}>${esc(c.name)}</option>`).join('');

  root.innerHTML = `
  <section class="page-head" style="padding-bottom:44px">
    <div class="container">
      <span class="eyebrow">Resource marketplace</span>
      <h1 class="h1">Discover resources</h1>
      <p>Surplus materials, working equipment and everyday items offered by people, workshops and organizations across Herat. Free donations, exchanges, sales, repair projects and recycling streams.</p>
    </div>
  </section>

  <div class="toolbar">
    <div class="container">
      <div class="toolbar-row">
        <div class="search-box">
          ${icon('search')}
          <input id="searchInput" type="search" placeholder="Search tables, fabric, laptops, solar panels…" value="${esc(state.q)}" aria-label="Search resources" />
        </div>
        <select id="sortSelect" aria-label="Sort results">
          <option value="recent" ${state.sort === 'recent' ? 'selected' : ''}>Newest first</option>
          <option value="popular" ${state.sort === 'popular' ? 'selected' : ''}>Most viewed</option>
          <option value="price_low" ${state.sort === 'price_low' ? 'selected' : ''}>Price: low to high</option>
          <option value="price_high" ${state.sort === 'price_high' ? 'selected' : ''}>Price: high to low</option>
        </select>
      </div>
      <div class="toolbar-row">
        <div class="chip-row scroll" id="typeChips">
          ${TYPES.map(([value, label, ic]) => `<button class="chip ${state.type === value ? 'is-active' : ''}" data-type="${value}">${icon(ic)}${label}</button>`).join('')}
        </div>
      </div>
      <div class="toolbar-row">
        <select id="catSelect" aria-label="Filter by category">
          <option value="all">All categories</option>${catOptions}
        </select>
        <select id="districtSelect" aria-label="Filter by district">
          <option value="all">All districts</option>
          ${DISTRICTS.map((d) => `<option value="${esc(d)}" ${d === state.district ? 'selected' : ''}>${esc(d)}</option>`).join('')}
        </select>
        <select id="condSelect" aria-label="Filter by condition">
          <option value="all">Any condition</option>
          <option value="new" ${state.condition === 'new' ? 'selected' : ''}>Like new</option>
          <option value="good" ${state.condition === 'good' ? 'selected' : ''}>Good</option>
          <option value="fair" ${state.condition === 'fair' ? 'selected' : ''}>Fair</option>
          <option value="poor" ${state.condition === 'poor' ? 'selected' : ''}>Needs repair</option>
        </select>
        <button class="btn btn-outline btn-sm" id="clearBtn" style="height:46px">${icon('refresh')}Reset</button>
      </div>
    </div>
  </div>

  <section class="section" style="padding-top:32px">
    <div class="container">
      <div class="results-bar">
        <div id="resultCount" class="muted small">Loading resources…</div>
        <span class="badge badge-outline">${icon('shield')}Moderated listings</span>
      </div>
      <div id="results">${skeletonCards(6)}</div>
      <div class="load-more" id="loadMore"></div>
    </div>
  </section>`;

  const resultsEl = root.querySelector('#results');
  const countEl = root.querySelector('#resultCount');
  const moreEl = root.querySelector('#loadMore');
  const searchInput = root.querySelector('#searchInput');
  const districtSelect = root.querySelector('#districtSelect');

  function syncUrl() {
    ctx.setQuery({
      q: state.q, type: state.type, category: state.category,
      district: state.district, condition: state.condition, sort: state.sort,
    });
  }

  function params(offset) {
    const p = new URLSearchParams();
    p.set('limit', state.limit);
    p.set('offset', offset);
    p.set('sort', state.sort);
    if (state.q.trim()) p.set('q', state.q.trim());
    if (state.type !== 'all') p.set('type', state.type);
    if (state.category !== 'all') p.set('category', state.category);
    if (state.district !== 'all') p.set('district', state.district);
    if (state.condition !== 'all') p.set('condition', state.condition);
    return p.toString();
  }

  async function load(reset = true) {
    const id = ++state.requestId;
    if (reset) {
      state.offset = 0;
      resultsEl.innerHTML = skeletonCards(6);
      moreEl.innerHTML = '';
    }
    state.loading = true;
    try {
      const res = await api.get(`/api/listings?${params(state.offset)}`);
      if (id !== state.requestId) return;
      state.total = res.total;
      if (reset) {
        resultsEl.innerHTML = res.items.length
          ? `<div class="res-grid">${res.items.map((l) => listingCard(l)).join('')}</div>`
          : emptyState({
              title: 'No resources match those filters yet',
              text: 'Try a different category or district — or be the first to list something like this.',
              action: `<a class="btn btn-primary" href="#/scan">${icon('sparkles')}Scan an item</a>`,
            });
      } else {
        resultsEl.querySelector('.res-grid').insertAdjacentHTML('beforeend', res.items.map((l) => listingCard(l)).join(''));
      }
      state.offset += res.items.length;
      countEl.innerHTML = `<strong>${state.total}</strong> resource${state.total === 1 ? '' : 's'} found${state.q ? ` for “${esc(state.q)}”` : ''}`;
      moreEl.innerHTML = state.offset < state.total
        ? `<button class="btn btn-outline" id="moreBtn">Show more (${state.total - state.offset} left)</button>`
        : '';
      const moreBtn = moreEl.querySelector('#moreBtn');
      if (moreBtn) moreBtn.addEventListener('click', () => load(false));
      bindTilt(resultsEl);
      initMotion(resultsEl);
    } catch (err) {
      if (id !== state.requestId) return;
      resultsEl.innerHTML = emptyState({ iconName: 'alert', title: 'Could not load resources', text: err.message });
    } finally {
      state.loading = false;
    }
  }

  const debouncedSearch = debounce(() => { state.q = searchInput.value; syncUrl(); load(true); }, 320);

  root.querySelector('#typeChips').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-type]');
    if (!chip) return;
    state.type = chip.dataset.type;
    root.querySelectorAll('#typeChips .chip').forEach((c) => c.classList.toggle('is-active', c === chip));
    syncUrl();
    load(true);
  });
  searchInput.addEventListener('input', debouncedSearch);
  root.querySelector('#sortSelect').addEventListener('change', (e) => { state.sort = e.target.value; syncUrl(); load(true); });
  root.querySelector('#catSelect').addEventListener('change', (e) => { state.category = e.target.value; syncUrl(); load(true); });
  districtSelect.addEventListener('change', (e) => { state.district = e.target.value || 'all'; syncUrl(); load(true); });
  root.querySelector('#condSelect').addEventListener('change', (e) => { state.condition = e.target.value; syncUrl(); load(true); });
  root.querySelector('#clearBtn').addEventListener('click', () => {
    Object.assign(state, { q: '', type: 'all', category: 'all', district: 'all', condition: 'all', sort: 'recent' });
    searchInput.value = '';
    root.querySelector('#sortSelect').value = 'recent';
    root.querySelector('#catSelect').value = 'all';
    districtSelect.value = 'all';
    root.querySelector('#condSelect').value = 'all';
    root.querySelectorAll('#typeChips .chip').forEach((c) => c.classList.toggle('is-active', c.dataset.type === 'all'));
    syncUrl();
    load(true);
  });

  await load(true);
}
