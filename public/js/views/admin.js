import { api, store, isAdmin } from '../api.js';
import {
  icon, esc, avatarHtml, timeAgo, dateLabel, toast, initMotion, emptyState, debounce,
} from '../ui.js';
import { statusBadge, verifiedMark, roleLabel } from '../components.js';

const TABS = [
  ['overview', 'Overview', 'grid'],
  ['users', 'Users', 'users'],
  ['listings', 'Listings', 'tag'],
  ['reports', 'Reports', 'alert'],
  ['contact', 'Messages', 'mail'],
];

function statusPill(status) {
  const map = { active: 'badge-donation', reserved: 'badge-sale', completed: 'badge-outline', removed: 'badge-urgent', open: 'badge-urgent', resolved: 'badge-outline' };
  const labels = { active: 'Active', reserved: 'Reserved', completed: 'Reused', removed: 'Removed', open: 'Open', resolved: 'Resolved' };
  return `<span class="badge ${map[status] || ''}">${esc(labels[status] || status)}</span>`;
}

export default async function admin(root, ctx) {
  if (!store.user) {
    ctx.go(`/login?next=${encodeURIComponent('/admin')}`);
    return;
  }
  if (!isAdmin()) {
    root.innerHTML = `<section class="section"><div class="container"><div class="empty" style="max-width:600px;margin:0 auto">
      <div class="e-ic">${icon('shield')}</div>
      <h3>This area is for moderators</h3>
      <p>Your account does not have admin access. If you believe that is a mistake, contact the RE:SOURCE team.</p>
      <a class="btn btn-primary" href="#/dashboard">Back to my dashboard</a>
    </div></div></section>`;
    return;
  }

  const tab = ctx.params.tab || 'overview';
  if (!TABS.some(([k]) => k === tab)) { ctx.go('/admin/overview'); return; }

  root.innerHTML = `
  <section class="section" style="padding:40px 0 76px">
    <div class="container">
      <div class="dash-head">
        <div>
          <span class="eyebrow">Moderation</span>
          <h1 style="margin-top:10px">Admin panel</h1>
          <p>Verify organizations, moderate listings, resolve reports and keep the community safe.</p>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <a class="btn btn-outline" href="#/dashboard">${icon('grid')}My dashboard</a>
          <a class="btn btn-outline" href="#/discover">${icon('search')}View site</a>
        </div>
      </div>
      <nav class="admin-tabs" aria-label="Admin sections">
        ${TABS.map(([key, label, ic]) => `<a href="#/admin/${key}" class="${tab === key ? 'is-active' : ''}">${label}</a>`).join('')}
      </nav>
      <div id="adminBody"><div class="skeleton" style="height:280px"></div></div>
    </div>
  </section>`;

  const body = root.querySelector('#adminBody');
  try {
    if (tab === 'overview') await renderOverview(body, ctx);
    else if (tab === 'users') await renderUsers(body, ctx);
    else if (tab === 'listings') await renderListings(body, ctx);
    else if (tab === 'reports') await renderReports(body, ctx);
    else if (tab === 'contact') await renderContact(body);
    initMotion(body);
  } catch (err) {
    body.innerHTML = `<div class="empty"><div class="e-ic">${icon('alert')}</div><h3>Could not load this section</h3><p>${esc(err.message)}</p></div>`;
  }
}

