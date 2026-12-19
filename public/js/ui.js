/* ==========================================================================
   Shared UI helpers: icons, generated artwork, toasts, modals, motion
   ========================================================================== */

const ICONS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  sparkles: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  spark: '<path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>',
  leaf: '<path d="M5 19c0-8 5-13 14-14 0 9-5 14-14 14z"/><path d="M5 19c2-5 5-8 10-10"/>',
  arrow: '<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>',
  arrowLeft: '<path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/>',
  upload: '<path d="M12 16V4"/><path d="M7 9l5-5 5 5"/><path d="M4 20h16"/>',
  camera: '<path d="M4 8h3l1.5-2h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.2"/>',
  heart: '<path d="M12 20s-7-4.3-7-9.3A4 4 0 0112 8a4 4 0 017 2.7C19 15.7 12 20 12 20z"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>',
  pin: '<path d="M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  check: '<path d="M5 12.5l4.2 4.2L19 6.5"/>',
  shield: '<path d="M12 3l7 3v6c0 5-3.5 8-7 9-3.5-1-7-4-7-9V6z"/><path d="M9 12l2 2 4-4"/>',
  recycle: '<path d="M4 12a8 8 0 0114-5.3"/><path d="M18 3v4h-4"/><path d="M20 12a8 8 0 01-14 5.3"/><path d="M6 21v-4h4"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.6 2.6-2-2z"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v8h14v-8"/><path d="M12 8v12"/><path d="M12 8c-2-4-6-4-6-1.5S9 8 12 8zM12 8c2-4 6-4 6-1.5S15 8 12 8z"/>',
  swap: '<path d="M4 8h14l-3-3"/><path d="M20 16H6l3 3"/>',
  tag: '<path d="M3 12l9-9h8v8l-9 9z"/><circle cx="16" cy="8" r="1.4"/>',
  book: '<path d="M4 5h6.5v15H4z"/><path d="M13.5 5H20v15h-6.5z"/>',
  grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><path d="M16 5.2a3.2 3.2 0 010 5.8"/><path d="M21 20c0-2.8-1.8-4.8-4.5-5.3"/>',
  chart: '<path d="M5 20v-7"/><path d="M12 20V6"/><path d="M19 20v-11"/>',
  settings: '<path d="M4 6h10M18 6h2"/><circle cx="16" cy="6" r="2"/><path d="M4 12h2M10 12h10"/><circle cx="8" cy="12" r="2"/><path d="M4 18h10M18 18h2"/><circle cx="16" cy="18" r="2"/>',
  logout: '<path d="M10 4H5v16h5"/><path d="M15 8l4 4-4 4"/><path d="M19 12H9"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  trash: '<path d="M4 7h16"/><path d="M9 7V4h6v3"/><path d="M6 7l1 13h10l1-13"/>',
  eye: '<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>',
  send: '<path d="M21 3L10 14"/><path d="M21 3l-7 18-4-7-7-4z"/>',
  alert: '<path d="M12 4l9.5 16h-19z"/><path d="M12 10v4"/><path d="M12 17.2v.3"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18"/>',
  box: '<path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9"/>',
  building: '<path d="M4 21V5l8-2v18"/><path d="M12 8h8v13"/><path d="M7 8h2M7 12h2M7 16h2M15 12h2M15 16h2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M4 17l5-5 4 4 3-3 4 4"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.9L12 16.9l-5.3 2.8 1.1-5.9L3.5 9.7l5.9-.8z"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>',
  external: '<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v5H5V6h5"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.6 2.6L16 9.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><path d="M12 7.5v.3"/>',
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
  inbox: '<path d="M4 5h16v14H4z"/><path d="M4 13h5l1.5 3h3L15 13h5"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M4 7l8 6 8-6"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/>',
  lock: '<rect x="5" y="10" width="14" height="10" rx="2.5"/><path d="M8 10V7a4 4 0 018 0v3"/>',
  layers: '<path d="M12 3l9 5-9 5-9-5z"/><path d="M3 12l9 5 9-5"/><path d="M3 16l9 5 9-5"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5h6v2"/><path d="M3 13h18"/>',
  refresh: '<path d="M20 11a8 8 0 10-2.3 6"/><path d="M20 5v6h-6"/>',
  lightbulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 00-3.5 10.9c.7.6 1 1.3 1 2.1h5c0-.8.3-1.5 1-2.1A6 6 0 0012 3z"/>',
  utensils: '<path d="M6 3v8a2 2 0 004 0V3M8 11v10"/><path d="M16 3c-1.5 1.5-2 4-2 6s.5 2 2 2v10"/>',

  // Category glyphs
  c_furniture: '<path d="M7 11V5a2 2 0 012-2h6a2 2 0 012 2v6"/><path d="M5 11h14v5H5z"/><path d="M7 16v4M17 16v4"/>',
  c_textiles: '<path d="M8 4l4 2 4-2 4 3-2.5 3.5L16 9v11H8V9l-1.5 1.5L4 7z"/>',
  c_electronics: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  c_appliances: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><circle cx="12" cy="14" r="4"/><path d="M8 7h.01M11 7h.01"/>',
  c_kitchenware: '<path d="M5 10h14v5a5 5 0 01-5 5h-4a5 5 0 01-5-5z"/><path d="M3 12h2M19 12h2"/><path d="M9 6c0-1 1-1 1-2M14 6c0-1 1-1 1-2"/>',
  c_glass: '<path d="M7 8h10v11a2 2 0 01-2 2H9a2 2 0 01-2-2z"/><path d="M6 8h12"/><path d="M9 4h6v4H9z"/>',
  c_paper: '<path d="M4 5h6.5v15H4z"/><path d="M13.5 5H20v15h-6.5z"/>',
  c_metal: '<path d="M14.7 6.3a4 4 0 00-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 005.4-5.4l-2.6 2.6-2-2z"/>',
  c_bicycle: '<circle cx="6" cy="16" r="3.2"/><circle cx="18" cy="16" r="3.2"/><path d="M6 16l4-8h5l3 8M10 8l-1-3H6M15 8l-2 8H6"/>',
  c_toy: '<path d="M12 3l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L4.8 8.3l5-.7z"/>',
  c_shoe: '<path d="M5 8h14l1 12H4z"/><path d="M9 8V6a3 3 0 016 0v2"/>',
  c_brick: '<rect x="3" y="6" width="18" height="5" rx="1"/><rect x="3" y="13" width="18" height="5" rx="1"/><path d="M9 6v5M15 13v5"/>',
  c_box: '<path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9"/>',
  c_leaf: '<path d="M5 19c0-8 5-13 14-14 0 9-5 14-14 14z"/><path d="M5 19c2-5 5-8 10-10"/>',
  c_other: '<path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>',
};

