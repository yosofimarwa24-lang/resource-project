import { bootStore, refreshMe, store, api, isLoggedIn } from './api.js';
import { icon, esc, avatarHtml, toast, initMotion, bindTilt, bindParallax, closeModal } from './ui.js';

import home from './views/home.js';
import discover from './views/discover.js';
import listing from './views/listing.js';
import scan from './views/scan.js';
import secondLife from './views/secondlife.js';
import community from './views/community.js';
import impact from './views/impact.js';
import { how, about, contact } from './views/pages.js';
import { login, register } from './views/auth.js';
import dashboard from './views/dashboard.js';
import admin from './views/admin.js';

const ROUTES = [
  { path: '/', view: home, dark: true, nav: 'home' },
  { path: '/discover', view: discover, dark: true, nav: 'discover' },
  { path: '/listing/:id', view: listing, dark: false, nav: 'discover' },
  { path: '/scan', view: scan, dark: true, nav: 'scan' },
  { path: '/second-life', view: secondLife, dark: true, nav: 'scan' },
  { path: '/community', view: community, dark: true, nav: 'community' },
  { path: '/impact', view: impact, dark: true, nav: 'impact' },
  { path: '/how', view: how, dark: true, nav: 'how' },
  { path: '/about', view: about, dark: true, nav: '' },
  { path: '/contact', view: contact, dark: true, nav: '' },
  { path: '/login', view: login, dark: false, nav: '' },
  { path: '/register', view: register, dark: false, nav: '' },
  { path: '/dashboard', view: dashboard, dark: false, nav: '' },
  { path: '/dashboard/:tab', view: dashboard, dark: false, nav: '' },
  { path: '/admin', view: admin, dark: false, nav: '' },
  { path: '/admin/:tab', view: admin, dark: false, nav: '' },
].map((r) => {
  const keys = [];
  const regex = new RegExp('^' + r.path.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
  return { ...r, regex, keys };
});

const NAV_LINKS = [
  ['/discover', 'Discover', 'discover'],
  ['/scan', 'AI Scanner', 'scan'],
  ['/community', 'Community', 'community'],
  ['/impact', 'Impact', 'impact'],
  ['/how', 'How it works', 'how'],
];

const headerEl = document.getElementById('site-header');
const mainEl = document.getElementById('main');
const mobileNav = document.getElementById('mobileNav');
let currentRoute = null;
let cleanupFns = [];

export function onLeave(fn) { cleanupFns.push(fn); }

export function parseLocation() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [pathPart, queryPart = ''] = raw.split('?');
  return { path: pathPart || '/', query: new URLSearchParams(queryPart) };
}

export function go(path) {
  if (location.hash === `#${path}`) { render(); return; }
  location.hash = path;
}

export function setQuery(params) {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '' && v !== 'all') qs.set(k, v);
  const s = qs.toString();
  const { path } = parseLocation();
  const next = `#${path}${s ? `?${s}` : ''}`;
  if (location.hash !== next) history.replaceState(null, '', next);
}

function matchRoute(path) {
  for (const route of ROUTES) {
    const m = route.regex.exec(path);
    if (m) {
      const params = {};
      route.keys.forEach((k, i) => { params[k] = decodeURIComponent(m[i + 1]); });
      return { route, params };
    }
  }
  return null;
}

