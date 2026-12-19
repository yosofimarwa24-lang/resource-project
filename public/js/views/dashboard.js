import { api, store, refreshMe } from '../api.js';
import {
  icon, esc, art, avatarHtml, safeUrl, timeAgo, dateLabel, fmtNum, money,
  toast, confirmDialog, initMotion, bindTilt, emptyState, districtOptions,
} from '../ui.js';
import { listingCard, typeBadge, statusBadge, verifiedMark, roleLabel, matchScoreRing } from '../components.js';
import { openMessageModal } from './listing.js';

const TABS = [
  ['overview', 'Overview', 'grid'],
  ['listings', 'My listings', 'tag'],
  ['requests', 'My requests', 'gift'],
  ['matches', 'Smart matches', 'sparkles'],
  ['favorites', 'Saved items', 'heart'],
  ['messages', 'Messages', 'chat'],
  ['impact', 'My impact', 'chart'],
  ['settings', 'Settings', 'settings'],
];

const KIND_LABEL = {
  donation: 'Donation', exchange: 'Exchange', sale: 'Sale', reuse: 'Repair / reuse', recycle: 'Recycling',
};

function statusPill(status) {
  const map = {
    active: 'badge-donation', reserved: 'badge-sale', completed: 'badge-outline', removed: 'badge-urgent',
    open: 'badge-donation', fulfilled: 'badge-outline', closed: 'badge-outline', resolved: 'badge-outline',
  };
  const labels = {
    active: 'Active', reserved: 'Reserved', completed: 'Reused ✓', removed: 'Removed',
    open: 'Open', fulfilled: 'Fulfilled', closed: 'Closed', resolved: 'Resolved',
  };
  return `<span class="badge ${map[status] || ''}">${esc(labels[status] || status)}</span>`;
}

async function loadListings(body) {
  const res = await api.get('/api/listings?owner=me&status=all&limit=60');
  const items = res.items;
  if (!items.length) {
    body.innerHTML = emptyState({
      iconName: 'tag',
      title: 'You have not listed anything yet',
      text: 'Scan something you no longer need — the AI helps you describe it and suggests the best next step.',
      action: `<a class="btn btn-primary" href="#/scan">${icon('sparkles')}Scan your first item</a>`,
    });
    return;
  }
  body.innerHTML = `<div class="table-wrap">
    <div class="panel-head"><h3>${icon('tag')}My listings</h3><span class="badge badge-outline">${items.length} total</span></div>
    <div class="table-scroll"><table class="tbl">
      <thead><tr><th>Item</th><th>Type</th><th>Status</th><th>Views</th><th>Posted</th><th style="text-align:right">Actions</th></tr></thead>
      <tbody>${items.map((l) => `<tr>
        <td>
          <div style="display:flex;gap:12px;align-items:center">
            <a href="#/listing/${l.id}" style="width:54px;height:44px;border-radius:10px;overflow:hidden;flex:none;display:block">${safeUrl(l.imageUrl) ? `<img src="${esc(safeUrl(l.imageUrl))}" alt="" style="width:100%;height:100%;object-fit:cover" />` : art(l.category, { small: true })}</a>
            <div><a class="tbl-title" href="#/listing/${l.id}">${esc(l.title)}</a><div class="tbl-sub">${esc(l.categoryName)} · ${esc(l.district || l.city)}${l.listingType === 'sale' && l.price ? ` · ${money(l.price)}` : ''}</div></div>
          </div>
        </td>
        <td>${typeBadge(l.listingType)}</td>
        <td>${statusPill(l.status)}</td>
        <td class="mono">${fmtNum(l.views)}</td>
        <td class="tbl-sub">${esc(dateLabel(l.createdAt))}</td>
        <td><div class="tbl-actions">
          <a class="btn btn-outline btn-sm" href="#/listing/${l.id}">View</a>
          ${l.status === 'active' ? `<button class="btn btn-soft btn-sm" data-action="complete" data-id="${l.id}" data-title="${esc(l.title)}">Mark reused</button>
          <button class="btn btn-danger btn-sm" data-action="remove" data-id="${l.id}" data-title="${esc(l.title)}">Remove</button>` : ''}
          ${l.status === 'removed' ? `<button class="btn btn-soft btn-sm" data-action="relist" data-id="${l.id}">Relist</button>` : ''}
        </div></td>
      </tr>`).join('')}</tbody>
    </table></div>
  </div>`;

  body.querySelectorAll('[data-action]').forEach((btn) => btn.addEventListener('click', async () => {
    const id = Number(btn.dataset.id);
    const action = btn.dataset.action;
    try {
      if (action === 'complete') {
        const ok = await confirmDialog({
          title: 'Mark as reused?',
          message: `This records “${btn.dataset.title}” as reused, adds the estimated weight and emissions avoided to the impact tracker, and closes the listing.`,
          confirmLabel: 'Yes, mark as reused',
        });
        if (!ok) return;
        const res = await api.post(`/api/listings/${id}/complete`, {});
        toast(`Recorded: ${res.impact.weightKg} kg recovered, ${res.impact.co2Kg} kg CO₂e avoided.`);
      } else if (action === 'remove') {
        const ok = await confirmDialog({ title: 'Remove this listing?', message: 'It will no longer appear in Discover. You can relist it at any time.', confirmLabel: 'Remove listing', danger: true });
        if (!ok) return;
        await api.del(`/api/listings/${id}`);
        toast('Listing removed.');
      } else if (action === 'relist') {
        await api.patch(`/api/listings/${id}`, { status: 'active' });
        toast('Listing is active again.');
      }
      await refreshMe();
      await loadListings(body);
    } catch (err) { toast(err.message, 'error'); }
  }));
}

