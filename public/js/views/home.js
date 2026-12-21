import { icon } from '../ui.js';

const FUTURES = [
  {
    name: 'Donate',
    icon: 'gift',
    blurb: 'Give it free to a family, school or organization that needs it. Donations are the fastest-moving listings on the platform.',
    points: ['Free donation listing type', 'Shown to matching community needs first'],
  },
  {
    name: 'Exchange',
    icon: 'swap',
    blurb: 'Swap it for something you need more. Useful for workshops with surplus material and households changing size.',
    points: ['Open to any fair swap', 'Message to agree the details'],
  },
  {
    name: 'Set a Fair Price',
    icon: 'tag',
    blurb: 'Price it fairly by comparing similar second-hand items nearby, so it sells instead of sitting in storage.',
    points: ['Fair-price sale listings', 'Second-hand items kept out of landfill'],
  },
  {
    name: 'Repair',
    icon: 'wrench',
    blurb: 'Many "broken" things need a 30-minute fix. List it for repair, or pass it to a workshop that can restore it.',
    points: ['Repair and reuse listing type', 'Safety notes included with suggestions'],
  },
  {
    name: 'Repurpose',
    icon: 'lightbulb',
    blurb: 'Turn one thing into another — a table into a bookshelf, a shirt into market bags, jars into lanterns.',
    points: ['Second-Life Generator ideas', 'Tools, time and safety notes'],
  },
  {
    name: 'Recycle',
    icon: 'recycle',
    blurb: 'When reuse is not possible, route the material to a proper recycler instead of the street or a burn pit.',
    points: ['Recycling listing type', 'Connected to collection points'],
  },
];

export default async function home(root) {
  root.innerHTML = `
  <!-- ============ HERO ============ -->
  <section class="hero home-hero">
    <div class="home-hero-orb" aria-hidden="true">
      <div class="orb">
        <div class="orb-halo"></div>
        <div class="orb-ring"></div>
        <div class="orb-ring r2"></div>
        <div class="orb-core">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19c0-8 5-13 14-14 0 9-5 14-14 14z"/><path d="M5 19c2-5 5-8 10-10"/></svg>
        </div>
      </div>
    </div>
    <div class="container home-hero-inner">
      <div class="hero-eyebrow" data-reveal>Pilot in Herat, Afghanistan · built to scale globally</div>
      <h1 class="h1" data-reveal style="--d:80ms">One photo, <em><span class="grad-text">six possible futures</span></em> for your item.</h1>
      <p class="hero-lead" data-reveal style="--d:160ms">RE:SOURCE helps you choose the right future for your item. Snap one photo, compare six practical paths, and connect it with someone nearby who needs it.</p>
      <div class="hero-ctas" data-reveal style="--d:240ms">
        <a class="btn btn-primary btn-lg" href="#/scan">${icon('sparkles')}Scan an item</a>
        <a class="btn btn-ghost btn-lg" href="#/discover">${icon('grid')}Browse items</a>
      </div>
      <p class="hero-audience" data-reveal style="--d:300ms">${icon('users')}This is built for individuals, businesses, and organisations.</p>
      <div class="hero-futures" data-reveal style="--d:360ms" aria-label="Six possible futures">
        ${FUTURES.map((f) => `<div class="hero-future"><i>${icon(f.icon)}</i><span>${f.name}</span></div>`).join('')}
      </div>
    </div>
  </section>

  <!-- ============ SIX POSSIBLE FUTURES ============ -->
  <section class="section section-warm">
    <div class="container">
      <div class="section-head">
        <div>
          <span class="eyebrow" data-reveal>One photo, six possible futures</span>
          <h2 class="h2" data-reveal style="--d:70ms;margin-top:14px">What is the best next step for your item?</h2>
          <p class="lead" data-reveal style="--d:120ms;margin-top:14px">RE:SOURCE helps you choose the right future for your item — then connects it to the person or organization that needs it.</p>
        </div>
      </div>
      <div class="how-grid">
        ${FUTURES.map((f, i) => `
        <article class="how-card" data-reveal style="--d:${i * 60}ms">
          <div class="hc-ic">${icon(f.icon)}</div>
          <h3>${f.name}</h3>
          <p>${f.blurb}</p>
          <ul class="check-list">
            ${f.points.map((p) => `<li>${icon('check')}${p}</li>`).join('')}
          </ul>
        </article>`).join('')}
      </div>
    </div>
  </section>

  <!-- ============ HOW RE:SOURCE WORKS ============ -->
  <section class="section section-white">
    <div class="container">
      <div class="section-head">
        <div>
          <span class="eyebrow" data-reveal>How it works</span>
          <h2 class="h2" data-reveal style="--d:70ms;margin-top:14px">How RE:SOURCE Works</h2>
          <p class="lead" data-reveal style="--d:120ms;margin-top:14px">From one photo to a second life in four simple steps. No complicated forms and no account needed to scan — you stay in control at every step and can edit every detail before sharing.</p>
        </div>
        <a class="btn-link" href="#/scan" data-reveal>Start with a photo ${icon('arrow')}</a>
      </div>
      <div class="steps">
        <article class="step-card" data-reveal>
          <div class="step-n"><i>${icon('camera')}</i>STEP 01</div>
          <h3>Snap a photo</h3>
          <p>Point your phone at the thing you no longer need. Add a few words if you like — a name, material or age helps.</p>
        </article>
        <article class="step-card" data-reveal style="--d:80ms">
          <div class="step-n"><i>${icon('eye')}</i>STEP 02</div>
          <h3>See the options</h3>
          <p>RE:SOURCE reads the photo, names the item, estimates its condition and suggests practical second-life ideas with an impact estimate.</p>
        </article>
        <article class="step-card" data-reveal style="--d:160ms">
          <div class="step-n"><i>${icon('users')}</i>STEP 03</div>
          <h3>Choose and connect</h3>
          <p>Compare the six futures, pick what fits, then publish a listing or offer it to a nearby request. Smart matching highlights people who need it.</p>
        </article>
        <article class="step-card" data-reveal style="--d:240ms">
          <div class="step-n"><i>${icon('leaf')}</i>STEP 04</div>
          <h3>Track the impact</h3>
          <p>When the item is reused, its weight and avoided emissions are recorded — and shown in your impact report.</p>
        </article>
      </div>
    </div>
  </section>

  <!-- ============ BROWSE COMMUNITY ITEMS ============ -->
  <section class="section section-warm" style="padding-top:0;padding-bottom:64px">
    <div class="container">
      <div class="browse-band" data-reveal>
        <div>
          <span class="eyebrow">From the community</span>
          <h2 class="h2" style="margin-top:14px">See what is already looking for a second life.</h2>
          <p class="lead" style="margin-top:14px">Browse donations, exchanges, fair-price sales, repairable items and materials shared by people, businesses and organisations in Herat.</p>
        </div>
        <a class="btn btn-primary btn-lg" href="#/discover">Browse Community Items →</a>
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
          <a class="btn btn-ghost btn-lg" href="#/discover">${icon('grid')}Browse items</a>
        </div>
      </div>
    </div>
  </section>`;
}