/* ---------- Header ---------- */
function renderHeader(route) {
  const user = store.user;
  const scrolled = window.scrollY > 24;
  headerEl.className = `site-header ${route?.dark ? 'is-dark' : 'is-solid'} ${route?.dark && scrolled ? 'scrolled' : ''}`;
  const solidBtn = route?.dark ? 'btn-ghost' : 'btn-outline';

  const nav = NAV_LINKS.map(([href, label, key]) =>
    `<a href="#${href}" class="${route?.nav === key ? 'is-active' : ''}">${label}</a>`).join('');

  let actions;
  if (user) {
    const name = user.orgName || user.name;
    actions = `
      <a class="btn btn-primary btn-sm hide-mobile" href="#/scan">${icon('sparkles')}Scan an item</a>
      <div class="header-user">
        <button class="user-chip" id="userChip" aria-haspopup="true" aria-expanded="false">
          ${avatarHtml(name)}<span class="hide-mobile">${esc(name.split(' ')[0])}</span>
        </button>
        <div class="user-menu" id="userMenu">
          <div class="user-menu-head"><strong>${esc(name)}</strong><span>${esc(user.email)}</span></div>
          <a href="#/dashboard">${icon('grid')}Dashboard</a>
          <a href="#/dashboard/listings">${icon('tag')}My listings</a>
          <a href="#/dashboard/messages">${icon('chat')}Messages</a>
          <a href="#/dashboard/matches">${icon('sparkles')}Smart matches</a>
          ${user.role === 'admin' ? `<a href="#/admin">${icon('shield')}Admin panel</a>` : ''}
          <button id="logoutBtn">${icon('logout')}Log out</button>
        </div>
      </div>`;
  } else {
    actions = `
      <a class="btn ${solidBtn} btn-sm hide-mobile" href="#/login">Log in</a>
      <a class="btn btn-primary btn-sm" href="#/scan">${icon('sparkles')}<span class="hide-mobile">Scan an item</span><span class="sb-only-mobile">Scan</span></a>`;
  }

  headerEl.innerHTML = `<div class="container header-inner">
    <a class="logo" href="#/" aria-label="RE:SOURCE home">
      <span class="logo-mark"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2.6l8 4.4v9.6l-8 4.8-8-4.8V7z" stroke="#04160f" stroke-width="1.7" stroke-linejoin="round"/><path d="M4.4 7.2L12 11.6l7.6-4.4M12 11.6V21" stroke="#04160f" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="11.6" r="1.6" fill="#04160f"/></svg></span>
      <span>RE<em>:</em>SOURCE</span>
    </a>
    <nav class="main-nav" aria-label="Main">${nav}</nav>
    <div class="header-actions">${actions}
      <button class="btn-icon menu-toggle" id="menuToggle" aria-label="Open menu">${icon('menu')}</button>
    </div>
  </div>`;

  const chip = document.getElementById('userChip');
  const menu = document.getElementById('userMenu');
  if (chip && menu) {
    chip.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = menu.classList.toggle('open');
      chip.setAttribute('aria-expanded', String(open));
    });
    document.addEventListener('click', () => menu.classList.remove('open'), { once: true });
  }
  const logout = document.getElementById('logoutBtn');
  if (logout) {
    logout.addEventListener('click', async () => {
      await api.post('/api/auth/logout');
      await refreshMe();
      toast('You are logged out. See you soon!');
      go('/');
      renderHeader(currentRoute);
    });
  }
  document.getElementById('menuToggle')?.addEventListener('click', openMobileNav);
}

function openMobileNav() {
  const user = store.user;
  mobileNav.innerHTML = `<div class="mobile-nav-top">
      <a class="logo" href="#/"><span class="logo-mark">${icon('box')}</span><span>RE<em>:</em>SOURCE</span></a>
      <button class="btn-icon" id="mobileClose" style="background:rgba(255,255,255,.08);border-color:rgba(255,255,255,.16);color:#fff" aria-label="Close menu">${icon('x')}</button>
    </div>
    ${NAV_LINKS.map(([href, label]) => `<a class="m-link" href="#${href}">${label}</a>`).join('')}
    ${user ? `<a class="m-link" href="#/dashboard">Dashboard</a>${user.role === 'admin' ? '<a class="m-link" href="#/admin">Admin</a>' : ''}` : ''}
    <div class="m-actions">
      ${user
        ? `<a class="btn btn-primary btn-lg btn-block" href="#/scan">${icon('sparkles')}Scan an item</a>`
        : `<a class="btn btn-ghost btn-lg btn-block" href="#/login">Log in</a><a class="btn btn-primary btn-lg btn-block" href="#/scan">${icon('sparkles')}Scan an item</a>`}
    </div>`;
  mobileNav.classList.add('open');
  mobileNav.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  document.getElementById('mobileClose').addEventListener('click', closeMobileNav);
  mobileNav.querySelectorAll('a').forEach((a) => a.addEventListener('click', closeMobileNav));
}

