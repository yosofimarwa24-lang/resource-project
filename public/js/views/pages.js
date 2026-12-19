import { api } from '../api.js';
import { icon, esc, toast, initMotion } from '../ui.js';

/* ======================================================================
   HOW IT WORKS
   ====================================================================== */
export async function how(root, ctx) {
  const faqs = [
    ['Is RE:SOURCE free to use?', 'Yes. Scanning items, listing them as donations or exchanges, searching resources and messaging other members are free for individuals and community organizations. Paid options are planned for businesses that want premium AI features, featured listings and impact reporting.'],
    ['How accurate is the AI analysis?', 'The photo scanner sends your image to Google Gemini vision AI, which identifies the item, estimates its condition and suggests three second-life ideas. It shows a confidence score, and results are recommendations to help you decide — not a verified technical assessment. You can correct every field before publishing.'],
    ['Does the AI send my photo to an external service?', 'For photo scanning, yes: the image is sent to Google Gemini to generate the analysis. Photos are only saved on RE:SOURCE if you choose to publish a listing. The Second-Life Generator and smart matching run on the local RE:SOURCE engine.'],
    ['Where does RE:SOURCE operate?', 'The pilot is live in Herat, Afghanistan — Herat city districts and nearby districts such as Injil and Guzara. The platform is built to expand to other cities and countries: locations, categories and languages are data, not hard-coded.'],
    ['How do you keep exchanges safe?', 'Exact home addresses are never shown publicly. Handovers should happen in public places or through a verified organization. Organizations and businesses can be verified by moderators, and any member can report a listing, message or account.'],
    ['How is environmental impact calculated?', 'Each completed reuse records an estimated weight from the item category (or the AI estimate) and a CO₂e factor from published material averages. These are estimates and are labelled as such; verified measurements can be added when available.'],
    ['Can businesses and NGOs use it?', 'Yes. Businesses can register surplus inventory, donate or sell equipment and track reuse. Charitable organizations can publish verified profiles, post community needs and receive matched offers from donors.'],
  ];

  root.innerHTML = `
  <section class="page-head">
    <div class="container">
      <span class="eyebrow">How it works</span>
      <h1 class="h1">One photo. Six possible futures.</h1>
      <p>RE:SOURCE is not another marketplace. It is a decision tool: it helps you work out the best next step for an item, then connects that item to the person or organization that needs it.</p>
    </div>
  </section>

  <section class="section section-warm">
    <div class="container">
      <div class="section-head">
        <div>
          <span class="eyebrow" data-reveal>Six paths for every item</span>
          <h2 class="h2" data-reveal style="--d:70ms;margin-top:14px">The AI helps you choose the right one.</h2>
        </div>
      </div>
      <div class="how-grid">
        <article class="how-card" data-reveal><div class="hc-ic">${icon('gift')}</div><h3>Donate</h3><p>Give it free to a family, school or organization that needs it. Donations are the fastest-moving listings on the platform.</p><ul class="check-list"><li>${icon('check')}Free donation listing type</li><li>${icon('check')}Matched to open requests first</li></ul></article>
        <article class="how-card" data-reveal style="--d:70ms"><div class="hc-ic">${icon('swap')}</div><h3>Exchange</h3><p>Swap it for something you need more. Useful for workshops with surplus material and households changing size.</p><ul class="check-list"><li>${icon('check')}Open to any fair swap</li><li>${icon('check')}Message to agree the details</li></ul></article>
        <article class="how-card" data-reveal style="--d:140ms"><div class="hc-ic">${icon('tag')}</div><h3>Sell at a fair price</h3><p>Price it fairly by comparing similar second-hand items nearby, so it sells instead of sitting in storage.</p><ul class="check-list"><li>${icon('check')}Fair-price sale listings</li><li>${icon('check')}Second-hand out of landfill</li></ul></article>
        <article class="how-card" data-reveal style="--d:210ms"><div class="hc-ic">${icon('wrench')}</div><h3>Repair &amp; reuse</h3><p>Many "broken" things need a 30-minute fix. List it for repair, or find a workshop that can restore it.</p><ul class="check-list"><li>${icon('check')}Repair or reuse listing type</li><li>${icon('check')}Safety notes from the AI</li></ul></article>
        <article class="how-card" data-reveal style="--d:280ms"><div class="hc-ic">${icon('recycle')}</div><h3>Recycle</h3><p>When reuse is not possible, route the material to a proper recycler instead of the street or a burn pit.</p><ul class="check-list"><li>${icon('check')}Recycling listing type</li><li>${icon('check')}Connected to collection points</li></ul></article>
        <article class="how-card" data-reveal style="--d:350ms"><div class="hc-ic">${icon('lightbulb')}</div><h3>Transform it</h3><p>The Second-Life Generator turns one thing into another: a table into a bookshelf, a shirt into market bags, jars into lanterns.</p><ul class="check-list"><li>${icon('check')}Step-by-step guidance</li><li>${icon('check')}Tools, time and safety</li></ul></article>
      </div>
    </div>
  </section>

  <section class="section section-white">
    <div class="container">
      <div class="section-head">
        <div>
          <span class="eyebrow" data-reveal>Built for three kinds of members</span>
          <h2 class="h2" data-reveal style="--d:70ms;margin-top:14px">Individuals, businesses and organizations.</h2>
        </div>
      </div>
      <div class="how-grid">
        <article class="how-card" data-reveal><div class="hc-ic">${icon('user')}</div><h3>Individuals</h3><p>Clear out what you no longer use and find what you need.</p><ul class="check-list">
          <li>${icon('check')}Upload items and get AI recommendations</li>
          <li>${icon('check')}Donate, exchange or sell locally</li>
          <li>${icon('check')}Post a request for what you need</li>
          <li>${icon('check')}Message other members safely</li>
          <li>${icon('check')}See your personal impact</li>
        </ul></article>
        <article class="how-card" data-reveal style="--d:80ms"><div class="hc-ic">${icon('briefcase')}</div><h3>Businesses</h3><p>Turn surplus into value and keep it out of waste.</p><ul class="check-list">
          <li>${icon('check')}Register surplus inventory and equipment</li>
          <li>${icon('check')}Donate or sell to nearby businesses</li>
          <li>${icon('check')}Find materials other workshops offer</li>
          <li>${icon('check')}Track reuse activity and impact</li>
          <li>${icon('check')}Earn a verified business profile</li>
        </ul></article>
        <article class="how-card" data-reveal style="--d:160ms"><div class="hc-ic">${icon('building')}</div><h3>Charitable organizations</h3><p>Turn community needs into matched donations.</p><ul class="check-list">
          <li>${icon('check')}Create a verified organization profile</li>
          <li>${icon('check')}Publish community needs as requests</li>
          <li>${icon('check')}Receive matched offers from donors</li>
          <li>${icon('check')}Coordinate distribution in one place</li>
          <li>${icon('check')}Report impact to supporters</li>
        </ul></article>
      </div>
    </div>
  </section>

  <section class="section section-warm">
    <div class="container" style="max-width:880px">
      <div class="section-head" style="margin-bottom:28px">
        <div>
          <span class="eyebrow" data-reveal>Questions</span>
          <h2 class="h2" data-reveal style="--d:70ms;margin-top:14px">Good to know before you start.</h2>
        </div>
      </div>
      <div class="faq">
        ${faqs.map(([q, a], i) => `<details ${i === 0 ? 'open' : ''} data-reveal style="--d:${i * 50}ms"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:34px;justify-content:center">
        <a class="btn btn-primary" href="#/scan">${icon('sparkles')}Try the scanner</a>
        <a class="btn btn-outline" href="#/contact">${icon('mail')}Ask us something else</a>
      </div>
    </div>
  </section>`;
  initMotion(root);
}

/* ======================================================================
   ABOUT
   ====================================================================== */
export async function about(root, ctx) {
  const phases = [
    ['Phase 1', 'Product design', 'Visual identity, user journeys, interface prototypes and database architecture.', 'Done'],
    ['Phase 2', 'Frontend development', 'Public pages, responsive layouts, user and organization dashboards, navigation and motion.', 'Done'],
    ['Phase 3', 'Backend development', 'Authentication, REST API, relational data model, listings, requests and messaging.', 'Done'],
    ['Phase 4', 'AI development', 'Vision AI item and condition recognition, second-life recommendations, smart matching and safety notes.', 'Done'],
    ['Phase 5', 'Platform integration', 'Messaging, location filters, impact tracking, reporting and moderation tools.', 'Done'],
    ['Phase 6', 'Pilot & launch', 'Functional and security testing, the Herat pilot, user feedback and iteration before expansion.', 'In progress'],
  ];

  root.innerHTML = `
  <section class="page-head">
    <div class="container">
      <span class="eyebrow">About RE:SOURCE</span>
      <h1 class="h1">An item that is no longer useful to one person may be valuable to someone else.</h1>
      <p>RE:SOURCE is an AI-powered platform designed to reduce resource waste by connecting people, businesses, repair workshops, recycling centres and charitable organizations. It starts in Herat, Afghanistan — and is built to grow into a global resource-sharing network.</p>
    </div>
  </section>

  <section class="section section-warm">
    <div class="container split">
      <div>
        <span class="eyebrow" data-reveal>The problem</span>
        <h2 class="h2" data-reveal style="--d:70ms;margin-top:14px">Waste and need live side by side.</h2>
        <p class="lead" style="margin-top:16px" data-reveal style="--d:120ms">Every day, millions of reusable items are thrown away while families cannot afford basic household goods, small businesses sit on unused equipment, and charities struggle to find the resources their communities need.</p>
        <p class="lead" style="margin-top:12px" data-reveal style="--d:160ms">Existing platforms focus on buying and selling. RE:SOURCE focuses on the decision that comes before: what is the best next life for this thing — repair, donate, exchange, sell, recycle or transform?</p>
      </div>
      <div class="split-media" data-reveal style="--d:100ms">
        <div class="value-grid" style="grid-template-columns:1fr 1fr">
          <div class="value-card"><div class="vc-n">01</div><h3>Reduce waste</h3><p>Keep usable materials in circulation and out of streets, yards and burn pits.</p></div>
          <div class="value-card"><div class="vc-n">02</div><h3>Connect people</h3><p>Match surplus items with real, expressed needs in the same city and district.</p></div>
          <div class="value-card"><div class="vc-n">03</div><h3>Use AI wisely</h3><p>Automate the hard part — recognising and recommending — while people stay in control.</p></div>
          <div class="value-card"><div class="vc-n">04</div><h3>Stay honest</h3><p>Label estimates as estimates, verify organizations, moderate listings and listen to reports.</p></div>
        </div>
      </div>
    </div>
  </section>

  <section class="section section-white">
    <div class="container">
      <div class="section-head">
        <div>
          <span class="eyebrow" data-reveal>Development roadmap</span>
          <h2 class="h2" data-reveal style="--d:70ms;margin-top:14px">From prototype to pilot, one honest phase at a time.</h2>
        </div>
        <span class="badge badge-verified" data-reveal>${icon('shield')}MVP implemented · local pilot</span>
      </div>
      <div class="timeline">
        ${phases.map(([p, t, d, status], i) => `<div class="tl-item" data-reveal style="--d:${i * 50}ms">
          <div class="tl-phase">${p}</div>
          <div><h4>${t} ${status === 'Done' ? `<span class="badge badge-verified">${icon('check')}Built</span>` : `<span class="badge badge-sale">Next</span>`}</h4><p>${d}</p></div>
        </div>`).join('')}
      </div>
      <p class="footnote" style="max-width:70ch;margin-top:22px">Built as a Node.js application with a local SQLite database and a built-in reuse library. The photo scanner is powered by Google Gemini vision AI, while the Second-Life Generator and smart matching run locally on the RE:SOURCE engine.</p>
    </div>
  </section>

  <section class="section section-warm">
    <div class="container">
      <div class="section-head">
        <div>
          <span class="eyebrow" data-reveal>Business model</span>
          <h2 class="h2" data-reveal style="--d:70ms;margin-top:14px">Community features stay free. Value-added services fund the platform.</h2>
        </div>
      </div>
      <div class="how-grid">
        <article class="how-card" data-reveal><div class="hc-ic">${icon('sparkles')}</div><h3>Premium AI features</h3><p>Advanced scanning, bulk inventory analysis and second-life project plans for power users.</p></article>
        <article class="how-card" data-reveal style="--d:60ms"><div class="hc-ic">${icon('briefcase')}</div><h3>Business subscriptions</h3><p>Inventory management, multiple team members and priority placement for workshops and retailers.</p></article>
        <article class="how-card" data-reveal style="--d:120ms"><div class="hc-ic">${icon('star')}</div><h3>Featured listings</h3><p>Verified businesses can promote surplus offers to the top of relevant searches.</p></article>
        <article class="how-card" data-reveal style="--d:180ms"><div class="hc-ic">${icon('recycle')}</div><h3>Recycling partnerships</h3><p>Referral arrangements with recycling and sustainability organizations that need steady material streams.</p></article>
        <article class="how-card" data-reveal style="--d:240ms"><div class="hc-ic">${icon('layers')}</div><h3>Corporate resource services</h3><p>Help companies retire equipment responsibly and document where it went.</p></article>
        <article class="how-card" data-reveal style="--d:300ms"><div class="hc-ic">${icon('chart')}</div><h3>Impact reporting</h3><p>Exportable environmental and community reports for donors, partners and CSR programmes.</p></article>
      </div>
    </div>
  </section>

  <section class="section section-warm" style="padding-top:0">
    <div class="container">
      <div class="cta-band" data-reveal>
        <span class="eyebrow" style="color:var(--emerald-300)">Our long-term vision</span>
        <h2 class="h2" style="margin-top:14px">An international platform where available resources meet real human needs.</h2>
        <p>Pilot in Herat first. Learn with real users. Then expand city by city, with the same simple idea: nothing useful should be wasted while someone needs it.</p>
        <div class="cta-actions">
          <a class="btn btn-primary btn-lg" href="#/scan">${icon('sparkles')}Scan your first item</a>
          <a class="btn btn-ghost btn-lg" href="#/impact">${icon('chart')}See the impact</a>
        </div>
      </div>
    </div>
  </section>`;
  initMotion(root);
}

/* ======================================================================
   CONTACT
   ====================================================================== */
export async function contact(root, ctx) {
  root.innerHTML = `
  <section class="page-head" style="padding-bottom:46px">
    <div class="container">
      <span class="eyebrow">Contact</span>
      <h1 class="h1">Talk to the RE:SOURCE team.</h1>
      <p>Ideas, partnerships, a workshop that wants to join the pilot, or a problem with a listing — write to us and a real person will reply.</p>
    </div>
  </section>

  <section class="section" style="padding-top:44px">
    <div class="container contact-grid">
      <aside class="contact-card">
        <h3>Pilot office</h3>
        <p>We are a small team based in Herat, working with local workshops, schools and charities to test every feature with real people first.</p>
        <div class="contact-item">${icon('pin')}<div><b>Herat, Afghanistan</b><span>Pilot city · Herat districts &amp; Injil</span></div></div>
        <div class="contact-item">${icon('mail')}<div><b>hello@resource.af</b><span>General questions and partnerships</span></div></div>
        <div class="contact-item">${icon('clock')}<div><b>Saturday – Thursday</b><span>08:00 – 16:00 · replies within 2 working days</span></div></div>
        <div class="contact-item">${icon('shield')}<div><b>Report a safety issue</b><span>Use the “Report” button on any listing — urgent reports are reviewed first.</span></div></div>
      </aside>
      <div class="panel">
        <div class="panel-head"><h3>${icon('chat')}Send a message</h3></div>
        <form id="contactForm" novalidate>
          <div class="form-grid two">
            <div class="field"><label for="cName">Your name</label><input class="input" id="cName" name="name" autocomplete="name" placeholder="Full name" required /></div>
            <div class="field"><label for="cEmail">Email</label><input class="input" id="cEmail" name="email" type="email" autocomplete="email" placeholder="you@example.com" required /></div>
          </div>
          <div class="field" style="margin-top:16px">
            <label for="cTopic">What is it about?</label>
            <select class="select" id="cTopic" name="topic">
              <option value="general">General question</option>
              <option value="partnership">Partnership or pilot</option>
              <option value="business">Business or organization account</option>
              <option value="safety">Safety or moderation report</option>
              <option value="press">Press and research</option>
            </select>
          </div>
          <div class="field" style="margin-top:16px">
            <label for="cBody">Message</label>
            <textarea class="textarea" id="cBody" name="body" placeholder="Tell us what you need…" required></textarea>
          </div>
          <div class="form-error" id="cErr" hidden style="margin-top:14px"></div>
          <button class="btn btn-primary btn-lg" type="submit" id="cSend" style="margin-top:20px">${icon('send')}Send message</button>
        </form>
      </div>
    </div>
  </section>`;

  const form = root.querySelector('#contactForm');
  const errEl = root.querySelector('#cErr');
  const btn = root.querySelector('#cSend');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errEl.hidden = true;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>Sending…';
    try {
      await api.post('/api/contact', {
        name: form.name.value, email: form.email.value, topic: form.topic.value, body: form.body.value,
      });
      form.closest('.panel').innerHTML = `<div style="text-align:center;padding:44px 12px">
        <div class="e-ic" style="width:64px;height:64px;border-radius:20px;background:var(--mint);color:var(--emerald-700);display:grid;place-items:center;margin:0 auto 18px">${icon('checkCircle')}</div>
        <h3 class="h3" style="margin-bottom:8px">Message received</h3>
        <p class="muted" style="max-width:42ch;margin:0 auto 22px">Thank you — we will reply to the email address you gave us. For urgent safety issues, use the report button on the listing itself.</p>
        <a class="btn btn-outline" href="#/">Back to home</a>
      </div>`;
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
      btn.disabled = false;
      btn.innerHTML = `${icon('send')}Send message`;
    }
  });
}