async function renderOverview(body, ctx) {
  const data = await api.get('/api/admin/overview');
  const c = data.counts;
  const tiles = [
    ['Members', c.users, 'users'], ['Verified accounts', c.verified, 'shield'],
    ['Active listings', c.activeListings, 'tag'], ['Total listings', c.listings, 'box'],
    ['Open requests', c.openRequests, 'gift'], ['Reuse events', c.impactEvents, 'recycle'],
    ['AI analyses', c.analyses, 'sparkles'], ['Open reports', c.openReports, 'alert'],
  ];

  body.innerHTML = `
    <div class="count-grid">
      ${tiles.map(([label, n, ic]) => `<div class="count-tile"><div style="display:flex;justify-content:space-between;align-items:flex-start"><div class="c-n">${Number(n || 0).toLocaleString('en-US')}</div><span style="color:var(--emerald-600)">${icon(ic)}</span></div><div class="c-l">${esc(label)}</div></div>`).join('')}
    </div>

    <div class="two-panel" style="margin-bottom:20px">
      <div class="table-wrap">
        <div class="panel-head"><h3>${icon('users')}Newest members</h3><a class="btn-link" href="#/admin/users">Manage ${icon('arrow')}</a></div>
        <div class="table-scroll"><table class="tbl">
          <thead><tr><th>Member</th><th>Role</th><th>Verified</th></tr></thead>
          <tbody>${data.users.slice(0, 6).map((u) => `<tr>
            <td><div style="display:flex;gap:10px;align-items:center">${avatarHtml(u.org_name || u.name)}<div><div class="tbl-title">${esc(u.org_name || u.name)}</div><div class="tbl-sub">${esc(u.email)}</div></div></div></td>
            <td class="tbl-sub">${esc(roleLabel(u.role))}</td>
            <td>${u.verified ? verifiedMark(true) : '<span class="badge badge-outline">No</span>'}</td>
          </tr>`).join('')}</tbody>
        </table></div>
      </div>

      <div class="table-wrap">
        <div class="panel-head"><h3>${icon('alert')}Latest reports</h3><a class="btn-link" href="#/admin/reports">All reports ${icon('arrow')}</a></div>
        ${data.reports.length ? `<div style="padding:0 24px 20px"><div class="feed">${data.reports.slice(0, 5).map((r) => `<div class="feed-item">
          <div class="f-ic" style="background:${r.status === 'open' ? 'var(--rose-soft)' : 'var(--mint)'};color:${r.status === 'open' ? '#9b2f28' : 'var(--emerald-700)'}">${icon(r.status === 'open' ? 'alert' : 'check')}</div>
          <div class="f-body"><div class="f-title">${esc(r.reason)}</div><div class="f-meta">${esc(r.target_type)}${r.target_id ? ` #${r.target_id}` : ''} · by ${esc(r.reporter_name || 'a member')} · ${esc(timeAgo(r.created_at))}</div></div>
          ${statusPill(r.status)}
        </div>`).join('')}</div></div>` : `<div style="padding:10px 24px 28px"><p class="small muted">No reports have been filed. The community is calm.</p></div>`}
      </div>
    </div>

    <div class="table-wrap">
      <div class="panel-head"><h3>${icon('tag')}Newest listings</h3><a class="btn-link" href="#/admin/listings">Moderate listings ${icon('arrow')}</a></div>
      <div class="table-scroll"><table class="tbl">
        <thead><tr><th>Listing</th><th>Owner</th><th>Status</th><th>Posted</th></tr></thead>
        <tbody>${data.listings.map((l) => `<tr>
          <td><a class="tbl-title" href="#/listing/${l.id}">${esc(l.title)}</a></td>
          <td class="tbl-sub">${esc(l.owner_name)}</td>
          <td>${statusPill(l.status)}</td>
          <td class="tbl-sub">${esc(dateLabel(l.created_at))}</td>
        </tr>`).join('')}</tbody>
      </table></div>
    </div>`;

  // click a report row to jump to reports
  body.querySelectorAll('.feed-item').forEach((el) => { el.style.cursor = 'pointer'; el.addEventListener('click', () => ctx.go('/admin/reports')); });
}

async function renderUsers(body, ctx) {
  let query = '';
  let reqId = 0;

  body.innerHTML = `
    <div class="table-wrap">
      <div class="panel-head">
        <h3>${icon('users')}Members</h3>
        <div class="search-box" style="max-width:300px;min-width:200px">
          ${icon('search')}<input id="admUserSearch" type="search" placeholder="Search name, email or org…" aria-label="Search members" />
        </div>
      </div>
      <div id="admUsersTable"><div class="skeleton" style="height:240px;margin:0 24px 24px"></div></div>
    </div>`;

  const tableEl = body.querySelector('#admUsersTable');

  async function load() {
    const id = ++reqId;
    try {
      const res = await api.get(`/api/admin/users${query ? `?q=${encodeURIComponent(query)}` : ''}`);
      if (id !== reqId) return;
      const items = res.items;
      if (!items.length) {
        tableEl.innerHTML = `<div style="padding:10px 24px 30px"><p class="small muted">No members match “${esc(query)}”.</p></div>`;
        return;
      }
      tableEl.innerHTML = `<div class="table-scroll"><table class="tbl">
        <thead><tr><th>Member</th><th>Role</th><th>Location</th><th>Joined</th><th>Status</th><th style="text-align:right">Actions</th></tr></thead>
        <tbody>${items.map((u) => `<tr>
          <td><div style="display:flex;gap:10px;align-items:center">${avatarHtml(u.orgName || u.name)}<div><div class="tbl-title">${esc(u.orgName || u.name)}${u.orgName ? ` <span class="tbl-sub" style="font-weight:400">· ${esc(u.name)}</span>` : ''}</div><div class="tbl-sub">${esc(u.email)}</div></div></div></td>
          <td><span class="tag">${esc(roleLabel(u.role))}</span></td>
          <td class="tbl-sub">${esc(u.district || '—')}${u.city ? `, ${esc(u.city)}` : ''}</td>
          <td class="tbl-sub">${esc(dateLabel(u.createdAt))}</td>
          <td>${u.verified ? verifiedMark(true) : '<span class="badge badge-outline">Unverified</span>'}</td>
          <td><div class="tbl-actions">
            ${u.role !== 'admin' ? (u.verified
              ? `<button class="btn btn-outline btn-sm" data-verify="${u.id}" data-to="0">Remove verification</button>`
              : `<button class="btn btn-soft btn-sm" data-verify="${u.id}" data-to="1">${icon('shield')}Verify</button>`) : '<span class="tbl-sub">Platform admin</span>'}
          </div></td>
        </tr>`).join('')}</tbody>
      </table></div>`;

      tableEl.querySelectorAll('[data-verify]').forEach((btn) => btn.addEventListener('click', async () => {
        const to = btn.dataset.to === '1';
        btn.disabled = true;
        try {
          await api.post(`/api/admin/users/${Number(btn.dataset.verify)}/verify`, { verified: to });
          toast(to ? 'Account verified — the shield badge is now visible.' : 'Verification removed.');
          await load();
        } catch (err) { toast(err.message, 'error'); btn.disabled = false; }
      }));
    } catch (err) {
      tableEl.innerHTML = `<div style="padding:10px 24px 30px"><p class="small muted">${esc(err.message)}</p></div>`;
    }
  }

  body.querySelector('#admUserSearch').addEventListener('input', debounce((e) => { query = e.target.value.trim(); load(); }, 280));
  await load();
}

async function renderListings(body, ctx) {
  const res = await api.get('/api/admin/listings');
  const items = res.items;
  const typeLabels = { donation: 'Donation', exchange: 'Exchange', sale: 'Sale', repair: 'Repair / reuse', recycle: 'Recycling' };

  body.innerHTML = `<div class="table-wrap">
    <div class="panel-head"><h3>${icon('tag')}All listings</h3><span class="badge badge-outline">${items.length} shown</span></div>
    ${items.length ? `<div class="table-scroll"><table class="tbl">
      <thead><tr><th>Listing</th><th>Owner</th><th>Type</th><th>Status</th><th>Posted</th><th style="text-align:right">Moderation</th></tr></thead>
      <tbody>${items.map((l) => `<tr>
        <td><a class="tbl-title" href="#/listing/${l.id}">${esc(l.title)}</a><div class="tbl-sub">${esc(l.category_name || 'Other')} · ${esc(l.district || l.city || 'Herat')}</div></td>
        <td class="tbl-sub">${esc(l.owner_name)}</td>
        <td class="tbl-sub">${esc(typeLabels[l.listing_type] || l.listing_type)}</td>
        <td>${statusPill(l.status)}</td>
        <td class="tbl-sub">${esc(dateLabel(l.created_at))}</td>
        <td><div class="tbl-actions">
          <select class="select" data-status-select="${l.id}" aria-label="Change status for ${esc(l.title)}" style="height:38px;font-size:13px;padding:0 32px 0 12px;width:auto">
            ${[['active', 'Active'], ['reserved', 'Reserved'], ['completed', 'Reused'], ['removed', 'Removed']].map(([v, lab]) => `<option value="${v}" ${l.status === v ? 'selected' : ''}>${lab}</option>`).join('')}
          </select>
          <button class="btn btn-soft btn-sm" data-apply-status="${l.id}">Apply</button>
        </div></td>
      </tr>`).join('')}</tbody>
    </table></div>` : `<div style="padding:10px 24px 30px"><p class="small muted">No listings yet.</p></div>`}
  </div>`;

  body.querySelectorAll('[data-apply-status]').forEach((btn) => btn.addEventListener('click', async () => {
    const id = btn.dataset.applyStatus;
    const sel = body.querySelector(`[data-status-select="${id}"]`);
    btn.disabled = true;
    try {
      await api.post(`/api/admin/listings/${Number(id)}/status`, { status: sel.value });
      toast('Listing status updated.');
      ctx.rerender();
    } catch (err) { toast(err.message, 'error'); btn.disabled = false; }
  }));
}

async function renderReports(body, ctx) {
  const data = await api.get('/api/admin/overview');
  const reports = data.reports;
  body.innerHTML = `<div class="table-wrap">
    <div class="panel-head"><h3>${icon('alert')}Reports from members</h3><span class="badge badge-outline">${reports.filter((r) => r.status === 'open').length} open</span></div>
    ${reports.length ? `<div class="table-scroll"><table class="tbl">
      <thead><tr><th>Reported</th><th>Reason</th><th>Reporter</th><th>When</th><th>Status</th><th style="text-align:right">Action</th></tr></thead>
      <tbody>${reports.map((r) => `<tr>
        <td><span class="tag">${esc(r.target_type)}${r.target_id ? ` #${r.target_id}` : ''}</span>${r.target_type === 'listing' && r.target_id ? `<div style="margin-top:6px"><a class="btn-link" style="font-size:12.5px" href="#/listing/${r.target_id}">Open listing ${icon('external')}</a></div>` : ''}</td>
        <td style="max-width:380px"><div style="font-size:14px;line-height:1.5">${esc(r.reason)}</div></td>
        <td class="tbl-sub">${esc(r.reporter_name || 'Member')}</td>
        <td class="tbl-sub">${esc(timeAgo(r.created_at))}</td>
        <td>${statusPill(r.status)}</td>
        <td><div class="tbl-actions">${r.status === 'open' ? `<button class="btn btn-soft btn-sm" data-resolve="${r.id}">${icon('check')}Resolve</button>` : '<span class="tbl-sub">Handled</span>'}</div></td>
      </tr>`).join('')}</tbody>
    </table></div>` : `<div style="padding:10px 24px 30px"><p class="small muted">No reports yet. Members can report a listing from its page.</p></div>`}
  </div>`;

  body.querySelectorAll('[data-resolve]').forEach((btn) => btn.addEventListener('click', async () => {
    btn.disabled = true;
    try {
      await api.post(`/api/admin/reports/${Number(btn.dataset.resolve)}/resolve`, {});
      toast('Report marked as resolved.');
      await renderReports(body, ctx);
    } catch (err) { toast(err.message, 'error'); btn.disabled = false; }
  }));
}

async function renderContact(body) {
  const res = await api.get('/api/admin/contact');
  const items = res.items;
  const topics = { general: 'General', partnership: 'Partnership', business: 'Business', safety: 'Safety', press: 'Press' };
  body.innerHTML = `<div class="table-wrap">
    <div class="panel-head"><h3>${icon('mail')}Contact form messages</h3><span class="badge badge-outline">${items.length} message${items.length === 1 ? '' : 's'}</span></div>
    ${items.length ? `<div class="table-scroll"><table class="tbl">
      <thead><tr><th>From</th><th>Topic</th><th>Message</th><th>When</th></tr></thead>
      <tbody>${items.map((m) => `<tr>
        <td><div class="tbl-title">${esc(m.name)}</div><div class="tbl-sub">${esc(m.email)}</div></td>
        <td><span class="tag">${esc(topics[m.topic] || m.topic || 'General')}</span></td>
        <td style="max-width:420px"><div style="font-size:14px;line-height:1.55;white-space:pre-wrap">${esc(m.body)}</div></td>
        <td class="tbl-sub" style="white-space:nowrap">${esc(timeAgo(m.created_at))}</td>
      </tr>`).join('')}</tbody>
    </table></div>` : `<div style="padding:10px 24px 30px"><p class="small muted">No contact messages yet.</p></div>`}
  </div>`;
}