async function loadRequests(body, ctx) {
  const res = await api.get('/api/requests/mine');
  const items = res.items;
  if (!items.length) {
    body.innerHTML = emptyState({
      iconName: 'gift',
      title: 'You have not posted any requests',
      text: 'Tell the community what you need — smart matching looks for listings that fit and lets donors offer them to you.',
      action: `<button class="btn btn-primary" id="reqGo">${icon('plus')}Post a request</button>`,
    });
    body.querySelector('#reqGo')?.addEventListener('click', async () => {
      const mod = await import('./community.js');
      mod.openRequestModal({ ctx, onDone: () => loadRequests(body, ctx) });
    });
    return;
  }
  body.innerHTML = `<div class="table-wrap">
    <div class="panel-head"><h3>${icon('gift')}My requests</h3><span class="badge badge-outline">${items.length} total</span></div>
    <div class="table-scroll"><table class="tbl">
      <thead><tr><th>Request</th><th>Category</th><th>Urgency</th><th>Status</th><th>Posted</th><th style="text-align:right">Actions</th></tr></thead>
      <tbody>${items.map((r) => `<tr>
        <td><div class="tbl-title">${esc(r.title)}</div><div class="tbl-sub" style="max-width:340px">${esc(r.description)}</div></td>
        <td class="tbl-sub">${esc(r.categoryName)}</td>
        <td>${r.urgency === 'high' ? `<span class="badge badge-urgent">${icon('clock')}Urgent</span>` : r.urgency === 'low' ? `<span class="badge badge-outline">Low</span>` : `<span class="badge">Normal</span>`}</td>
        <td>${statusPill(r.status)}</td>
        <td class="tbl-sub">${esc(dateLabel(r.createdAt))}</td>
        <td><div class="tbl-actions">
          ${r.status === 'open' ? `<button class="btn btn-soft btn-sm" data-req-action="fulfilled" data-id="${r.id}">Mark fulfilled</button>
          <button class="btn btn-danger btn-sm" data-req-action="closed" data-id="${r.id}">Close</button>` : `<button class="btn btn-outline btn-sm" data-req-action="open" data-id="${r.id}">Reopen</button>`}
        </div></td>
      </tr>`).join('')}</tbody>
    </table></div>
  </div>`;

  body.querySelectorAll('[data-req-action]').forEach((btn) => btn.addEventListener('click', async () => {
    try {
      await api.patch(`/api/requests/${Number(btn.dataset.id)}`, { status: btn.dataset.reqAction });
      toast(btn.dataset.reqAction === 'open' ? 'Request reopened.' : `Request marked as ${btn.dataset.reqAction}.`);
      await refreshMe();
      await loadRequests(body, ctx);
    } catch (err) { toast(err.message, 'error'); }
  }));
}