function closeMobileNav() {
  mobileNav.classList.remove('open');
  mobileNav.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

/* ---------- Router ---------- */
let renderToken = 0;

export async function render() {
  const token = ++renderToken;
  const { path, query } = parseLocation();
  const matched = matchRoute(path);

  closeModal();
  closeMobileNav();
  for (const fn of cleanupFns) { try { fn(); } catch { /* ignore */ } }
  cleanupFns = [];

  if (!matched) {
    currentRoute = { dark: false };
    mainEl.classList.add('main-light');
    renderHeader(currentRoute);
    mainEl.innerHTML = `<section class="section"><div class="container" style="text-align:center;padding:60px 0">
      <div class="eyebrow" style="justify-content:center">404</div>
      <h1 class="h2" style="margin:16px 0 12px">This page took a different path.</h1>
      <p class="lead" style="margin:0 auto 26px">The page you were looking for does not exist — but plenty of resources still need a second life.</p>
      <a class="btn btn-primary" href="#/discover">Browse resources</a>
    </div></section>`;
    return;
  }

  currentRoute = matched.route;
  mainEl.classList.toggle('main-light', !matched.route.dark);
  renderHeader(currentRoute);

  document.title = 'RE:SOURCE — A Second Life for Everything';
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });

  const ctx = {
    path,
    query,
    params: matched.params,
    route: matched.route,
    go,
    setQuery,
    rerender: render,
    refreshHeader: () => renderHeader(currentRoute),
    onLeave,
  };

  // Scroll-triggered header state
  const onScroll = () => {
    if (!currentRoute?.dark) return;
    headerEl.classList.toggle('scrolled', window.scrollY > 24);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  cleanupFns.push(() => window.removeEventListener('scroll', onScroll));

  mainEl.innerHTML = '';
  const wrapper = document.createElement('div');
  wrapper.className = 'view-enter';
  mainEl.appendChild(wrapper);

  try {
    await matched.route.view(wrapper, ctx);
  } catch (err) {
    console.error(err);
    wrapper.innerHTML = `<section class="section"><div class="container"><div class="empty">
      <div class="e-ic">${icon('alert')}</div>
      <h3>Something went wrong loading this page</h3>
      <p>${esc(err.message || 'Please try again.')}</p>
      <button class="btn btn-primary" onclick="location.reload()">Reload</button>
    </div></div></section>`;
  }
  if (token !== renderToken) return;

  initMotion(wrapper);
  bindTilt(wrapper);
  bindParallax(wrapper);
}

/* ---------- Global delegated handlers ---------- */
document.addEventListener('click', async (e) => {
  const goEl = e.target.closest('[data-go]');
  if (goEl && !e.target.closest('button, a, input, select, textarea')) {
    e.preventDefault();
    go(goEl.dataset.go);
    return;
  }
  const favBtn = e.target.closest('[data-fav]');
  if (favBtn) {
    e.preventDefault();
    e.stopPropagation();
    const id = Number(favBtn.dataset.fav);
    if (!isLoggedIn()) {
      toast('Please log in to save items.', 'error');
      go('/login');
      return;
    }
    try {
      const res = await api.post(`/api/listings/${id}/favorite`);
      if (res.favorited) store.favorites.add(id); else store.favorites.delete(id);
      document.querySelectorAll(`[data-fav="${id}"]`).forEach((b) => {
        b.classList.toggle('is-on', res.favorited);
        b.setAttribute('aria-pressed', String(res.favorited));
      });
      toast(res.favorited ? 'Saved to your favorites.' : 'Removed from favorites.');
    } catch (err) {
      toast(err.message, 'error');
    }
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const el = e.target.closest?.('[data-go]');
  if (el && e.target === el) {
    e.preventDefault();
    go(el.dataset.go);
  }
});

window.addEventListener('hashchange', render);

(async function start() {
  await bootStore();
  await render();
})();