export function icon(name, cls = '') {
  const inner = ICONS[name] || ICONS.spark;
  return `<svg class="${cls}" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}

export const ART = {
  furniture: { grad: 'linear-gradient(135deg, #cf9558 0%, #8b5527 55%, #5b3315 100%)', glyph: 'c_furniture' },
  textiles: { grad: 'linear-gradient(135deg, #d27f92 0%, #9a455c 55%, #5e2438 100%)', glyph: 'c_textiles' },
  electronics: { grad: 'linear-gradient(135deg, #6c8fd6 0%, #3c56a0 55%, #1e2b62 100%)', glyph: 'c_electronics' },
  appliances: { grad: 'linear-gradient(135deg, #8aa3ac 0%, #4d6872 55%, #263a42 100%)', glyph: 'c_appliances' },
  kitchenware: { grad: 'linear-gradient(135deg, #4bb3a4 0%, #24786d 55%, #0f403b 100%)', glyph: 'c_kitchenware' },
  'glass-ceramics': { grad: 'linear-gradient(135deg, #7fbcd9 0%, #3f7a9c 55%, #1c3f57 100%)', glyph: 'c_glass' },
  'books-paper': { grad: 'linear-gradient(135deg, #d6b169 0%, #96743a 55%, #59421c 100%)', glyph: 'c_paper' },
  metal: { grad: 'linear-gradient(135deg, #9aa5ad 0%, #5b666e 55%, #2c353b 100%)', glyph: 'c_metal' },
  bicycles: { grad: 'linear-gradient(135deg, #5cb47b 0%, #2a7a4c 55%, #11402a 100%)', glyph: 'c_bicycle' },
  toys: { grad: 'linear-gradient(135deg, #e58f6f 0%, #b3563a 55%, #6b2e1e 100%)', glyph: 'c_toy' },
  'shoes-bags': { grad: 'linear-gradient(135deg, #b08a66 0%, #74543a 55%, #402c1e 100%)', glyph: 'c_shoe' },
  construction: { grad: 'linear-gradient(135deg, #b5ab97 0%, #7a705e 55%, #463f33 100%)', glyph: 'c_brick' },
  packaging: { grad: 'linear-gradient(135deg, #d4b47e 0%, #97794a 55%, #594524 100%)', glyph: 'c_box' },
  garden: { grad: 'linear-gradient(135deg, #4cb27a 0%, #22734b 55%, #0f3a27 100%)', glyph: 'c_leaf' },
  other: { grad: 'linear-gradient(135deg, #8fa898 0%, #55705f 55%, #2c4035 100%)', glyph: 'c_other' },
};

export function art(category, { label = '', small = false } = {}) {
  const a = ART[category] || ART.other;
  return `<div class="art ${small ? 'art-sm' : ''}" style="--grad:${a.grad}" aria-hidden="true">
    <span class="art-lines"></span>${label ? `<span class="art-label">${esc(label)}</span>` : ''}${icon(a.glyph)}
  </div>`;
}

export function esc(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

/** Safe for href/src attributes: only same-origin paths, http(s) and inline images. */
export function safeUrl(url) {
  const value = String(url || '');
  if (/^\/(uploads|api|js|css|fonts)\//.test(value)) return value;
  if (/^https?:\/\//i.test(value)) return value;
  if (/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(value)) return value;
  return '';
}

const AVATAR_COLORS = ['#0f9d63', '#2a7ab8', '#9a5fc4', '#c9722d', '#b8446a', '#3f8f8a', '#7a6a2f', '#4d5fb8'];
export function avatarHtml(name, cls = '') {
  const n = String(name || '?').trim();
  const initials = n.split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() || '').join('') || '?';
  let hash = 0;
  for (let i = 0; i < n.length; i++) hash = (hash * 31 + n.charCodeAt(i)) >>> 0;
  const color = AVATAR_COLORS[hash % AVATAR_COLORS.length];
  return `<span class="avatar ${cls}" style="background:${color}" aria-hidden="true">${esc(initials)}</span>`;
}

export function fmtNum(n) {
  return Number(n || 0).toLocaleString('en-US');
}

export function money(n) {
  return `${fmtNum(n)} AFN`;
}

export function parseDate(sqlDate) {
  if (!sqlDate) return new Date();
  if (sqlDate instanceof Date) return sqlDate;
  const s = String(sqlDate);
  return new Date(s.includes('T') ? s : `${s.replace(' ', 'T')}Z`);
}

export function timeAgo(sqlDate) {
  const d = parseDate(sqlDate);
  const diff = Math.max(0, Date.now() - d.getTime());
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs > 1 ? 's' : ''} ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days} day${days > 1 ? 's' : ''} ago`;
  const months = Math.floor(days / 30);
  return `${months} month${months > 1 ? 's' : ''} ago`;
}