async function loadMatches(body, ctx) {
  const res = await api.get('/api/matches');
  const { forListings, forRequests } = res;
  if (!forListings.length && !forRequests.length) {
    body.innerHTML = emptyState({
      iconName: 'sparkles',
      title: 'No matches to show yet',
      text: 'Matches appear when you have active listings or open requests in the same categories as other members of the community.',
      action: `<a class="btn btn-primary" href="#/scan">${icon('sparkles')}Scan an item</a>`,
    });
    return;
  }
  body.innerHTML = `
    <div class="panel" style="margin-bottom:20px">
      <div class="panel-head"><h3>${icon('tag')}Matches for your listings</h3><span class="badge badge-outline">${forListings.length} listing${forListings.length === 1 ? '' : 's'}</span></div>
      ${forListings.length ? forListings.map(({ listing, matches }) => `<div class="match-card">
        <div class="match-card-head">
          <div class="mch-art">${safeUrl(listing.imageUrl) ? `<img src="${esc(safeUrl(listing.imageUrl))}" alt="" />` : art(listing.category, { small: true })}</div>
          <div style="flex:1;min-width:0">
            <h4><a href="#/listing/${listing.id}">${esc(listing.title)}</a></h4>
            <span>${esc(listing.categoryName)} · ${esc(listing.district || listing.city)} · ${esc(listing.listingTypeLabel)}</span>
          </div>
          ${typeBadge(listing.listingType)}
        </div>
        ${matches.length ? matches.map((m) => `<div class="match-row">
          ${matchScoreRing(m.score, true)}
          <div class="match-info">
            <h4>${esc(m.request.title)}</h4>
            <p>${esc(m.request.description)}</p>
            <div class="match-reasons">${m.reasons.map((r) => `<span class="tag">${esc(r)}</span>`).join('')}</div>
          </div>
          <button class="btn btn-soft btn-sm" data-offer="${m.request.requester.id}" data-name="${esc(m.request.requester.orgName || m.request.requester.name)}" data-req="${esc(m.request.title)}" data-listing="${listing.id}" data-title="${esc(listing.title)}">${icon('gift')}Offer</button>
        </div>`).join('') : `<p class="small muted">No open requests match this listing right now. It is still visible in Discover.</p>`}
      </div>`).join('') : `<p class="small muted">You have no active listings yet. <a class="btn-link" href="#/scan">Scan an item</a> to get started.</p>`}
    </div>

    <div class="panel">
      <div class="panel-head"><h3>${icon('gift')}Listings that match your requests</h3><span class="badge badge-outline">${forRequests.length} request${forRequests.length === 1 ? '' : 's'}</span></div>
      ${forRequests.length ? forRequests.map(({ request, matches }) => `<div class="match-card">
        <div class="match-card-head">
          <div style="flex:1;min-width:0">
            <h4>${esc(request.title)}</h4>
            <span>${esc(request.categoryName)} · ${esc(request.district || 'Herat')} · ${statusPill(request.status)}</span>
          </div>
        </div>
        ${matches.length ? matches.map((m) => `<div class="match-row">
          ${matchScoreRing(m.score, true)}
          <div class="match-info">
            <h4><a href="#/listing/${m.listing.id}">${esc(m.listing.title)}</a></h4>
            <p>${esc(m.listing.description)}</p>
            <div class="match-reasons">${m.reasons.map((r) => `<span class="tag">${esc(r)}</span>`).join('')}</div>
          </div>
          <a class="btn btn-outline btn-sm" href="#/listing/${m.listing.id}">View</a>
        </div>`).join('') : `<p class="small muted">No listings match this request yet. We will keep it open and visible to donors.</p>`}
      </div>`).join('') : `<p class="small muted">You have no open requests yet. Post one from the <a class="btn-link" href="#/community">Community</a> page.</p>`}
    </div>`;

  body.querySelectorAll('[data-offer]').forEach((btn) => btn.addEventListener('click', () => {
    openMessageModal({
      ctx,
      listingId: Number(btn.dataset.listing),
      listingTitle: btn.dataset.title,
      toUserId: Number(btn.dataset.offer),
      toName: btn.dataset.name,
      prefill: `Salam! I saw your request “${btn.dataset.req}” on RE:SOURCE. I have “${btn.dataset.title}” available on RE:SOURCE and would like to offer it.`,
    });
  }));
  initMotion(body);
}

