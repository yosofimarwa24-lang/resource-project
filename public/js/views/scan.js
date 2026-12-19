import { api, store } from '../api.js';
import { icon, esc, toast, initMotion, districtOptions, fmtNum } from '../ui.js';

const DRAFT_KEY = 'rs_scan_draft';

const TYPE_OPTIONS = [
  ['donation', 'Free donation', 'gift'],
  ['exchange', 'Exchange', 'swap'],
  ['sale', 'For sale', 'tag'],
  ['repair', 'Repair or reuse', 'wrench'],
  ['recycle', 'Recycling', 'recycle'],
];

const COND_LABEL = { new: 'Like new', good: 'Good', fair: 'Fair', poor: 'Needs repair' };
const ACTION_ICON = { repair: 'wrench', donate: 'gift', recycle: 'recycle' };
const ANALYSING_STEPS = [
  'Looking closely at your photo…',
  'Identifying the item and its condition…',
  'Writing three second-life ideas…',
  'Estimating waste and CO₂ saved…',
];

export default async function scan(root, ctx) {
  const S = {
    prepared: null,
    hint: '',
    analysis: null,
    analysing: false,
    configured: true,
  };

  try {
    const status = await api.get('/api/ai/status');
    S.configured = status?.configured !== false;
  } catch { /* status is optional — the analyze call reports real errors */ }

  const cats = store.categories;
  const catOptions = (selected) => cats.map((c) => `<option value="${esc(c.slug)}" ${c.slug === selected ? 'selected' : ''}>${esc(c.name)}</option>`).join('');

  root.innerHTML = `
  <section class="page-head" style="padding-bottom:46px">
    <div class="container">
      <span class="eyebrow">AI Resource Scanner</span>
      <h1 class="h1">Point. Scan. Reuse.</h1>
      <p>Upload or take a photo of something you no longer need. Our vision AI identifies the item and its condition, suggests three ways to give it a second life, and estimates the waste and CO₂ you save.</p>
    </div>
  </section>

  <section class="section" style="padding-top:40px">
    <div class="container">
      <div class="steps-indicator" id="stepIndicator">
        <span class="si is-active" data-step="1"><i>1</i>Add a photo</span>
        <span class="si-line"></span>
        <span class="si" data-step="2"><i>2</i>AI analysis</span>
        <span class="si-line"></span>
        <span class="si" data-step="3"><i>3</i>Publish or reuse</span>
      </div>

      <div class="scan-layout">
        <div>
          <div class="panel">
            <div class="panel-head"><h3>${icon('camera')}Add a photo</h3><span class="badge badge-outline">Step 1</span></div>

            <div class="dropzone" id="dropzone" tabindex="0" role="button" aria-label="Add a photo of your item">
              <div>
                <div class="dz-ic">${icon('camera')}</div>
                <h3>Add a photo of your item</h3>
                <p>Drag and drop a photo here, or choose how to add it. JPG, PNG or WebP up to 15 MB.</p>
                <div class="dz-actions">
                  <button type="button" class="btn btn-primary" id="uploadBtn">${icon('upload')}Upload a photo</button>
                  <button type="button" class="btn btn-outline" id="takePhotoBtn">${icon('camera')}Take a photo</button>
                </div>
                <div class="dz-hint">
                  <span class="tag">${icon('sparkles')}Analyzed by Google Gemini</span>
                  <span class="tag">${icon('check')}No account needed</span>
                </div>
              </div>
            </div>
            <input type="file" id="fileInput" accept="image/jpeg,image/png,image/webp,image/gif" hidden />
            <input type="file" id="cameraInput" accept="image/*" capture="environment" hidden />

            <div id="previewBox" hidden>
              <div class="preview-wrap">
                <img id="previewImg" alt="Your uploaded item" />
                <div class="corner"></div><div class="corner"></div><div class="corner"></div><div class="corner"></div>
                <div class="scanline" id="scanline" hidden></div>
              </div>
              <div class="preview-actions">
                <button type="button" class="btn btn-outline btn-sm" id="replaceBtn">${icon('upload')}Replace photo</button>
                <button type="button" class="btn btn-outline btn-sm" id="cameraBtn">${icon('camera')}Take a photo</button>
                <button type="button" class="btn btn-outline btn-sm" id="removeBtn">${icon('x')}Remove</button>
              </div>
            </div>

            <div class="form-grid" style="margin-top:22px">
              <div class="field">
                <label for="hint">Anything we should know? <span class="muted" style="font-weight:400">(optional)</span></label>
                <input class="input" id="hint" maxlength="200" placeholder="e.g. loose leg, won't charge, faded fabric" />
              </div>
              <div class="scan-error" id="uploadError" role="alert" hidden></div>
              <button type="button" class="btn btn-primary btn-lg btn-block" id="analyseBtn">${icon('sparkles')}Analyze Item</button>
              <p class="footnote" style="margin-top:-6px">${icon('sparkles')} Your photo is sent to Google Gemini vision AI for analysis. Results are estimates — review them before you publish.</p>
            </div>
          </div>
        </div>

        <div id="resultPanel" aria-live="polite"></div>
      </div>
    </div>
  </section>`;

  const $ = (sel) => root.querySelector(sel);
  const dropzone = $('#dropzone');
  const fileInput = $('#fileInput');
  const cameraInput = $('#cameraInput');
  const previewBox = $('#previewBox');
  const previewImg = $('#previewImg');
  const scanline = $('#scanline');
  const hintInput = $('#hint');
  const analyseBtn = $('#analyseBtn');
  const uploadError = $('#uploadError');
  const resultPanel = $('#resultPanel');
  let stepTimers = [];

  function setSteps(active, done = []) {
    root.querySelectorAll('#stepIndicator .si').forEach((el) => {
      const n = Number(el.dataset.step);
      el.classList.toggle('is-active', n === active);
      el.classList.toggle('is-done', done.includes(n) || n < active);
    });
  }

  function showUploadError(message) {
    uploadError.innerHTML = `${icon('alert')}<div><strong>Please check your photo</strong><p>${esc(message)}</p></div>`;
    uploadError.hidden = false;
  }

  function clearUploadError() {
    uploadError.hidden = true;
    uploadError.innerHTML = '';
  }

  function setBusy(busy) {
    analyseBtn.disabled = busy;
    analyseBtn.innerHTML = busy ? '<span class="spinner"></span>Analyzing…' : `${icon('sparkles')}Analyze Item`;
    root.querySelectorAll('#uploadBtn, #takePhotoBtn, #replaceBtn, #cameraBtn, #removeBtn').forEach((b) => { b.disabled = busy; });
  }

  function renderIdle() {
    const notice = S.configured ? '' : `<div class="scan-notice" role="status">${icon('info')}<span><strong>The AI scanner is not connected yet.</strong> Add <code>GEMINI_API_KEY</code> to the environment (the <code>.env</code> file in the project folder) and restart the app to switch on photo analysis.</span></div>`;
    resultPanel.innerHTML = `
      ${notice}
      <div class="panel" style="background:linear-gradient(180deg,var(--mint-2),var(--white))">
        <div class="panel-head"><h3>${icon('sparkles')}What you will get</h3></div>
        <div class="feature-list" style="margin:0">
          <div class="feature-item"><div class="fi-ic">${icon('eye')}</div><div><strong>Item name &amp; condition</strong><span>What the item is and an estimate of its condition from the photo.</span></div></div>
          <div class="feature-item"><div class="fi-ic">${icon('lightbulb')}</div><div><strong>3 creative second-life ideas</strong><span>Practical ways to repair, upcycle or repurpose this exact item.</span></div></div>
          <div class="feature-item"><div class="fi-ic">${icon('leaf')}</div><div><strong>Environmental impact</strong><span>Estimated kilograms of waste and CO₂ saved by reusing it.</span></div></div>
          <div class="feature-item"><div class="fi-ic">${icon('checkCircle')}</div><div><strong>Best next action</strong><span>Whether to keep and repurpose it, list it for free for neighbors, or recycle it.</span></div></div>
        </div>
        <div class="ai-banner" style="margin:22px 0 0">${icon('info')}<span>AI results are recommendations, not verified assessments. You review and correct everything before publishing.</span></div>
      </div>`;
  }

  function renderAnalysing() {
    setSteps(2);
    resultPanel.innerHTML = `
      <div class="analysing" id="analysingBox" role="status" aria-live="polite">
        <div class="an-head">
          <span class="an-spin" aria-hidden="true"></span>
          <div><strong>Analyzing your photo…</strong><span>Our vision AI is looking at the item. This usually takes a few seconds.</span></div>
        </div>
        ${ANALYSING_STEPS.map((s, i) => `<div class="an-step${i === 0 ? ' on' : ''}" data-an="${i}"><span class="dot"><i></i></span>${s}</div>`).join('')}
      </div>`;
  }

  function renderError(message) {
    resultPanel.innerHTML = `
      <div class="panel">
        <div class="panel-head"><h3>${icon('sparkles')}AI analysis</h3></div>
        <div class="scan-error" role="alert" style="margin-top:0">
          ${icon('alert')}
          <div>
            <strong>We couldn't analyze that photo</strong>
            <p>${esc(message)}</p>
            <button type="button" class="btn btn-dark btn-sm" id="retryBtn">${icon('refresh')}Try again</button>
          </div>
        </div>
      </div>`;
    resultPanel.querySelector('#retryBtn')?.addEventListener('click', () => runAnalysis());
  }

  function defaultTitle(analysis) {
    return analysis.itemLabel.slice(0, 120);
  }

  function defaultDescription(analysis) {
    return `${analysis.conditionHint}\n\nBest next step: ${analysis.nextAction.label} — ${analysis.nextAction.detail}`;
  }

  function suggestedType(analysis) {
    const t = analysis.nextAction?.type;
    if (t === 'repair') return 'repair';
    if (t === 'recycle') return 'recycle';
    return 'donation';
  }

  function renderResult({ scroll = true } = {}) {
    const a = S.analysis;
    if (!a) return;
    setSteps(3, [1, 2]);
    const confidence = Math.round((a.confidence || 0) * 100);
    const conditionOptions = Object.entries(COND_LABEL)
      .map(([v, l]) => `<option value="${v}" ${v === (a.condition || 'good') ? 'selected' : ''}>${l}</option>`).join('');
    const defaultType = suggestedType(a);
    const impact = a.impact || { wasteKg: a.estimate?.weightKg, co2Kg: a.estimate?.co2Kg };
    const actionIcon = ACTION_ICON[a.nextAction.type] || 'checkCircle';
    const ideas = a.reuseIdeas.map((idea, i) => `<div class="idea" data-reveal style="--d:${i * 60}ms">
        <div class="idea-top">
          <span class="idea-n" aria-hidden="true">${i + 1}</span>
          <div>
            <h4>${esc(idea.title)}</h4>
            <p>${esc(idea.desc)}</p>
            <div class="idea-meta">
              <span class="tag">${icon('chart')}${esc(idea.difficulty)}</span>
              <span class="tag">${icon('clock')}${esc(idea.time)}</span>
              ${(idea.tools || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}
            </div>
          </div>
        </div>
      </div>`).join('');
    const safety = (a.safety || []).length
      ? `<div class="safety" style="margin-top:18px">${icon('alert')}<div><strong style="display:block;margin-bottom:2px">Safety notes</strong><ul>${a.safety.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div></div>`
      : '';

    resultPanel.innerHTML = `
      <div class="result-reveal">
        <div class="panel">
          <div class="panel-head">
            <h3>${icon('sparkles')}AI analysis</h3>
            <span class="badge badge-outline">${esc(a.engine || 'Vision AI')}</span>
          </div>
          <div class="ai-banner">${icon('info')}<span>AI-generated recommendation — not a verified technical assessment. Review and correct anything that looks wrong.</span></div>

          <div class="ai-verdict">
            <span class="v-label">${esc(a.itemLabel)}</span>
            <span class="badge">${icon('shield')}${esc(a.conditionLabel || COND_LABEL[a.condition] || 'Good')}</span>
            <span class="conf"><span class="conf-bar"><i style="width:${confidence}%"></i></span>${confidence}% confidence</span>
          </div>
          <p class="condition-line">${icon('eye')}<span>${esc(a.conditionHint)}</span></p>
          <div class="feature-chips">
            <span class="tag">${icon('grid')}${esc(a.categoryName || 'Other')}</span>
            ${(a.materials || []).map((m) => `<span class="tag">${icon('layers')}${esc(m)}</span>`).join('')}
          </div>

          <div class="next-action">
            <div class="na-ic">${icon(actionIcon)}</div>
            <div>
              <span class="na-kicker">Best next action</span>
              <strong>${esc(a.nextAction.label)}</strong>
              <p>${esc(a.nextAction.detail)}</p>
            </div>
          </div>

          <h4 class="h4" style="margin-bottom:12px">3 creative second-life ideas</h4>
          <div class="idea-list">${ideas}</div>

          <h4 class="h4" style="margin:22px 0 12px">Environmental impact</h4>
          <div class="est-grid cols-2">
            <div class="est"><div class="e-n">${fmtNum(impact.wasteKg)}<small>kg</small></div><div class="e-l">Waste kept out of landfill</div></div>
            <div class="est"><div class="e-n">${fmtNum(impact.co2Kg)}<small>kg CO₂e</small></div><div class="e-l">Emissions avoided</div></div>
          </div>
          <p class="footnote">${esc(impact.note || 'Estimated from the item\'s likely weight and materials.')} These are AI estimates, not verified measurements.</p>

          ${safety}
        </div>

        <div class="panel publish-form">
          <div class="panel-head"><h3>${icon('upload')}Publish as a listing</h3><span class="badge badge-outline">Step 3</span></div>
          <p class="small muted" style="margin-bottom:18px">Review the AI-filled details below and change anything you like. ${store.user ? '' : 'You will be asked to log in when you publish.'}</p>
          <div class="form-grid">
            <div class="field">
              <label for="pubTitle">Listing title</label>
              <input class="input" id="pubTitle" maxlength="120" value="${esc(defaultTitle(a))}" />
            </div>
            <div class="form-grid two">
              <div class="field">
                <label for="pubCat">Category</label>
                <select class="select" id="pubCat">${catOptions(a.category)}</select>
              </div>
              <div class="field">
                <label for="pubCond">Condition</label>
                <select class="select" id="pubCond">${conditionOptions}</select>
              </div>
            </div>
            <div class="field">
              <span class="label">How do you want to offer it?</span>
              <div class="option-grid">
                ${TYPE_OPTIONS.map(([v, l, ic]) => `<label class="option"><input type="radio" name="pubType" value="${v}" ${v === defaultType ? 'checked' : ''} /><span class="opt-body">${icon(ic)}${l}</span></label>`).join('')}
              </div>
            </div>
            <div class="form-grid two">
              <div class="field" id="pubPriceField" ${defaultType === 'sale' ? '' : 'hidden'}>
                <label for="pubPrice">Price (AFN)</label>
                <input class="input" id="pubPrice" type="number" min="0" step="50" placeholder="e.g. 500" />
              </div>
              <div class="field">
                <label for="pubDistrict">District</label>
                <select class="select" id="pubDistrict">${districtOptions(store.user?.district || '')}</select>
              </div>
            </div>
            <div class="field">
              <label for="pubDesc">Description</label>
              <textarea class="textarea" id="pubDesc" maxlength="2000" placeholder="Add what a neighbor would want to know: size, age, what works, what needs fixing, how to collect.">${esc(defaultDescription(a))}</textarea>
            </div>
            <div class="form-error" id="pubErr" hidden></div>
            <button type="button" class="btn btn-primary btn-lg btn-block" id="publishBtn">${icon('checkCircle')}Publish listing</button>
            <div style="display:flex;gap:10px;justify-content:space-between;flex-wrap:wrap;margin-top:4px">
              <a class="btn-link" id="moreIdeasLink" href="#/second-life?item=${encodeURIComponent(S.hint || a.itemLabel)}">${icon('lightbulb')}More second-life ideas</a>
              <button type="button" class="btn-link" id="startOver" style="background:none;border:0;padding:0;cursor:pointer">${icon('refresh')}Start over</button>
            </div>
          </div>
        </div>
      </div>`;

    initMotion(resultPanel);

    resultPanel.querySelectorAll('input[name="pubType"]').forEach((r) => r.addEventListener('change', () => {
      $('#pubPriceField').hidden = r.value !== 'sale';
    }));
    $('#startOver').addEventListener('click', resetAll);
    $('#publishBtn').addEventListener('click', publish);
    if (scroll && window.innerWidth < 1100) resultPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function readPublishForm() {
    const typeEl = resultPanel.querySelector('input[name="pubType"]:checked');
    return {
      title: $('#pubTitle')?.value.trim() || '',
      category: $('#pubCat')?.value || S.analysis?.category || 'other',
      condition: $('#pubCond')?.value || S.analysis?.condition || 'good',
      listingType: typeEl?.value || 'donation',
      price: Number($('#pubPrice')?.value) || 0,
      district: $('#pubDistrict')?.value || '',
      description: $('#pubDesc')?.value.trim() || '',
    };
  }

  function saveDraft(form) {
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({
        prepared: S.prepared, hint: S.hint, analysis: S.analysis, form,
      }));
    } catch { /* storage full — ignore */ }
  }

  async function publish() {
    const btn = $('#publishBtn');
    const errEl = $('#pubErr');
    errEl.hidden = true;
    const form = readPublishForm();
    if (form.title.length < 4) { errEl.textContent = 'Please give your listing a clear title (at least 4 characters).'; errEl.hidden = false; return; }
    if (form.listingType === 'sale' && !form.price) { errEl.textContent = 'Please add a price for a sale listing.'; errEl.hidden = false; return; }
    if (!store.user) {
      saveDraft(form);
      toast('Log in to publish — your scan has been kept.', 'ok');
      ctx.go(`/login?next=${encodeURIComponent('/scan')}`);
      return;
    }
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>Publishing…';
    const a = S.analysis;
    try {
      const res = await api.post('/api/listings', {
        ...form,
        city: store.user.city || 'Herat',
        image: S.prepared?.dataUrl,
        ai: {
          itemLabel: a.itemLabel, category: a.category, confidence: a.confidence,
          summary: `${a.itemLabel} · ${a.conditionLabel || COND_LABEL[a.condition] || 'Good'}. ${a.nextAction.label}.`,
          materials: a.materials, conditionHint: a.conditionHint, reuseIdeas: a.reuseIdeas,
          safety: a.safety, nextAction: a.nextAction, estimate: a.estimate,
          engine: a.engine, featuresSeen: a.featuresSeen,
        },
      });
      sessionStorage.removeItem(DRAFT_KEY);
      toast('Your item is live. Thank you for giving it a second life!');
      ctx.go(`/listing/${res.listing.id}`);
    } catch (err) {
      if (err.status === 401) {
        saveDraft(form);
        ctx.go(`/login?next=${encodeURIComponent('/scan')}`);
        return;
      }
      errEl.textContent = err.message;
      errEl.hidden = false;
      btn.disabled = false;
      btn.innerHTML = `${icon('checkCircle')}Publish listing`;
    }
  }

  async function runAnalysis() {
    if (S.analysing) return;
    S.hint = hintInput.value.trim();
    if (!S.prepared) {
      showUploadError('Please add a photo first — upload one from your device or take a photo with your camera.');
      dropzone.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    clearUploadError();
    S.analysing = true;
    setBusy(true);
    scanline.hidden = false;
    renderAnalysing();

    stepTimers.forEach(clearTimeout);
    stepTimers = ANALYSING_STEPS.slice(1).map((_, i) => setTimeout(() => {
      resultPanel.querySelectorAll('.an-step').forEach((el) => {
        const n = Number(el.dataset.an);
        el.classList.toggle('done', n <= i);
        el.classList.toggle('on', n === i + 1);
      });
    }, (i + 1) * 2600));

    try {
      const res = await api.post('/api/ai/analyse', { image: S.prepared.dataUrl, hint: S.hint });
      if (!res?.analysis) throw new Error('The AI returned an unexpected answer. Please try again.');
      S.analysis = res.analysis;
      S.analysing = false;
      renderResult();
    } catch (err) {
      S.analysing = false;
      renderError(err?.message || 'Something went wrong while analyzing the photo. Please try again.');
    } finally {
      stepTimers.forEach(clearTimeout);
      stepTimers = [];
      scanline.hidden = true;
      setBusy(false);
    }
  }

  function renderPreview() {
    if (!S.prepared) {
      previewBox.hidden = true;
      dropzone.hidden = false;
      return;
    }
    dropzone.hidden = true;
    previewBox.hidden = false;
    previewImg.src = S.prepared.dataUrl;
  }

  async function handleFile(file) {
    if (!file || S.analysing) return;
    clearUploadError();
    try {
      const { prepareImage } = await import('../imaging.js');
      const prepared = await prepareImage(file);
      S.prepared = prepared;
      S.analysis = null;
      renderPreview();
      renderIdle();
      setSteps(1);
      if (window.innerWidth < 1100) previewBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } catch (err) {
      showUploadError(err.message || 'That photo could not be opened. Please try another one.');
    }
  }

  function resetAll() {
    if (S.analysing) return;
    S.prepared = null;
    S.analysis = null;
    S.hint = '';
    hintInput.value = '';
    clearUploadError();
    renderPreview();
    renderIdle();
    setSteps(1);
    dropzone.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  dropzone.addEventListener('click', (e) => {
    if (e.target.closest('button')) return;
    fileInput.click();
  });
  dropzone.addEventListener('keydown', (e) => {
    if (e.target !== dropzone) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fileInput.click(); }
  });
  $('#uploadBtn').addEventListener('click', (e) => { e.stopPropagation(); fileInput.click(); });
  $('#takePhotoBtn').addEventListener('click', (e) => { e.stopPropagation(); cameraInput.click(); });
  ['dragenter', 'dragover'].forEach((ev) => dropzone.addEventListener(ev, (e) => { e.preventDefault(); dropzone.classList.add('drag'); }));
  ['dragleave', 'drop'].forEach((ev) => dropzone.addEventListener(ev, (e) => { e.preventDefault(); dropzone.classList.remove('drag'); }));
  dropzone.addEventListener('drop', (e) => handleFile(e.dataTransfer?.files?.[0]));
  fileInput.addEventListener('change', () => { const file = fileInput.files[0]; fileInput.value = ''; handleFile(file); });
  cameraInput.addEventListener('change', () => { const file = cameraInput.files[0]; cameraInput.value = ''; handleFile(file); });
  $('#replaceBtn').addEventListener('click', () => fileInput.click());
  $('#cameraBtn').addEventListener('click', () => cameraInput.click());
  $('#removeBtn').addEventListener('click', resetAll);
  hintInput.addEventListener('input', () => { S.hint = hintInput.value; });
  analyseBtn.addEventListener('click', runAnalysis);
  renderIdle();

  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (raw) {
      const d = JSON.parse(raw);
      if (d?.prepared?.dataUrl && d?.analysis?.impact && Array.isArray(d.analysis?.reuseIdeas) && d.analysis?.nextAction) {
        S.prepared = d.prepared;
        S.hint = d.hint || '';
        S.analysis = d.analysis;
        hintInput.value = S.hint;
        renderPreview();
        renderResult({ scroll: false });
        if (d.form) {
          if ($('#pubTitle')) $('#pubTitle').value = d.form.title || $('#pubTitle').value;
          if ($('#pubCat')) $('#pubCat').value = d.form.category || 'other';
          if ($('#pubCond')) $('#pubCond').value = d.form.condition || $('#pubCond').value;
          if ($('#pubDesc')) $('#pubDesc').value = d.form.description || '';
          if ($('#pubDistrict')) $('#pubDistrict').value = d.form.district || '';
          const radio = resultPanel.querySelector(`input[name="pubType"][value="${d.form.listingType}"]`);
          if (radio) { radio.checked = true; $('#pubPriceField').hidden = radio.value !== 'sale'; }
          if ($('#pubPrice')) $('#pubPrice').value = d.form.price || '';
        }
        toast('Welcome back — your scan is still here. Review it and publish when ready.');
      } else {
        sessionStorage.removeItem(DRAFT_KEY);
      }
    }
  } catch { /* ignore corrupt draft */ }
}
