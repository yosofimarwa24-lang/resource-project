import { api, store } from '../api.js';
import { icon, esc, toast, openModal, initMotion, avatarHtml, timeAgo, districtOptions, fmtNum, safeUrl, art } from '../ui.js';
import { prepareImage } from '../imaging.js';
import { requestCard, verifiedMark, roleLabel } from '../components.js';
import { openMessageModal } from './listing.js';

const KIND_META = {
  story: ['Story', 'leaf'],
  initiative: ['Initiative', 'spark'],
  request: ['Request', 'gift'],
};

const SHARE_CONDITIONS = ['Like new', 'Good', 'Fair', 'Needs repair'];

function shareArtSlug(category) {
  const c = String(category || '').toLowerCase();
  if (/furniture|wood/.test(c)) return 'furniture';
  if (/cloth|textile|fabric/.test(c)) return 'textiles';
  if (/electron|phone|computer/.test(c)) return 'electronics';
  if (/appliance/.test(c)) return 'appliances';
  if (/kitchen|household|cook/.test(c)) return 'kitchenware';
  if (/glass|ceramic/.test(c)) return 'glass-ceramics';
  if (/book|paper|station/.test(c)) return 'books-paper';
  if (/metal/.test(c)) return 'metal';
  if (/bicycle|bike|transport/.test(c)) return 'bicycles';
  if (/toy|child|game/.test(c)) return 'toys';
  if (/shoe|bag/.test(c)) return 'shoes-bags';
  if (/building|construction|material/.test(c)) return 'construction';
  if (/packag/.test(c)) return 'packaging';
  if (/garden|outdoor|plant/.test(c)) return 'garden';
  return 'other';
}

function sharedItemCard(item, index = 0) {
  const image = safeUrl(item.imageUrl);
  return `<article class="res-card share-card" data-reveal style="--d:${Math.min(index, 6) * 55}ms">
    <div class="res-media">
      ${image ? `<img src="${esc(image)}" alt="${esc(item.title)}" loading="lazy" />` : art(shareArtSlug(item.category))}
      <div class="res-badges"><span class="badge badge-donation">${icon('gift')}Free to collect</span></div>
    </div>
    <div class="res-body">
      <div class="share-tags">
        <span class="tag">${esc(item.category)}</span>
        <span class="tag share-cond">${esc(item.condition)}</span>
      </div>
      <h3 class="res-title">${esc(item.title)}</h3>
      <p class="share-desc">${esc(item.description)}</p>
      <div class="res-foot">
        <span class="res-meta">${icon('pin')}${esc(item.location)}</span>
        <span class="res-meta">${timeAgo(item.createdAt)}</span>
      </div>
      ${item.contact ? `<div class="share-contact" title="${esc(item.contact)}">${icon('phone')}<span>${esc(item.contact)}</span></div>` : ''}
    </div>
  </article>`;
}