async function loadFavorites(body) {
  const [me, res] = await Promise.all([refreshMe(), api.get('/api/listings?favorites=1&limit=60')]);
  store.stats = me.stats;
  if (!res.items.length) {
    body.innerHTML = emptyState({
      iconName: 'heart',
      title: 'No saved items yet',
      text: 'Tap the heart on any listing to keep it here for later.',
      action: `<a class="btn btn-primary" href="#/discover">${icon('search')}Browse resources</a>`,
    });
    return;
  }
  body.innerHTML = `<div class="res-grid" id="favGrid">${res.items.map((l) => listingCard(l)).join('')}</div>`;
  initMotion(body);
  bindTilt(body);
  const grid = body.querySelector('#favGrid');
  const update = () => {
    const remaining = grid.querySelectorAll('.res-card').length;
    if (!remaining) {
      body.innerHTML = emptyState({
        iconName: 'heart',
        title: 'No saved items yet',
        text: 'Tap the heart on any listing to keep it here for later.',
        action: `<a class="btn btn-primary" href="#/discover">${icon('search')}Browse resources</a>`,
      });
    }
  };
  grid.addEventListener('click', (e) => {
    const fav = e.target.closest('[data-fav]');
    if (fav && fav.getAttribute('aria-pressed') === 'false') {
      const card = fav.closest('.res-card');
      if (card) setTimeout(() => { card.remove(); update(); }, 250);
    }
  });
}

async function loadMessages(body, ctx, root) {
  let convs = (await api.get('/api/conversations')).items;
  let activeId = Number(ctx.query.get('c')) || (convs[0]?.id ?? null);

  const listHtml = () => convs.length
    ? convs.map((c) => {
        const name = c.other?.orgName || c.other?.name || 'Member';
        const active = c.id === activeId;
        return `<button class="msg-item ${active ? 'is-active' : ''}" data-conv="${c.id}">
          ${avatarHtml(name)}
          <div class="mi-body">
            <b>${esc(name)}</b>
            <span>${esc(c.lastMessage?.body || c.listingTitle || 'No messages yet')}</span>
          </div>
          <span class="tiny" style="flex:none;align-self:flex-start;margin-top:3px">${c.lastMessage ? esc(timeAgo(c.lastMessage.createdAt)) : ''}</span>
        </button>`;
      }).join('')
    : `<div style="padding:30px 18px;text-align:center" class="small muted">No conversations yet.<br />Message an owner from any listing to start one.</div>`;

  if (!convs.length) {
    body.innerHTML = `<div class="panel"><div class="empty" style="border:0;padding:40px 12px">
      <div class="e-ic">${icon('chat')}</div><h3>No messages yet</h3>
      <p>When you message a listing owner — or someone offers you an item — the conversation appears here.</p>
      <a class="btn btn-primary" href="#/discover">${icon('search')}Find something you need</a>
    </div></div>`;
    return;
  }
  if (!convs.some((c) => c.id === activeId)) activeId = convs[0].id;

  body.innerHTML = `<div class="msg-layout">
    <div class="msg-list" id="msgList">${listHtml()}</div>
    <div class="msg-thread" id="msgThread"></div>
  </div>`;

  const listEl = body.querySelector('#msgList');
  const threadEl = body.querySelector('#msgThread');

  async function openConv(id, { push = false } = {}) {
    activeId = id;
    listEl.querySelectorAll('.msg-item').forEach((el) => el.classList.toggle('is-active', Number(el.dataset.conv) === id));
    if (push) history.replaceState(null, '', `#/dashboard/messages?c=${id}`);
    threadEl.innerHTML = `<div style="padding:24px"><div class="skeleton" style="height:100%;min-height:300px"></div></div>`;
    try {
      const { conversation, messages } = await api.get(`/api/conversations/${id}`);
      const name = conversation.other?.orgName || conversation.other?.name || 'Member';
      threadEl.innerHTML = `
        <div class="msg-thread-head">
          ${avatarHtml(name)}
          <div style="flex:1;min-width:0">
            <b>${esc(name)} ${conversation.other?.verified ? verifiedMark(true) : ''}</b>
            <span>About: ${conversation.listingId ? `<a href="#/listing/${conversation.listingId}" style="color:var(--emerald-700);font-weight:600">${esc(conversation.listingTitle || 'Listing')}</a>` : 'General enquiry'}</span>
          </div>
        </div>
        <div class="msg-body" id="msgBody">
          ${messages.length ? messages.map((m) => `<div class="bubble ${m.mine ? 'mine' : ''}">${esc(m.body)}<span class="b-time">${esc(timeAgo(m.createdAt))}</span></div>`).join('') : '<p class="small muted" style="text-align:center;margin:auto">No messages in this conversation yet. Say salam!</p>'}
        </div>
        <form class="msg-compose" id="msgForm">
          <input id="msgInput" maxlength="2000" placeholder="Write a message…" autocomplete="off" aria-label="Message" />
          <button class="btn btn-primary" type="submit" style="border-radius:999px;padding:0 22px" aria-label="Send message">${icon('send')}</button>
        </form>`;
      const msgBody = threadEl.querySelector('#msgBody');
      msgBody.scrollTop = msgBody.scrollHeight;
      const form = threadEl.querySelector('#msgForm');
      const input = threadEl.querySelector('#msgInput');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const text = input.value.trim();
        if (!text) return;
        const sendBtn = form.querySelector('button');
        sendBtn.disabled = true;
        try {
          await api.post(`/api/conversations/${id}/messages`, { body: text });
          input.value = '';
          const empty = msgBody.querySelector('p');
          if (empty) empty.remove();
          msgBody.insertAdjacentHTML('beforeend', `<div class="bubble mine">${esc(text)}<span class="b-time">just now</span></div>`);
          msgBody.scrollTop = msgBody.scrollHeight;
          const c = convs.find((x) => x.id === id);
          if (c) c.lastMessage = { body: text, senderId: store.user?.id, createdAt: new Date().toISOString() };
        } catch (err) {
          toast(err.message, 'error');
        } finally {
          sendBtn.disabled = false;
          input.focus();
        }
      });
      input.focus();
    } catch (err) {
      threadEl.innerHTML = `<div style="padding:30px"><p class="small muted">${esc(err.message)}</p></div>`;
    }
  }

  listEl.addEventListener('click', (e) => {
    const item = e.target.closest('[data-conv]');
    if (item) openConv(Number(item.dataset.conv), { push: true });
  });

  await openConv(activeId);
}