export const DISTRICTS = [
  'District 1', 'District 2', 'District 3', 'District 4', 'District 5',
  'District 6', 'District 7', 'District 8', 'District 9', 'District 10',
  'Injil', 'Guzara', 'Zindajan', 'Kohsan', 'Karukh', 'Pashtun Zarghun', 'Adraskan', 'Shindand', 'Ghoryan',
];

export function districtOptions(selected = '') {
  return `<option value="">Choose a district</option>` +
    DISTRICTS.map((d) => `<option value="${esc(d)}" ${d === selected ? 'selected' : ''}>${esc(d)}</option>`).join('');
}

export function fmtMonth(ym) {
  const [y, m] = String(ym || '').split('-').map(Number);
  if (!y || !m) return String(ym || '');
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' });
}

export function dateLabel(sqlDate) {
  return parseDate(sqlDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function debounce(fn, ms = 280) {
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

/* ---------- Toasts ---------- */
export function toast(message, type = 'ok') {
  const root = document.getElementById('toasts');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast ${type === 'error' ? 'error' : ''}`;
  el.innerHTML = `${icon(type === 'error' ? 'alert' : 'checkCircle')}<span>${esc(message)}</span>`;
  root.appendChild(el);
  setTimeout(() => {
    el.classList.add('out');
    setTimeout(() => el.remove(), 320);
  }, type === 'error' ? 5200 : 3600);
}

/* ---------- Modal ---------- */
let activeModal = null;
export function closeModal() {
  if (!activeModal) return;
  activeModal.backdrop.remove();
  document.removeEventListener('keydown', activeModal.onKey);
  document.body.style.overflow = '';
  activeModal = null;
}

export function openModal({ title, sub = '', body = '', mount, wide = false }) {
  closeModal();
  const backdrop = document.createElement('div');
  backdrop.className = 'modal-backdrop';
  backdrop.innerHTML = `<div class="modal" role="dialog" aria-modal="true" style="${wide ? 'width:min(100%,720px)' : ''}">
    <button class="modal-close" aria-label="Close">${icon('x')}</button>
    <h3>${esc(title)}</h3>
    ${sub ? `<p class="modal-sub">${esc(sub)}</p>` : ''}
    <div class="modal-body">${body}</div>
  </div>`;
  document.body.appendChild(backdrop);
  document.body.style.overflow = 'hidden';
  const onKey = (e) => { if (e.key === 'Escape') closeModal(); };
  document.addEventListener('keydown', onKey);
  activeModal = { backdrop, onKey };
  backdrop.addEventListener('mousedown', (e) => { if (e.target === backdrop) closeModal(); });
  backdrop.querySelector('.modal-close').addEventListener('click', closeModal);
  if (mount) mount(backdrop.querySelector('.modal-body'), closeModal);
  const first = backdrop.querySelector('input, textarea, select');
  if (first) setTimeout(() => first.focus(), 60);
  return closeModal;
}

export function confirmDialog({ title, message, confirmLabel = 'Confirm', danger = false }) {
  return new Promise((resolve) => {
    let answered = false;
    openModal({
      title,
      body: `<p class="muted" style="font-size:14.5px;line-height:1.6;margin-bottom:22px">${esc(message)}</p>
        <div style="display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap">
          <button class="btn btn-outline" data-act="cancel">Cancel</button>
          <button class="btn ${danger ? 'btn-danger' : 'btn-dark'}" data-act="ok">${esc(confirmLabel)}</button>
        </div>`,
      mount(el, close) {
        el.querySelector('[data-act="cancel"]').addEventListener('click', () => { answered = true; close(); resolve(false); });
        el.querySelector('[data-act="ok"]').addEventListener('click', () => { answered = true; close(); resolve(true); });
      },
    });
    const obs = new MutationObserver(() => {
      if (!document.querySelector('.modal-backdrop') && !answered) { answered = true; obs.disconnect(); resolve(false); }
    });
    obs.observe(document.body, { childList: true });
  });
}

/* ---------- Motion ---------- */
let observer;

export function initMotion(root = document) {
  const items = root.querySelectorAll('[data-reveal]:not(.in)');
  if (!('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('in'));
  } else {
    if (!observer) {
      observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('in');
            observer.unobserve(entry.target);
          }
        }
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    }
    items.forEach((el) => observer.observe(el));
  }

  root.querySelectorAll('[data-count]:not([data-counted])').forEach((el) => {
    el.dataset.counted = '1';
    const target = Number(el.dataset.count || 0);
    const suffix = el.dataset.suffix || '';
    const run = () => {
      const start = performance.now();
      const dur = 1500;
      const tick = (now) => {
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = fmtNum(Math.round(target * eased)) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) { run(); io.disconnect(); }
      }, { threshold: 0.4 });
      io.observe(el);
    } else run();
  });
}

export function bindTilt(root = document) {
  root.querySelectorAll('[data-tilt]:not([data-tilt-bound])').forEach((el) => {
    el.dataset.tiltBound = '1';
    const max = Number(el.dataset.tilt) || 6;
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      el.style.transform = `perspective(900px) rotateY(${x * max}deg) rotateX(${-y * max}deg) translateY(-3px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
}

export function bindParallax(root = document) {
  root.querySelectorAll('[data-parallax]:not([data-parallax-bound])').forEach((stage) => {
    stage.dataset.parallaxBound = '1';
    const inner = stage.querySelector('.stage-inner') || stage;
    const onMove = (e) => {
      const r = stage.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      inner.style.setProperty('--rx', x.toFixed(3));
      inner.style.setProperty('--ry', y.toFixed(3));
    };
    stage.addEventListener('pointermove', onMove);
    stage.addEventListener('pointerleave', () => {
      inner.style.setProperty('--rx', 0);
      inner.style.setProperty('--ry', 0);
    });
  });
}

export function skeletonCards(n = 6) {
  return `<div class="res-grid">${Array.from({ length: n }, () => '<div class="skeleton"></div>').join('')}</div>`;
}

export function emptyState({ iconName = 'search', title, text, action = '' }) {
  return `<div class="empty">
    <div class="e-ic">${icon(iconName)}</div>
    <h3>${esc(title)}</h3>
    <p>${esc(text)}</p>
    ${action}
  </div>`;
}
