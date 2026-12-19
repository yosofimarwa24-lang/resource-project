import { api, store, refreshMe } from '../api.js';
import {
  icon, esc, art, avatarHtml, safeUrl, timeAgo, dateLabel, money, fmtNum,
  toast, openModal, confirmDialog, initMotion, bindTilt,
} from '../ui.js';
import {
  typeBadge, statusBadge, verifiedMark, roleLabel, listingCard,
  analysisBlock, matchScoreRing, TYPE_ICON,
} from '../components.js';

export function openMessageModal({ ctx, listingId, listingTitle, toUserId, toName, prefill = '' }) {
  openModal({
    title: toName ? `Message ${toName}` : 'Send a message',
    sub: `About: ${listingTitle}`,
    body: `<div class="field" style="margin-bottom:18px">
        <label for="msgBody">Your message</label>
        <textarea class="textarea" id="msgBody" maxlength="2000" placeholder="Salam! I'm interested…">${esc(prefill)}</textarea>
        <span class="hint">Keep it friendly and specific. Never share bank details or passwords.</span>
      </div>
      <div class="form-error" id="msgErr" hidden></div>
      <button class="btn btn-primary btn-block btn-lg" id="msgSend">${icon('send')}Send message</button>`,
    mount(el, close) {
      const btn = el.querySelector('#msgSend');
      const errEl = el.querySelector('#msgErr');
      btn.addEventListener('click', async () => {
        const body = el.querySelector('#msgBody').value.trim();
        if (!body) { errEl.textContent = 'Please write a short message first.'; errEl.hidden = false; return; }
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span>Sending…';
        try {
          const payload = { listingId, body };
          if (toUserId) payload.toUserId = toUserId;
          const res = await api.post('/api/conversations', payload);
          close();
          toast('Message sent.');
          ctx.go(`/dashboard/messages?c=${res.conversation.id}`);
        } catch (err) {
          errEl.textContent = err.message;
          errEl.hidden = false;
          btn.disabled = false;
          btn.innerHTML = `${icon('send')}Send message`;
        }
      });
    },
  });
}