async function loadImpact(body) {
  const data = await api.get('/api/impact/me');
  const t = data.totals;
  body.innerHTML = `
    <div class="stat-grid" style="margin-bottom:22px">
      <div class="stat-card"><div class="s-ic">${icon('recycle')}</div><div class="s-n">${fmtNum(t.itemsReused)}</div><div class="s-l">Items given a second life</div></div>
      <div class="stat-card"><div class="s-ic">${icon('layers')}</div><div class="s-n">${fmtNum(t.kgRecovered)}<small>kg</small></div><div class="s-l">Estimated material recovered</div></div>
      <div class="stat-card"><div class="s-ic">${icon('leaf')}</div><div class="s-n">${fmtNum(t.co2Avoided)}<small>kg CO₂e</small></div><div class="s-l">Estimated emissions avoided</div></div>
      <div class="stat-card"><div class="s-ic">${icon('gift')}</div><div class="s-n">${fmtNum(data.events.filter((e) => e.kind === 'donation').length)}</div><div class="s-l">Free donations given</div></div>
    </div>
    <div class="panel">
      <div class="panel-head"><h3>${icon('clock')}My reuse history</h3><span class="badge badge-outline">Estimates</span></div>
      ${data.events.length ? `<div class="feed">${data.events.map((e) => `<div class="feed-item">
        <div class="f-ic">${icon({ donation: 'gift', exchange: 'swap', sale: 'tag', reuse: 'wrench', recycle: 'recycle' }[e.kind] || 'recycle')}</div>
        <div class="f-body"><div class="f-title">${esc(e.note || KIND_LABEL[e.kind] || 'Reuse')}</div><div class="f-meta">${esc(KIND_LABEL[e.kind] || e.kind)} · ${esc(timeAgo(e.created_at))} · ${fmtNum(e.co2_kg)} kg CO₂e avoided</div></div>
        <div class="f-kg">${fmtNum(e.weight_kg)} kg</div>
      </div>`).join('')}</div>` : `<div class="empty" style="border:0;padding:36px 12px">
        <div class="e-ic">${icon('leaf')}</div><h3>Your impact starts with one item</h3>
        <p>When you mark a listing as reused — donated, repaired, exchanged, sold or recycled — its estimated weight and avoided emissions are recorded here.</p>
        <a class="btn btn-primary" href="#/scan">${icon('sparkles')}Scan an item</a>
      </div>`}
      <p class="footnote" style="margin-top:16px">${icon('info')} Weight and CO₂e are estimates based on category averages and AI item estimates, not verified measurements.</p>
    </div>`;
  initMotion(body);
}