function openShareModal({ onShared }) {
  const cats = store.categories || [];
  openModal({
    title: 'Share an Item',
    sub: 'Give something you no longer need a second home. It will appear on the Community Resources board for everyone.',
    wide: true,
    body: `<form id="shareForm" class="form-grid">
        <div class="field">
          <label for="shTitle">Item title</label>
          <input class="input" id="shTitle" maxlength="120" required placeholder="e.g. Warm children's coats (ages 6–12)" autocomplete="off" />
        </div>
        <div class="form-grid two">
          <div class="field">
            <label for="shCategory">Category</label>
            <select class="select" id="shCategory" required>
              <option value="">Choose a category</option>
              ${cats.map((c) => `<option value="${esc(c.name)}">${esc(c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="field">
            <label for="shCondition">Condition</label>
            <select class="select" id="shCondition" required>
              <option value="">Choose condition</option>
              ${SHARE_CONDITIONS.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-grid two">
          <div class="field">
            <label for="shLocation">Location / district</label>
            <input class="input" id="shLocation" maxlength="100" required placeholder="e.g. District 4, Herat" autocomplete="off" />
          </div>
          <div class="field">
            <label for="shContact">Contact</label>
            <input class="input" id="shContact" maxlength="140" required placeholder="Phone, WhatsApp or email" autocomplete="off" />
          </div>
        </div>
        <div class="field">
          <label for="shDesc">Description</label>
          <textarea class="textarea" id="shDesc" maxlength="1200" required placeholder="What is it, what condition is it in, and who could use it?"></textarea>
        </div>
        <div class="field">
          <span class="label">Photo <span class="muted" style="font-weight:400">(optional)</span></span>
          <input type="file" id="shPhoto" accept="image/jpeg,image/png,image/webp" hidden />
          <div class="share-photo-row">
            <button type="button" class="btn btn-outline btn-sm" id="shPhotoBtn">${icon('image')}Choose photo</button>
            <span class="small muted" id="shPhotoName">JPG, PNG or WebP · up to 15 MB</span>
          </div>
          <div class="share-preview" id="shPreview" hidden>
            <img id="shPreviewImg" alt="Selected item photo preview" />
            <button type="button" class="btn btn-soft btn-sm" id="shRemovePhoto">${icon('x')}Remove photo</button>
          </div>
        </div>
        <div class="form-error" id="shErr" hidden></div>
        <button class="btn btn-primary btn-block btn-lg" id="shSubmit" type="submit">${icon('gift')}Share item</button>
      </form>`,
    mount(el, close) {
      const form = el.querySelector('#shareForm');
      const errEl = el.querySelector('#shErr');
      const btn = el.querySelector('#shSubmit');
      const photoInput = el.querySelector('#shPhoto');
      const photoBtn = el.querySelector('#shPhotoBtn');
      const photoName = el.querySelector('#shPhotoName');
      const preview = el.querySelector('#shPreview');
      const previewImg = el.querySelector('#shPreviewImg');
      const removeBtn = el.querySelector('#shRemovePhoto');
      let imageUrl = null;
      let busy = false;

      const resetPhoto = () => {
        imageUrl = null;
        photoInput.value = '';
        preview.hidden = true;
        previewImg.removeAttribute('src');
        photoName.textContent = 'JPG, PNG or WebP · up to 15 MB';
      };

      photoBtn.addEventListener('click', () => photoInput.click());
      photoInput.addEventListener('change', async () => {
        const file = photoInput.files && photoInput.files[0];
        if (!file) return;
        errEl.hidden = true;
        photoName.textContent = 'Preparing photo…';
        try {
          const { dataUrl } = await prepareImage(file);
          imageUrl = dataUrl;
          previewImg.src = dataUrl;
          preview.hidden = false;
          photoName.textContent = 'Photo ready';
        } catch (err) {
          resetPhoto();
          errEl.textContent = err.message || 'That photo could not be added. Please try another one.';
          errEl.hidden = false;
        }
      });
      removeBtn.addEventListener('click', resetPhoto);

      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (busy) return;
        busy = true;
        errEl.hidden = true;
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span>Sharing…';
        try {
          const res = await api.post('/api/resources', {
            title: el.querySelector('#shTitle').value,
            category: el.querySelector('#shCategory').value,
            condition: el.querySelector('#shCondition').value,
            location: el.querySelector('#shLocation').value,
            description: el.querySelector('#shDesc').value,
            contact: el.querySelector('#shContact').value,
            imageUrl,
          });
          close();
          toast('Item shared! Neighbours can now see it on the board.');
          if (onShared) onShared(res.item);
        } catch (err) {
          busy = false;
          errEl.textContent = err.message || 'Something went wrong. Please try again.';
          errEl.hidden = false;
          btn.disabled = false;
          btn.innerHTML = `${icon('gift')}Share item`;
          errEl.scrollIntoView({ block: 'nearest' });
        }
      });
    },
  });
}

function openOfferModal({ ctx, requestId, requestTitle, requesterId, requesterName, onDone }) {
  if (!store.user) { toast('Please log in to offer an item.', 'error'); ctx.go('/login'); return; }
  api.get('/api/listings?owner=me&status=active&limit=60').then((res) => {
    const mine = res.items;
    if (!mine.length) {
      openModal({
        title: 'Offer an item',
        sub: `You do not have any active listings yet to offer for “${requestTitle}”.`,
        body: `<p class="muted" style="font-size:14.5px;line-height:1.6;margin-bottom:20px">Scan something you no longer need — the AI will help you describe it in under a minute.</p>
          <a class="btn btn-primary btn-block" href="#/scan" id="offerGoScan">${icon('sparkles')}Scan an item</a>`,
        mount(el, close) { el.querySelector('#offerGoScan').addEventListener('click', close); },
      });
      return;
    }
    openModal({
      title: `Offer an item to ${requesterName}`,
      sub: `Their request: ${requestTitle}`,
      body: `<div class="form-grid">
          <div class="field"><label for="offerSelect">Which of your listings fits?</label>
            <select class="select" id="offerSelect">${mine.map((l) => `<option value="${l.id}">${esc(l.title)}</option>`).join('')}</select>
          </div>
          <div class="field"><label for="offerMsg">Message</label>
            <textarea class="textarea" id="offerMsg" maxlength="2000">Salam! I saw your request “${requestTitle}” on RE:SOURCE. I have “${mine[0].title}” available — would it be useful for you?</textarea>
          </div>
        </div>
        <div class="form-error" id="offerErr" hidden style="margin-bottom:14px"></div>
        <button class="btn btn-primary btn-block btn-lg" id="offerSend">${icon('send')}Send offer</button>`,
      mount(el, close) {
        const sel = el.querySelector('#offerSelect');
        const msg = el.querySelector('#offerMsg');
        const errEl = el.querySelector('#offerErr');
        const btn = el.querySelector('#offerSend');
        sel.addEventListener('change', () => {
          const l = mine.find((x) => x.id === Number(sel.value));
          msg.value = `Salam! I saw your request “${requestTitle}” on RE:SOURCE. I have “${l.title}” available — would it be useful for you?`;
        });
        btn.addEventListener('click', async () => {
          errEl.hidden = true;
          btn.disabled = true;
          btn.innerHTML = '<span class="spinner"></span>Sending…';
          try {
            const r = await api.post('/api/conversations', {
              listingId: Number(sel.value), toUserId: requesterId, body: msg.value.trim(),
            });
            close();
            toast('Offer sent. You can continue the conversation in Messages.');
            if (onDone) onDone();
            ctx.go(`/dashboard/messages?c=${r.conversation.id}`);
          } catch (err) {
            errEl.textContent = err.message; errEl.hidden = false;
            btn.disabled = false; btn.innerHTML = `${icon('send')}Send offer`;
          }
        });
      },
    });
  }).catch((err) => toast(err.message, 'error'));
}

export function openRequestModal({ ctx, onDone }) {
  if (!store.user) { toast('Please log in to post a request.', 'error'); ctx.go('/login'); return; }
  const cats = store.categories;
  openModal({
    title: 'Post a community request',
    sub: 'Tell the community what you or the people you serve need.',
    body: `<div class="form-grid">
        <div class="field"><label for="rqTitle">What do you need?</label><input class="input" id="rqTitle" maxlength="120" placeholder="e.g. Blankets for 20 families" /></div>
        <div class="form-grid two">
          <div class="field"><label for="rqCat">Category</label><select class="select" id="rqCat"><option value="">Any category</option>${cats.map((c) => `<option value="${esc(c.slug)}">${esc(c.name)}</option>`).join('')}</select></div>
          <div class="field"><label for="rqUrg">Urgency</label><select class="select" id="rqUrg"><option value="normal">Normal</option><option value="high">Urgent</option><option value="low">Low priority</option></select></div>
        </div>
        <div class="field"><label for="rqDist">District</label><select class="select" id="rqDist">${districtOptions(store.user?.district || '')}</select></div>
        <div class="field"><label for="rqDesc">Details</label><textarea class="textarea" id="rqDesc" maxlength="1200" placeholder="Quantity, sizes, who it helps, how donors can reach you…"></textarea></div>
      </div>
      <div class="form-error" id="rqErr" hidden style="margin-bottom:14px"></div>
      <button class="btn btn-primary btn-block btn-lg" id="rqSend">${icon('send')}Post request</button>`,
    mount(el, close) {
      const errEl = el.querySelector('#rqErr');
      const btn = el.querySelector('#rqSend');
      btn.addEventListener('click', async () => {
        errEl.hidden = true;
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span>Posting…';
        try {
          await api.post('/api/requests', {
            title: el.querySelector('#rqTitle').value,
            category: el.querySelector('#rqCat').value,
            urgency: el.querySelector('#rqUrg').value,
            district: el.querySelector('#rqDist').value,
            description: el.querySelector('#rqDesc').value,
          });
          close();
          toast('Request posted — smart matching will look for offers.');
          if (onDone) onDone();
        } catch (err) {
          errEl.textContent = err.message; errEl.hidden = false;
          btn.disabled = false; btn.innerHTML = `${icon('send')}Post request`;
        }
      });
    },
  });
}

export default async function community(root, ctx) {
  const user = store.user;
  let activeKind = 'all';
  let posts = [];
  let requests = [];

  root.innerHTML = `
  <section class="page-head" style="padding-bottom:44px">
    <div class="container">
      <span class="eyebrow">Community network</span>
      <h1 class="h1">Reuse is a team sport.</h1>
      <p>Stories from people giving things a second life, local initiatives you can join, and open requests from families, schools and charities across Herat.</p>
    </div>
  </section>

  <section class="section share-section">
    <div class="container">
      <div class="share-head">
        <div>
          <span class="eyebrow">Community Resources</span>
          <h2 class="h2">Share an item, give it a second home.</h2>
          <p class="lead">Free things offered by neighbours across Herat. See something you can use? Contact the person directly — or pass on something you no longer need.</p>
        </div>
        <button class="btn btn-primary btn-lg" id="shareItemBtn" type="button">${icon('plus')}Share an Item</button>
      </div>
      <div id="resourceFeed" class="res-grid cols-4 share-grid" aria-live="polite">
        ${Array.from({ length: 4 }, () => '<div class="skeleton" style="height:320px"></div>').join('')}
      </div>
    </div>
  </section>

  <section class="section" style="padding-top:40px">
    <div class="container two-col">
      <div>
        ${user ? `<div class="panel compose" style="margin-bottom:22px">
          <div class="panel-head"><h3>${icon('chat')}Share with the community</h3></div>
          <form id="postForm" class="form-grid">
            <div class="form-grid two">
              <div class="field"><label for="pTitle">Title</label><input class="input" id="pTitle" maxlength="140" placeholder="e.g. We repaired 8 chairs for the school" /></div>
              <div class="field"><label for="pKind">Post type</label><select class="select" id="pKind"><option value="story">Success story</option><option value="initiative">Initiative or event</option></select></div>
            </div>
            <div class="field"><label for="pBody">Your story</label><textarea class="textarea" id="pBody" maxlength="2000" placeholder="What did you reuse or repair? Who did it help? What did you learn?"></textarea></div>
            <div class="form-error" id="pErr" hidden></div>
            <div style="display:flex;justify-content:flex-end"><button class="btn btn-primary" id="pSend" type="submit">${icon('send')}Publish post</button></div>
          </form>
        </div>` : `<div class="ai-banner" style="margin-bottom:22px;background:var(--white);border-color:var(--line-2);color:var(--ink-2)">${icon('chat')}<span><a href="#/login?next=/community" style="color:var(--emerald-700);font-weight:600">Log in</a> to share a story, post an initiative or publish a request.</span></div>`}

        <div class="chip-row" id="kindTabs" style="margin-bottom:20px">
          <button class="chip is-active" data-kind="all">All posts</button>
          <button class="chip" data-kind="story">${icon('leaf')}Stories</button>
          <button class="chip" data-kind="initiative">${icon('spark')}Initiatives</button>
        </div>
        <div id="posts" class="sl-results"><div class="skeleton" style="height:180px"></div><div class="skeleton" style="height:180px"></div></div>
      </div>

      <aside class="sticky-side">
        <div class="panel">
          <div class="panel-head">
            <h3>${icon('gift')}Open community needs</h3>
            <button class="btn btn-soft btn-sm" id="newReqBtn">${icon('plus')}Request</button>
          </div>
          <div id="reqList" class="sl-results"><div class="skeleton" style="height:150px"></div></div>
        </div>
      </aside>
    </div>
  </section>`;

  const postsEl = root.querySelector('#posts');
  const reqEl = root.querySelector('#reqList');
  const resourceFeed = root.querySelector('#resourceFeed');
  let resources = [];

  function resourceSkeletons() {
    resourceFeed.innerHTML = Array.from({ length: 4 }, () => '<div class="skeleton" style="height:320px"></div>').join('');
  }

  function renderResources() {
    if (!resources.length) {
      resourceFeed.innerHTML = `<div class="empty share-empty">
        <div class="e-ic">${icon('gift')}</div>
        <h3>No items shared yet</h3>
        <p>Be the first neighbour to pass something on — it might be exactly what someone needs.</p>
        <button class="btn btn-primary" id="shareFirstBtn" type="button" style="margin-top:18px">${icon('plus')}Share an Item</button>
      </div>`;
      resourceFeed.querySelector('#shareFirstBtn')?.addEventListener('click', openShare);
      return;
    }
    resourceFeed.innerHTML = resources.map((item, i) => sharedItemCard(item, i)).join('');
    initMotion(resourceFeed);
  }

  function openShare() {
    openShareModal({
      onShared(item) {
        if (!item) return;
        resources = [item, ...resources.filter((x) => Number(x.id) !== Number(item.id))];
        renderResources();
      },
    });
  }

  async function loadResources() {
    try {
      const res = await api.get('/api/resources');
      resources = Array.isArray(res.items) ? res.items : [];
      renderResources();
    } catch (err) {
      resourceFeed.innerHTML = `<div class="empty share-empty">
        <div class="e-ic">${icon('alert')}</div>
        <h3>Community resources could not load</h3>
        <p>${esc(err.message || 'Please try again in a moment.')}</p>
        <button class="btn btn-soft btn-sm" id="retryResources" type="button" style="margin-top:16px">${icon('refresh')}Try again</button>
      </div>`;
      resourceFeed.querySelector('#retryResources')?.addEventListener('click', () => {
        resourceSkeletons();
        loadResources();
      });
    }
  }

  function renderPosts() {
    const list = activeKind === 'all' ? posts : posts.filter((p) => p.kind === activeKind);
    if (!list.length) {
      postsEl.innerHTML = `<div class="empty"><div class="e-ic">${icon('leaf')}</div><h3>Nothing here yet</h3><p>Be the first to share a reuse story with the community.</p></div>`;
      return;
    }
    postsEl.innerHTML = list.map((p, i) => {
      const [label, ic] = KIND_META[p.kind] || KIND_META.story;
      const name = p.author.orgName || p.author.name;
      return `<article class="post-card" data-reveal style="--d:${Math.min(i, 6) * 60}ms">
        <div class="post-head">
          ${avatarHtml(name)}
          <div style="flex:1;min-width:0">
            <div class="ph-name">${esc(name)} ${p.author.verified ? verifiedMark(true) : ''}</div>
            <div class="ph-meta">${roleLabel(p.author.role)} · ${timeAgo(p.createdAt)}</div>
          </div>
          <span class="badge badge-outline">${icon(ic)}${label}</span>
        </div>
        <h3>${esc(p.title)}</h3>
        <p>${esc(p.body)}</p>
      </article>`;
    }).join('');
    initMotion(postsEl);
  }

  function renderRequests() {
    if (!requests.length) {
      reqEl.innerHTML = `<div class="empty" style="padding:30px 16px"><div class="e-ic">${icon('gift')}</div><h3>No open requests</h3><p>Post the first request for your community.</p></div>`;
      return;
    }
    reqEl.innerHTML = requests.map((r) => `<div style="margin-bottom:14px">${requestCard(r)}</div>`).join('');
    initMotion(reqEl);
    reqEl.querySelectorAll('[data-offer-request]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const r = requests.find((x) => x.id === Number(btn.dataset.offerRequest));
        if (!r) return;
        openOfferModal({
          ctx,
          requestId: r.id,
          requestTitle: r.title,
          requesterId: r.requester.id,
          requesterName: r.requester.orgName || r.requester.name,
          onDone: loadRequests,
        });
      });
    });
  }

  async function loadRequests() {
    try {
      requests = (await api.get('/api/requests?limit=12')).items;
      renderRequests();
    } catch (err) { reqEl.innerHTML = `<p class="small muted">${esc(err.message)}</p>`; }
  }

  async function load() {
    try {
      const [p, r] = await Promise.all([api.get('/api/community'), api.get('/api/requests?limit=12')]);
      posts = p.items;
      requests = r.items;
      renderPosts();
      renderRequests();
    } catch (err) {
      postsEl.innerHTML = `<p class="small muted">${esc(err.message)}</p>`;
    }
  }

  root.querySelector('#kindTabs').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-kind]');
    if (!chip) return;
    activeKind = chip.dataset.kind;
    root.querySelectorAll('#kindTabs .chip').forEach((c) => c.classList.toggle('is-active', c === chip));
    renderPosts();
  });

  root.querySelector('#newReqBtn').addEventListener('click', () => {
    openRequestModal({ ctx, onDone: loadRequests });
  });

  root.querySelector('#shareItemBtn').addEventListener('click', openShare);

  const form = root.querySelector('#postForm');
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const errEl = root.querySelector('#pErr');
    const btn = root.querySelector('#pSend');
    errEl.hidden = true;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>Publishing…';
    try {
      await api.post('/api/community', {
        title: form.querySelector('#pTitle').value,
        kind: form.querySelector('#pKind').value,
        body: form.querySelector('#pBody').value,
      });
      form.reset();
      toast('Your post is live. Thank you for sharing!');
      await load();
    } catch (err) {
      errEl.textContent = err.message; errEl.hidden = false;
    } finally {
      btn.disabled = false;
      btn.innerHTML = `${icon('send')}Publish post`;
    }
  });

  await Promise.all([load(), loadResources()]);
}
