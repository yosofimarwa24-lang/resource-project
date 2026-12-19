import { api } from '../api.js';
import { icon, esc, toast, initMotion } from '../ui.js';

const EXAMPLES = ['Old wooden table', 'Broken bicycle', 'Worn jeans', 'Glass jars', 'Laptop that won\'t charge', 'Faded curtains', 'Baby stroller', 'Car tyres'];

const DIFF_CLASS = { easy: 'badge-donation', medium: 'badge-sale', advanced: 'badge-repair' };

export default async function secondLife(root, ctx) {
  const initial = (ctx.query.get('item') || '').slice(0, 300);
  root.innerHTML = `
  <section class="page-head" style="padding-bottom:46px">
    <div class="container">
      <span class="eyebrow">Second-Life Generator</span>
      <h1 class="h1">One person's clutter is another project.</h1>
      <p>Describe something you were about to throw away. The generator proposes creative, practical ways to transform it — with tools, time, step-by-step guidance and safety notes.</p>
    </div>
  </section>

  <section class="section" style="padding-top:40px">
    <div class="container">
      <div class="scan-layout">
        <div class="sl-prompt">
          <div class="panel-head"><h3>${icon('lightbulb')}What do you have?</h3><span class="badge badge-outline">Free · no account</span></div>
          <div class="field">
            <label for="slPrompt">Describe the item</label>
            <textarea class="textarea" id="slPrompt" maxlength="400" placeholder="e.g. An old wooden table with one wobbly leg — or two wooden pallets from the market">${esc(initial)}</textarea>
            <span class="hint">Mention the material, size or what's broken if you know — it sharpens the ideas.</span>
          </div>
          <div class="field" style="margin-top:16px">
            <label for="slCond">Condition</label>
            <select class="select" id="slCond">
              <option value="good">Good — usable with small fixes</option>
              <option value="fair">Fair — visible wear or damage</option>
              <option value="poor">Poor — mostly broken or worn out</option>
              <option value="new">Like new — just no longer needed</option>
            </select>
          </div>
          <button class="btn btn-primary btn-lg btn-block" id="slGo" style="margin-top:20px">${icon('sparkles')}Generate second-life ideas</button>
          <div class="sl-examples">
            ${EXAMPLES.map((e) => `<button class="chip" data-example="${esc(e)}">${esc(e)}</button>`).join('')}
          </div>
          <div class="ai-banner" style="margin:22px 0 0">${icon('info')}<span>Ideas are creative starting points, not engineering advice. Check load, electrical and child-safety factors before building anything structural.</span></div>
        </div>

        <div id="slOut" aria-live="polite"></div>
      </div>
    </div>
  </section>`;

  const promptEl = root.querySelector('#slPrompt');
  const condEl = root.querySelector('#slCond');
  const goBtn = root.querySelector('#slGo');
  const out = root.querySelector('#slOut');

  function idle() {
    out.innerHTML = `<div class="panel" style="background:linear-gradient(180deg,var(--mint-2),var(--white))">
      <div class="panel-head"><h3>${icon('spark')}Ideas waiting for an item</h3></div>
      <div class="feature-list" style="margin:0">
        <div class="feature-item"><div class="fi-ic">${icon('wrench')}</div><div><strong>A table → a bookshelf or desk</strong><span>Cut down, re-fixed and refinished in an afternoon.</span></div></div>
        <div class="feature-item"><div class="fi-ic">${icon('recycle')}</div><div><strong>A worn shirt → market bags and cloths</strong><span>One shirt becomes one strong tote bag.</span></div></div>
        <div class="feature-item"><div class="fi-ic">${icon('leaf')}</div><div><strong>Glass jars → lanterns and storage</strong><span>Dry goods, seedlings, candles — glass never wears out.</span></div></div>
        <div class="feature-item"><div class="fi-ic">${icon('bicycle')}</div><div><strong>A bicycle → a cargo trike</strong><span>Or simply new tyres and a chain for a student.</span></div></div>
      </div>
      <p class="footnote" style="margin-top:18px">Pick an example on the left or describe your own item to begin.</p>
    </div>`;
  }

  function renderResult(r) {
    out.innerHTML = `<div class="result-reveal">
      <div class="panel" style="margin-bottom:18px">
        <div class="panel-head"><h3>${icon('sparkles')}${esc(r.itemLabel)}</h3><span class="badge">${esc(r.categoryName)}</span></div>
        <p class="small muted">${r.ideas.length} second-life ideas generated for a ${esc(r.conditionLabel.toLowerCase())} item of roughly ${esc(r.estimate.weightKg)} kg.</p>
      </div>
      <div class="sl-results">
        ${r.ideas.map((idea, i) => `<article class="panel idea" data-reveal style="--d:${i * 70}ms;padding:24px">
          <div class="idea-top" style="align-items:center;margin-bottom:10px">
            <h4 style="font-size:1.15rem;margin:0">${esc(idea.title)}</h4>
            <span class="badge ${DIFF_CLASS[idea.difficulty] || ''}">${esc(idea.difficulty)}</span>
          </div>
          <p>${esc(idea.desc)}</p>
          <div class="idea-meta">
            <span class="tag">${icon('clock')}${esc(idea.time)}</span>
            ${(idea.tools || []).map((t) => `<span class="tag">${icon('wrench')}${esc(t)}</span>`).join('')}
          </div>
          <ol class="idea-steps">${idea.steps.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
          ${idea.safety ? `<div class="safety" style="margin-top:14px">${icon('alert')}<span><strong>Safety:</strong> ${esc(idea.safety)}</span></div>` : ''}
        </article>`).join('')}
      </div>
      <div class="panel" style="margin-top:18px;background:var(--paper)">
        <p class="small muted" style="line-height:1.65">${esc(r.note)}</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px">
          <a class="btn btn-primary btn-sm" href="#/scan">${icon('camera')}Scan the item to list it</a>
          <button class="btn btn-outline btn-sm" id="slAgain">${icon('refresh')}Try another item</button>
        </div>
      </div>
    </div>`;
    initMotion(out);
    out.querySelector('#slAgain')?.addEventListener('click', () => { promptEl.focus(); promptEl.scrollIntoView({ behavior: 'smooth', block: 'center' }); });
    if (window.innerWidth < 900) out.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  async function generate() {
    const prompt = promptEl.value.trim();
    if (prompt.length < 3) { toast('Describe the item first — a few words is enough.', 'error'); promptEl.focus(); return; }
    goBtn.disabled = true;
    goBtn.innerHTML = '<span class="spinner"></span>Thinking up ideas…';
    out.innerHTML = `<div class="analysing">
      <div class="an-step on"><span class="dot"><i></i></span>Understanding the item…</div>
      <div class="an-step on"><span class="dot"><i></i></span>Sketching practical transformations…</div>
      <div class="an-step on"><span class="dot"><i></i></span>Checking tools, time and safety…</div>
    </div>`;
    try {
      const res = await api.post('/api/ai/second-life', { prompt, condition: condEl.value });
      renderResult(res.result);
    } catch (err) {
      toast(err.message, 'error');
      idle();
    } finally {
      goBtn.disabled = false;
      goBtn.innerHTML = `${icon('sparkles')}Generate second-life ideas`;
    }
  }

  goBtn.addEventListener('click', generate);
  root.querySelectorAll('[data-example]').forEach((b) => b.addEventListener('click', () => { promptEl.value = b.dataset.example; generate(); }));
  promptEl.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) generate(); });
  idle();
  if (initial) generate();
}