function loadSettings(body, ctx, root) {
  const u = store.user;
  body.innerHTML = `<div class="settings-card">
      <h3>Profile</h3>
      <p>This is how other members see you on listings, messages and posts.</p>
      <div class="form-grid profile-form">
        <div class="form-grid two">
          <div class="field"><label for="stName">Full name</label><input class="input" id="stName" maxlength="80" value="${esc(u.name)}" /></div>
          <div class="field"><label for="stEmail">Email</label><input class="input" id="stEmail" value="${esc(u.email)}" disabled /><span class="hint">Email cannot be changed in the pilot.</span></div>
        </div>
        ${u.role !== 'individual' ? `<div class="field"><label for="stOrg">${u.role === 'business' ? 'Business' : 'Organization'} name</label><input class="input" id="stOrg" maxlength="120" value="${esc(u.orgName || '')}" /></div>` : ''}
        <div class="form-grid two">
          <div class="field"><label for="stDistrict">District</label><select class="select" id="stDistrict">${districtOptions(u.district || '')}</select></div>
          <div class="field"><label for="stPhone">Phone (optional)</label><input class="input" id="stPhone" maxlength="40" placeholder="+93 …" value="${esc(u.phone || '')}" /></div>
        </div>
        <div class="field"><label for="stAbout">About you ${u.role === 'individual' ? '' : 'or your work'}</label><textarea class="textarea" id="stAbout" maxlength="600" placeholder="A sentence about what you do or what you are looking for.">${esc(u.about || '')}</textarea></div>
        <div class="form-error" id="stErr" hidden></div>
        <div><button class="btn btn-primary" id="stSave">${icon('check')}Save changes</button></div>
      </div>
    </div>
    <div class="settings-card">
      <h3>Account</h3>
      <p>Your role and verification status are managed by RE:SOURCE moderators.</p>
      <div class="feature-chips" style="margin-bottom:16px">
        <span class="tag">${icon(u.role === 'organization' ? 'building' : u.role === 'business' ? 'briefcase' : u.role === 'admin' ? 'shield' : 'user')}${roleLabel(u.role)}</span>
        ${u.verified ? verifiedMark(true) : '<span class="badge badge-outline">Not yet verified</span>'}
        <span class="tag">${icon('globe')}${esc(u.city || 'Herat')}, Afghanistan</span>
      </div>
      ${u.role !== 'individual' && !u.verified ? `<div class="ai-banner">${icon('shield')}<span><strong>Get verified.</strong> Verified profiles receive a shield badge and appear higher in search. Contact the RE:SOURCE team from the <a href="#/contact" style="color:var(--emerald-700);font-weight:600">contact page</a> to start the check.</span></div>` : ''}
    </div>
    <div class="settings-card">
      <h3>Session</h3>
      <p>Logging out ends this session on this device. Your data stays safe.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
        <button class="btn btn-outline" id="stLogout">${icon('logout')}Log out</button>
        <a class="btn btn-outline" href="#/contact">${icon('mail')}Get help</a>
      </div>
    </div>`;

  body.querySelector('#stSave').addEventListener('click', async () => {
    const errEl = body.querySelector('#stErr');
    const btn = body.querySelector('#stSave');
    errEl.hidden = true;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>Saving…';
    try {
      await api.patch('/api/auth/me', {
        name: body.querySelector('#stName').value,
        orgName: body.querySelector('#stOrg')?.value || '',
        about: body.querySelector('#stAbout').value,
        district: body.querySelector('#stDistrict').value,
        phone: body.querySelector('#stPhone').value,
      });
      await refreshMe();
      ctx.refreshHeader();
      toast('Profile saved.');
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
    } finally {
      btn.disabled = false;
      btn.innerHTML = `${icon('check')}Save changes`;
    }
  });

  body.querySelector('#stLogout').addEventListener('click', async () => {
    await api.post('/api/auth/logout');
    await refreshMe();
    toast('You are logged out. See you soon!');
    ctx.go('/');
  });
}

