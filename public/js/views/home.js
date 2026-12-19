import { api, store } from '../api.js';
import { icon, esc, art, fmtNum, fmtMonth } from '../ui.js';
import { listingCard, requestCard } from '../components.js';

export default async function home(root, ctx) {
  const [impact, listingsRes, requestsRes] = await Promise.all([
    api.get('/api/impact'),
    api.get('/api/listings?limit=6&sort=recent'),
    api.get('/api/requests?limit=3'),
  ]);
  store.impact = impact;

  const t = impact.totals;
  const monthly = impact.monthly || [];
  const maxKg = Math.max(1, ...monthly.map((m) => m.kg));
  const bars = monthly.map((m) => `
    <div class="bar-col">
      <div class="bar" style="height:${Math.max(6, Math.round((m.kg / maxKg) * 100))}%"><span>${fmtNum(m.kg)} kg</span></div>
      <span class="bar-lbl">${esc(fmtMonth(m.month))}</span>
    </div>`).join('');

  root.innerHTML = `
  <!-- ============ HERO ============ -->
  <section class="hero">
    <div class="container hero-grid">
      <div class="hero-copy">
        <div class="hero-eyebrow" data-reveal><b>AI</b> Pilot in Herat, Afghanistan · built to scale globally</div>
        <h1 class="h1" data-reveal style="--d:80ms">A second life <em>for <span class="grad-text">everything.</span></em></h1>
        <p class="hero-lead" data-reveal style="--d:160ms">Snap a photo of something you no longer need. RE:SOURCE's AI tells you whether to repair it, donate it, exchange it, sell it or recycle it — and connects it to someone who needs it.</p>
        <div class="hero-ctas" data-reveal style="--d:240ms">
          <a class="btn btn-primary btn-lg" href="#/scan">${icon('sparkles')}Scan an item</a>
          <a class="btn btn-ghost btn-lg" href="#/discover">${icon('grid')}Browse resources</a>
        </div>
        <div class="hero-trust" data-reveal style="--d:320ms">
          <span>${icon('check')}No account needed to scan</span>
          <span>${icon('check')}Powered by Google Gemini vision AI</span>
          <span>${icon('check')}Every reuse tracked</span>
        </div>
      </div>

      <div class="hero-stage" data-parallax aria-hidden="true">
        <div class="stage-inner">
          <div class="stage-glow"></div>
          <div class="orb">
            <div class="orb-halo"></div>
            <div class="orb-ring"></div>
            <div class="orb-ring r2"></div>
            <div class="orb-core">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19c0-8 5-13 14-14 0 9-5 14-14 14z"/><path d="M5 19c2-5 5-8 10-10"/></svg>
            </div>
          </div>

          <div class="float-card fc-ai">
            <div class="fc-top">
              <span class="badge badge-dark">${icon('sparkles')}AI Analysis</span>
              <span class="tiny" style="color:#9fc0b2">2.1s</span>
            </div>
            <div class="fc-title">Wooden dining table</div>
            <div class="fc-sub">Repairable joint · solid oak</div>
            <div class="fc-conf"><span class="fc-bar"><i></i></span><span class="tiny" style="color:#bfe8d4">91%</span></div>
          </div>

          <div class="float-card fc-match">
            <div class="score-ring"><b>92</b></div>
            <div>
              <div class="t1">Smart match</div>
              <div class="t2">Herat Community Aid</div>
              <div class="t3">Same district · urgent need</div>
            </div>
          </div>

          <div class="float-card fc-listing">
            <div class="fc-art">${art('furniture', { small: true })}</div>
            <div class="fc-body">
              <div class="fc-name">Oak dining table</div>
              <div class="fc-row">
                <span class="badge badge-repair">${icon('wrench')}Repair or reuse</span>
                <span class="fc-place">${icon('pin')}District 2</span>
              </div>
            </div>
          </div>

          <div class="float-card fc-impact">
            <div class="num">${fmtNum(t.kgRecovered)} kg</div>
            <div class="lbl">recovered so far</div>
            <div class="fc-spark"><i style="height:35%"></i><i style="height:55%"></i><i style="height:45%"></i><i style="height:70%"></i><i style="height:85%"></i><i style="height:100%"></i></div>
          </div>
        </div>
      </div>
    </div>

    <div class="hero-stats">
      <div class="container hero-stats-inner">
        <div class="hstat"><div class="num"><span data-count="${t.itemsReused}">0</span></div><div class="lbl">Items given a second life</div></div>
        <div class="hstat"><div class="num"><span data-count="${t.kgRecovered}">0</span><small>kg</small></div><div class="lbl">Material kept in use</div></div>
        <div class="hstat"><div class="num"><span data-count="${t.co2Avoided}">0</span><small>kg CO₂e</small></div><div class="lbl">Estimated emissions avoided</div></div>
        <div class="hstat"><div class="num"><span data-count="${impact.counts.members}">0</span></div><div class="lbl">Members in the Herat pilot</div></div>
      </div>
    </div>
  </section>

  <!-- ============ HOW IT WORKS ============ -->
  <section class="section section-warm">
    <div class="container">
      <div class="section-head">
        <div>
          <span class="eyebrow" data-reveal>How the loop works</span>
          <h2 class="h2" data-reveal style="--d:80ms">From clutter to a second life in four steps.</h2>
        </div>
        <a class="btn-link" href="#/how" data-reveal>See the full guide ${icon('arrow')}</a>
      </div>
      <div class="steps">
        <article class="step-card" data-reveal>
          <div class="step-n"><i>${icon('camera')}</i>STEP 01</div>
          <h3>Snap a photo</h3>
          <p>Point your phone at the thing you no longer use. Add a few words if you like — a name, material or age helps.</p>
        </article>
        <article class="step-card" data-reveal style="--d:100ms">
          <div class="step-n"><i>${icon('sparkles')}</i>STEP 02</div>
          <h3>AI reads the item</h3>
          <p>The photo is analysed by vision AI into the item, its condition, three second-life ideas and an impact estimate.</p>
        </article>
        <article class="step-card" data-reveal style="--d:200ms">
          <div class="step-n"><i>${icon('spark')}</i>STEP 03</div>
          <h3>Get matched</h3>
          <p>Smart matching pairs your item with open requests by category, district, urgency and condition.</p>
        </article>
        <article class="step-card" data-reveal style="--d:300ms">
          <div class="step-n"><i>${icon('leaf')}</i>STEP 04</div>
          <h3>Track the impact</h3>
          <p>When the item is reused, its weight and avoided emissions are recorded — and shown in your impact report.</p>
        </article>
      </div>
    </div>
  </section>

  <!-- ============ AI SCANNER SPLIT ============ -->
  <section class="section section-white">
    <div class="container split">
      <div>
        <span class="eyebrow" data-reveal>AI Resource Scanner</span>
        <h2 class="h2" data-reveal style="margin-top:14px;--d:70ms">Not sure what to do with it? The AI sees a second life.</h2>
        <p class="lead" style="margin-top:16px;--d:120ms" data-reveal>Upload one photo. RE:SOURCE identifies the item and its condition, suggests three practical ways to reuse or transform it, warns you about safety issues, and estimates the waste and CO₂ you save.</p>
        <div class="feature-list">
          <div class="feature-item" data-reveal><div class="fi-ic">${icon('eye')}</div><div><strong>Recognises the item</strong><span>Names what it is and estimates its condition from the photo — with a confidence score you can see.</span></div></div>
          <div class="feature-item" data-reveal style="--d:80ms"><div class="fi-ic">${icon('lightbulb')}</div><div><strong>Second-Life Generator</strong><span>An old table becomes a bookshelf, a desk or storage. A worn shirt becomes market bags. Always with safety notes.</span></div></div>
          <div class="feature-item" data-reveal style="--d:160ms"><div class="fi-ic">${icon('shield')}</div><div><strong>You stay in control</strong><span>AI output is a recommendation, not a verdict. Review it, correct it, then publish.</span></div></div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap" data-reveal>
          <a class="btn btn-primary" href="#/scan">${icon('upload')}Try the scanner</a>
          <a class="btn btn-outline" href="#/second-life">${icon('spark')}Second-Life Generator</a>
        </div>
      </div>
      <div class="split-media" data-reveal style="--d:120ms">
        <div class="scan-mock" data-tilt="4">
          <div class="sm-float">${icon('sparkles')} AI · 91% confident</div>
          <div class="sm-frame">
            ${art('furniture')}
            <div class="sm-corners"><i></i><i></i><i></i><i></i></div>
            <div class="sm-scanline"></div>
          </div>
          <div class="sm-result">
            <div>
              <div class="t1">Best next step</div>
              <div class="t2">Repair &amp; reuse locally</div>
              <div class="t3">Loose joint is a 30-minute fix · est. 18 kg · 43 kg CO₂e saved</div>
            </div>
            <span class="btn btn-primary btn-sm">${icon('wrench')}Repair</span>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- ============ FEATURED RESOURCES ============ -->
  <section class="section section-warm">
    <div class="container">
      <div class="section-head">
        <div>
          <span class="eyebrow" data-reveal>Available now in Herat</span>
          <h2 class="h2" data-reveal style="--d:80ms">Resources looking for their next owner.</h2>
        </div>
        <a class="btn-link" href="#/discover" data-reveal>Browse all ${listingsRes.total} items ${icon('arrow')}</a>
      </div>
      <div class="res-grid">
        ${listingsRes.items.map((l) => listingCard(l)).join('')}
      </div>
    </div>
  </section>

  <!-- ============ IMPACT BAND ============ -->
  <section class="section section-dark">
    <div class="container impact-band">
      <div>
        <span class="eyebrow" data-reveal>Measured impact</span>
        <h2 class="h2" data-reveal style="--d:70ms;margin-top:14px">Waste is only a resource in the wrong place.</h2>
        <p class="lead" style="margin-top:16px" data-reveal style="--d:120ms">Every completed donation, repair, exchange, sale or recycling handover is recorded. Verified measurements are kept separate from estimates, so the numbers stay honest.</p>
        <div class="impact-nums">
          <div class="inum" data-reveal><div class="n"><span data-count="${t.itemsReused}">0</span></div><div class="l">Items reused</div></div>
          <div class="inum" data-reveal style="--d:80ms"><div class="n"><span data-count="${t.donations}">0</span></div><div class="l">Free donations</div></div>
          <div class="inum" data-reveal style="--d:160ms"><div class="n"><span data-count="${t.kgRecovered}">0</span><small>kg</small></div><div class="l">Estimated weight recovered</div></div>
          <div class="inum" data-reveal style="--d:240ms"><div class="n"><span data-count="${t.co2Avoided}">0</span><small>kg</small></div><div class="l">Estimated CO₂e avoided</div></div>
        </div>
        <div style="margin-top:28px" data-reveal><a class="btn-link" href="#/impact">Explore the impact dashboard ${icon('arrow')}</a></div>
      </div>
      <div class="chart-card" data-reveal style="--d:120ms">
        <h4>Material recovered per month</h4>
        <div class="chart-sub">Kilograms recorded through completed reuse events · estimates</div>
        <div class="bars">${bars || '<p class="muted">No impact events yet.</p>'}</div>
        <div class="legend-note"><i></i>Weight estimated from category averages unless measured</div>
      </div>
    </div>
  </section>

  <!-- ============ COMMUNITY NEEDS ============ -->
  <section class="section section-warm">
    <div class="container">
      <div class="section-head">
        <div>
          <span class="eyebrow" data-reveal>Community needs</span>
          <h2 class="h2" data-reveal style="--d:80ms">Someone nearby is looking for what you have.</h2>
        </div>
        <a class="btn-link" href="#/community" data-reveal>Visit the community ${icon('arrow')}</a>
      </div>
      <div class="req-grid">
        ${requestsRes.items.map((r) => requestCard(r)).join('')}
      </div>
    </div>
  </section>

  <!-- ============ CTA ============ -->
  <section class="section section-warm" style="padding-top:0">
    <div class="container">
      <div class="cta-band" data-reveal>
        <span class="eyebrow" style="color:var(--emerald-300)">Start today</span>
        <h2 class="h2" style="margin-top:14px">Something in your home is waiting for its second life.</h2>
        <p>It takes one photo and less than a minute. No account needed to scan — and the item may be exactly what a neighbour is searching for.</p>
        <div class="cta-actions">
          <a class="btn btn-primary btn-lg" href="#/scan">${icon('sparkles')}Scan an item</a>
          <a class="btn btn-ghost btn-lg" href="#/discover">${icon('grid')}Explore resources</a>
        </div>
      </div>
    </div>
  </section>`;
}