function openEditModal({ listing, onDone }) {
  const cats = store.categories;
  openModal({
    title: 'Edit listing',
    sub: 'Update the details. Changes appear immediately.',
    wide: true,
    body: `<div class="form-grid two">
        <div class="field" style="grid-column:1/-1"><label for="edTitle">Title</label><input class="input" id="edTitle" maxlength="120" value="${esc(listing.title)}" /></div>
        <div class="field"><label for="edCat">Category</label><select class="select" id="edCat">${cats.map((c) => `<option value="${esc(c.slug)}" ${c.slug === listing.category ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
        <div class="field"><label for="edType">Listing type</label><select class="select" id="edType">
          ${['donation', 'exchange', 'sale', 'repair', 'recycle'].map((t) => `<option value="${t}" ${t === listing.listingType ? 'selected' : ''}>${{ donation: 'Free donation', exchange: 'Exchange', sale: 'For sale', repair: 'Repair or reuse', recycle: 'Recycling' }[t]}</option>`).join('')}
        </select></div>
        <div class="field"><label for="edCond">Condition</label><select class="select" id="edCond">
          ${[['new', 'Like new'], ['good', 'Good'], ['fair', 'Fair'], ['poor', 'Needs repair']].map(([v, l]) => `<option value="${v}" ${v === listing.condition ? 'selected' : ''}>${l}</option>`).join('')}
        </select></div>
        <div class="field" id="edPriceField" ${listing.listingType === 'sale' ? '' : 'hidden'}><label for="edPrice">Price (AFN)</label><input class="input" id="edPrice" type="number" min="0" value="${listing.price ?? ''}" /></div>
        <div class="field" style="grid-column:1/-1"><label for="edDesc">Description</label><textarea class="textarea" id="edDesc" maxlength="2000">${esc(listing.description)}</textarea></div>
      </div>
      <div class="form-error" id="edErr" hidden style="margin-bottom:14px"></div>
      <div style="display:flex;gap:10px;justify-content:flex-end"><button class="btn btn-outline" id="edCancel">Cancel</button><button class="btn btn-primary" id="edSave">${icon('check')}Save changes</button></div>`,
    mount(el, close) {
      const typeSel = el.querySelector('#edType');
      typeSel.addEventListener('change', () => { el.querySelector('#edPriceField').hidden = typeSel.value !== 'sale'; });
      el.querySelector('#edCancel').addEventListener('click', close);
      el.querySelector('#edSave').addEventListener('click', async () => {
        const errEl = el.querySelector('#edErr');
        errEl.hidden = true;
        try {
          await api.patch(`/api/listings/${listing.id}`, {
            title: el.querySelector('#edTitle').value,
            category: el.querySelector('#edCat').value,
            listingType: typeSel.value,
            condition: el.querySelector('#edCond').value,
            price: Number(el.querySelector('#edPrice').value) || 0,
            description: el.querySelector('#edDesc').value,
          });
          close();
          toast('Listing updated.');
          onDone();
        } catch (err) {
          errEl.textContent = err.message;
          errEl.hidden = false;
        }
      });
    },
  });
}

export default async function listing(root, ctx) {
  const id = Number(ctx.params.id);
  root.innerHTML = `<section class="section" style="padding-top:36px"><div class="container"><div class="skeleton" style="height:420px"></div></div></section>`;

  let data;
  try {
    data = await api.get(`/api/listings/${id}`);
  } catch (err) {
    root.innerHTML = `<section class="section"><div class="container"><div class="empty">
      <div class="e-ic">${icon('search')}</div><h3>Listing not found</h3><p>${esc(err.message)}</p>
      <a class="btn btn-primary" href="#/discover">Back to discover</a></div></div></section>`;
    return;
  }

  const { listing, analysis: rawAnalysis, similar } = data;
  const analysis = rawAnalysis ? {
    ...rawAnalysis,
    category: listing.category,
    categoryName: rawAnalysis.categoryName || listing.categoryName,
    featuresSeen: rawAnalysis.featuresSeen || {},
    estimate: rawAnalysis.estimate || (rawAnalysis.weightKg
      ? {
          weightKg: rawAnalysis.weightKg,
          co2Kg: rawAnalysis.co2Kg,
          assumptions: 'Weight and CO₂e are estimates recorded when this item was scanned — not a verified measurement.',
        }
      : null),
  } : null;
  const me = store.user;
  const isOwner = me && me.id === listing.owner.id;
  const favOn = store.favorites.has(listing.id);
  const img = safeUrl(listing.imageUrl);
  const ownerName = listing.owner.orgName || listing.owner.name;
  const saved = favOn;

  let matches = [];
  try { matches = (await api.get(`/api/listings/${id}/matches`)).matches || []; } catch { /* optional */ }

  let priceHtml;
  if (listing.listingType === 'sale') priceHtml = `<div class="detail-price">${fmtNum(listing.price)} <small>AFN</small></div>`;
  else if (listing.listingType === 'donation') priceHtml = `<div class="detail-price free">Free to a good home</div>`;
  else if (listing.listingType === 'exchange') priceHtml = `<div class="detail-price">Open to exchange</div>`;
  else if (listing.listingType === 'repair') priceHtml = `<div class="detail-price">Offered for repair &amp; reuse</div>`;
  else priceHtml = `<div class="detail-price">Offered for recycling</div>`;

  const completedBanner = listing.status === 'completed'
    ? `<div class="ai-banner" style="margin-top:16px;background:var(--mint-2);border-color:#bfe3d1">${icon('checkCircle')}<span><strong>This item found its second life.</strong> The reuse has been recorded in the community impact tracker${isOwner ? ' and in your personal impact.' : '.'}</span></div>`
    : '';

  const primaryAction = isOwner
    ? ''
    : `<button class="btn btn-primary btn-lg" id="msgOwnerBtn">${icon('chat')}Message owner</button>`;

  const ownerActions = isOwner
    ? `<div class="detail-actions" style="padding-top:6px;border-top:1px solid var(--line-2)">
        ${listing.status !== 'completed' && listing.status !== 'removed' ? `<button class="btn btn-primary" id="completeBtn">${icon('checkCircle')}Mark as reused</button>` : ''}
        <button class="btn btn-outline" id="editBtn">${icon('settings')}Edit</button>
        <button class="btn btn-danger" id="removeBtn">${icon('trash')}Remove</button>
      </div>`
    : `<button class="btn-icon" id="reportBtn" title="Report this listing" aria-label="Report this listing">${icon('alert')}</button>`;

  root.innerHTML = `
  <section class="section" style="padding-top:34px;padding-bottom:56px">
    <div class="container">
      <a class="btn-link" href="#/discover" style="margin-bottom:24px">${icon('arrowLeft')}Back to discover</a>

      <div class="detail-grid" style="margin-top:18px">
        <div>
          <div class="detail-media" data-tilt="2">
            ${img ? `<img src="${esc(img)}" alt="${esc(listing.title)}" />` : art(listing.category, { label: listing.categoryName })}
          </div>
          <div class="feature-chips" style="margin-top:16px">
            ${typeBadge(listing.listingType)}
            <span class="tag">${icon('spark')}${esc(listing.conditionLabel)}</span>
            <span class="tag">${icon('grid')}${esc(listing.categoryName)}</span>
            ${statusBadge(listing.status)}
          </div>
          ${completedBanner}
        </div>

        <div class="detail-main">
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">
            ${statusBadge(listing.status)}
            ${listing.aiLabel ? `<span class="badge badge-outline">${icon('sparkles')}AI assisted · ${Math.round((listing.aiConfidence || 0) * 100)}%</span>` : ''}
          </div>
          <h1>${esc(listing.title)}</h1>
          ${priceHtml}
          <p class="detail-desc">${esc(listing.description)}</p>

          <div class="owner-box">
            ${avatarHtml(ownerName, 'avatar-lg')}
            <div class="ob-info">
              <div class="ob-name">${esc(ownerName)} ${verifiedMark(listing.owner.verified)}</div>
              <div class="ob-sub">${roleLabel(listing.owner.role)} · ${esc(listing.owner.district || listing.city || 'Herat')}</div>
            </div>
            <span class="badge badge-outline">${icon('pin')}${esc(listing.district || listing.city)}</span>
          </div>

          <div class="detail-facts">
            <div class="fact">${icon('layers')}<div><span>Condition</span><b>${esc(listing.conditionLabel)}</b></div></div>
            <div class="fact">${icon('tag')}<div><span>Listing type</span><b>${esc(listing.listingTypeLabel)}</b></div></div>
            <div class="fact">${icon('pin')}<div><span>Location</span><b>${esc(listing.district || listing.city)}, ${esc(listing.city)}</b></div></div>
            <div class="fact">${icon('clock')}<div><span>Posted</span><b>${esc(dateLabel(listing.createdAt))}</b></div></div>
            <div class="fact">${icon('eye')}<div><span>Views</span><b>${fmtNum(listing.views)}</b></div></div>
            <div class="fact">${icon('heart')}<div><span>Saved by</span><b>${fmtNum(listing.favoriteCount)} member${listing.favoriteCount === 1 ? '' : 's'}</b></div></div>
          </div>

          <div class="detail-actions">
            ${primaryAction}
            <button class="btn btn-outline" id="favBtn" aria-pressed="${saved}">${icon('heart')}<span id="favLabel">${saved ? 'Saved' : 'Save item'}</span></button>
            ${ownerActions}
          </div>
          <p class="footnote" style="margin-top:4px">${icon('shield')} For everyone's safety, exact home addresses are never shown publicly. Arrange handovers in a public place or through a verified organization.</p>
        </div>
      </div>

      <div class="detail-grid" style="margin-top:40px">
        <div>${analysis ? analysisBlock(analysis) : `<div class="panel"><div class="panel-head"><h3>${icon('sparkles')}AI analysis</h3></div><p class="muted" style="font-size:14.5px">This listing was not scanned with the AI Resource Scanner. The owner described it directly.</p></div>`}</div>
        <div>
          <div class="panel">
            <div class="panel-head">
              <h3>${icon('spark')}Smart matches</h3>
              <span class="badge badge-outline">${matches.length} open request${matches.length === 1 ? '' : 's'}</span>
            </div>
            ${matches.length
              ? matches.map((m) => `<div class="match-row">
                  ${matchScoreRing(m.score, true)}
                  <div class="match-info">
                    <h4>${esc(m.request.title)}</h4>
                    <p>${esc(m.request.description)}</p>
                    <div class="match-reasons">${m.reasons.map((r) => `<span class="tag">${esc(r)}</span>`).join('')}</div>
                  </div>
                  ${isOwner ? `<button class="btn btn-soft btn-sm" data-offer="${m.request.requester.id}" data-name="${esc(m.request.requester.orgName || m.request.requester.name)}" data-req="${esc(m.request.title)}">${icon('gift')}Offer</button>` : ''}
                </div>`).join('')
              : `<p class="muted" style="font-size:14.5px">No open requests match this item right now. It is still visible to everyone browsing Discover.</p>`}
            <p class="footnote">Match score combines category, district, urgency, condition and listing type. ${isOwner ? 'Offer a matched request to send the requester a message.' : ''}</p>
          </div>
        </div>
      </div>

      ${similar.length ? `<div style="margin-top:56px">
        <div class="section-head" style="margin-bottom:24px"><div><span class="eyebrow">You may also like</span><h2 class="h3" style="margin-top:10px">More resources nearby</h2></div></div>
        <div class="res-grid">${similar.map((l) => listingCard(l)).join('')}</div>
      </div>` : ''}
    </div>
  </section>`;

  bindTilt(root);
  initMotion(root);

  const favBtn = root.querySelector('#favBtn');
  favBtn?.addEventListener('click', async () => {
    if (!store.user) { toast('Please log in to save items.', 'error'); ctx.go('/login'); return; }
    const res = await api.post(`/api/listings/${id}/favorite`);
    if (res.favorited) store.favorites.add(id); else store.favorites.delete(id);
    favBtn.classList.toggle('is-on', res.favorited);
    root.querySelector('#favLabel').textContent = res.favorited ? 'Saved' : 'Save item';
    toast(res.favorited ? 'Saved to your favorites.' : 'Removed from favorites.');
  });

  root.querySelector('#msgOwnerBtn')?.addEventListener('click', () => {
    if (!store.user) { toast('Please log in to message the owner.', 'error'); ctx.go('/login'); return; }
    openMessageModal({
      ctx, listingId: id, listingTitle: listing.title, toName: ownerName,
      prefill: `Salam! I saw your listing “${listing.title}” on RE:SOURCE and I'm interested. Is it still available?`,
    });
  });

  root.querySelectorAll('[data-offer]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openMessageModal({
        ctx, listingId: id, listingTitle: listing.title,
        toUserId: Number(btn.dataset.offer), toName: btn.dataset.name,
        prefill: `Salam! I saw your request “${btn.dataset.req}” on RE:SOURCE. I have “${listing.title}” available on RE:SOURCE and would like to offer it.`,
      });
    });
  });

  root.querySelector('#completeBtn')?.addEventListener('click', async () => {
    const ok = await confirmDialog({
      title: 'Mark as reused?',
      message: `This records “${listing.title}” as ${listing.listingType === 'sale' ? 'sold' : listing.listingType === 'donation' ? 'donated' : listing.listingType === 'exchange' ? 'exchanged' : listing.listingType === 'recycle' ? 'recycled' : 'reused'}, adds the impact to the tracker and closes the listing.`,
      confirmLabel: 'Yes, mark as reused',
    });
    if (!ok) return;
    try {
      const res = await api.post(`/api/listings/${id}/complete`, {});
      toast(`Recorded: ${res.impact.weightKg} kg recovered, ${res.impact.co2Kg} kg CO₂e avoided.`);
      await refreshMe();
      ctx.rerender();
    } catch (err) { toast(err.message, 'error'); }
  });

  root.querySelector('#editBtn')?.addEventListener('click', () => openEditModal({ listing, onDone: () => ctx.rerender() }));

  root.querySelector('#removeBtn')?.addEventListener('click', async () => {
    const ok = await confirmDialog({ title: 'Remove this listing?', message: 'It will no longer appear in Discover. You can still see it under My listings.', confirmLabel: 'Remove listing', danger: true });
    if (!ok) return;
    try { await api.del(`/api/listings/${id}`); toast('Listing removed.'); ctx.go('/dashboard/listings'); }
    catch (err) { toast(err.message, 'error'); }
  });

  root.querySelector('#reportBtn')?.addEventListener('click', () => {
    if (!store.user) { toast('Please log in to report a listing.', 'error'); ctx.go('/login'); return; }
    openModal({
      title: 'Report this listing',
      sub: 'Tell us what is wrong and our moderators will review it.',
      body: `<div class="field" style="margin-bottom:18px"><label for="repReason">What is the problem?</label><textarea class="textarea" id="repReason" placeholder="e.g. misleading description, unsafe item, spam…"></textarea></div>
        <button class="btn btn-dark btn-block" id="repSend">${icon('send')}Send report</button>`,
      mount(el, close) {
        el.querySelector('#repSend').addEventListener('click', async () => {
          try {
            await api.post('/api/reports', { targetType: 'listing', targetId: id, reason: el.querySelector('#repReason').value });
            close(); toast('Thank you — the report was sent to moderators.');
          } catch (err) { toast(err.message, 'error'); }
        });
      },
    });
  });
}