export default async function dashboard(root, ctx) {
  if (!store.user) {
    const next = ctx.path + (ctx.query.toString() ? `?${ctx.query.toString()}` : '');
    ctx.go(`/login?next=${encodeURIComponent(next)}`);
    return;
  }
  const tab = ctx.params.tab || 'overview';
  if (tab === 'admin' || !TABS.some(([key]) => key === tab)) {
    ctx.go('/dashboard/overview');
    return;
  }

  await refreshMe().catch(() => {});
  ctx.refreshHeader();
  const me = store.user;
  const name = me.orgName || me.name;
  const stats = store.stats || {};

  let matchesCount = 0;
  if (tab === 'overview' || tab === 'matches') {
    try {
      const m = await api.get('/api/matches');
      matchesCount = m.forListings.reduce((n, x) => n + x.matches.length, 0) + m.forRequests.reduce((n, x) => n + x.matches.length, 0);
    } catch { /* optional */ }
  }

  root.innerHTML = `
  <section class="section" style="padding:40px 0 76px">
    <div class="container">
      <div class="dash-head">
        <div>
          <span class="eyebrow">${esc(roleLabel(me.role))} dashboard</span>
          <h1 style="margin-top:10px">Salam, ${esc(name.split(' ')[0])}.</h1>
          <p>${tab === 'overview' ? 'Here is what is happening with your resources, requests and impact.' : 'Manage your activity on RE:SOURCE.'}</p>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap">
          <a class="btn btn-primary" href="#/scan">${icon('sparkles')}Scan an item</a>
          ${me.role === 'admin' ? `<a class="btn btn-outline" href="#/admin">${icon('shield')}Admin panel</a>` : ''}
        </div>
      </div>
      <div class="dash">
        <aside class="dash-side">
          <div class="dash-user">
            ${avatarHtml(name, 'avatar-lg')}
            <div style="min-width:0"><b>${esc(name)}</b><span>${esc(me.email)}</span><span style="display:block;margin-top:3px">${me.verified ? '<span style="color:var(--emerald-700);font-weight:600">✓ Verified</span>' : esc(roleLabel(me.role))}</span></div>
          </div>
          <nav class="dash-nav" aria-label="Dashboard">
            ${TABS.map(([key, label, ic]) => `<a href="#/dashboard/${key}" class="${tab === key ? 'is-active' : ''}">${icon(ic)}${label}${key === 'matches' && matchesCount ? `<span class="badge" style="margin-left:auto">${matchesCount}</span>` : ''}</a>`).join('')}
            <div class="nav-sep"></div>
            <a href="#/${me.role === 'admin' ? 'admin' : 'discover'}">${icon(me.role === 'admin' ? 'shield' : 'search')}${me.role === 'admin' ? 'Admin panel' : 'Discover resources'}</a>
          </nav>
        </aside>
        <div id="dashBody"><div class="skeleton" style="height:280px"></div></div>
      </div>
    </div>
  </section>`;

  const body = root.querySelector('#dashBody');
  ctx.onLeave(() => {});

  try {
    if (tab === 'overview') await loadOverview(body, ctx, stats, matchesCount);
    else if (tab === 'listings') await loadListings(body);
    else if (tab === 'requests') await loadRequests(body, ctx);
    else if (tab === 'matches') await loadMatches(body, ctx);
    else if (tab === 'favorites') await loadFavorites(body);
    else if (tab === 'messages') await loadMessages(body, ctx, root);
    else if (tab === 'impact') await loadImpact(body);
    else if (tab === 'settings') { loadSettings(body, ctx, root); }
    initMotion(body);
    bindTilt(body);
  } catch (err) {
    body.innerHTML = `<div class="empty"><div class="e-ic">${icon('alert')}</div><h3>Could not load this section</h3><p>${esc(err.message)}</p></div>`;
  }
}

async function loadOverview(body, ctx, stats, matchesCount) {
  const me = store.user;
  const [recent, impact] = await Promise.all([
    api.get('/api/listings?owner=me&status=all&limit=5'),
    api.get('/api/impact/me'),
  ]);
  const myKg = Math.round(impact.totals.kgRecovered);
  const myCo2 = Math.round(impact.totals.co2Avoided);
  const items = recent.items;

  body.innerHTML = `
    <div class="stat-grid" style="margin-bottom:20px">
      <div class="stat-card"><div class="s-ic">${icon('tag')}</div><div class="s-n">${fmtNum(stats.activeListings || 0)}</div><div class="s-l">Active listings</div></div>
      <div class="stat-card"><div class="s-ic">${icon('sparkles')}</div><div class="s-n">${fmtNum(matchesCount || 0)}</div><div class="s-l">Smart matches waiting</div></div>
      <div class="stat-card"><div class="s-ic">${icon('gift')}</div><div class="s-n">${fmtNum(stats.openRequests || 0)}</div><div class="s-l">Open requests</div></div>
      <div class="stat-card"><div class="s-ic">${icon('recycle')}</div><div class="s-n">${fmtNum(stats.impactEvents || 0)}</div><div class="s-l">Items reused</div></div>
    </div>

    <div class="two-col" style="grid-template-columns:1.3fr .7fr;margin-bottom:20px">
      <div class="panel" style="margin:0">
        <div class="panel-head"><h3>${icon('tag')}Your latest listings</h3><a class="btn-link" href="#/dashboard/listings">See all ${icon('arrow')}</a></div>
        ${items.length ? `<div class="feed">${items.map((l) => `<div class="feed-item" style="align-items:center">
          <div class="f-ic" style="background:var(--paper-2);padding:0;overflow:hidden">${safeUrl(l.imageUrl) ? `<img src="${esc(safeUrl(l.imageUrl))}" alt="" style="width:100%;height:100%;object-fit:cover" />` : icon('box')}</div>
          <div class="f-body"><div class="f-title"><a href="#/listing/${l.id}">${esc(l.title)}</a></div><div class="f-meta">${esc(l.categoryName)} · ${esc(dateLabel(l.createdAt))} · ${typeBadge(l.listingType)} ${statusPill(l.status)}</div></div>
          <a class="btn btn-outline btn-sm" href="#/listing/${l.id}">View</a>
        </div>`).join('')}</div>` : `<div class="empty" style="border:0;padding:34px 10px">
          <div class="e-ic">${icon('camera')}</div><h3>Nothing listed yet</h3>
          <p>Snap a photo of something you no longer need and the AI will suggest the best next step.</p>
          <a class="btn btn-primary" href="#/scan">${icon('sparkles')}Scan an item</a>
        </div>`}
      </div>

      <div class="panel" style="background:var(--forest-900);color:#eaf5ef;border-color:var(--forest-800);margin:0">
        <div style="display:flex;align-items:center;gap:9px;margin-bottom:14px"><span style="width:36px;height:36px;border-radius:11px;background:rgba(63,211,146,.16);color:var(--emerald-300);display:grid;place-items:center">${icon('leaf')}</span><b style="font-family:var(--font-display)">My impact so far</b></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:18px">
          <div><div style="font-family:var(--font-display);font-size:1.9rem;font-weight:600;letter-spacing:-.03em;color:#fff;line-height:1">${fmtNum(myKg)}<small style="font-size:.5em;color:var(--emerald-300);margin-left:2px">kg</small></div><div style="font-size:12.5px;color:#9fc0b2;margin-top:4px">Material recovered</div></div>
          <div><div style="font-family:var(--font-display);font-size:1.9rem;font-weight:600;letter-spacing:-.03em;color:#fff;line-height:1">${fmtNum(myCo2)}<small style="font-size:.5em;color:var(--emerald-300);margin-left:2px">kg</small></div><div style="font-size:12.5px;color:#9fc0b2;margin-top:4px">CO₂e avoided</div></div>
        </div>
        <p style="font-size:13.5px;color:#b8d3c6;line-height:1.6;margin-bottom:18px">Mark a listing as reused when it finds its new home — and watch your numbers grow.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <a class="btn btn-primary btn-sm" href="#/dashboard/impact">My impact</a>
          <a class="btn btn-ghost btn-sm" href="#/dashboard/matches">View matches${matchesCount ? ` (${matchesCount})` : ''}</a>
        </div>
      </div>
    </div>

    ${me.role !== 'admin' ? `<div class="ai-banner" style="background:var(--mint-2);border-color:#bfe3d1;color:var(--ink-2)">
      ${icon('shield')}<span>${me.verified ? 'Your profile is verified — the shield badge appears next to your listings and messages.' : me.role === 'individual' ? 'Tip: add a clear photo and a short description to your listings — items with photos get noticed faster.' : 'Verified profiles earn more trust. Contact the team to verify your organization or business.'}</span>
    </div>` : ''}`;
}
