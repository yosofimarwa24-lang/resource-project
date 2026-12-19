import { api, refreshMe, store } from '../api.js';
import { icon, esc, toast, districtOptions } from '../ui.js';

function safeNext(raw) {
  const next = String(raw || '');
  return next.startsWith('/') && !next.startsWith('//') ? next : '/dashboard';
}

function visualPanel() {
  return `<div class="auth-visual" aria-hidden="true">
    <a class="logo" href="#/" style="color:#f2fbf6;position:relative;z-index:1">
      <span class="logo-mark"><svg viewBox="0 0 24 24" fill="none"><path d="M12 2.6l8 4.4v9.6l-8 4.8-8-4.8V7z" stroke="#04160f" stroke-width="1.7" stroke-linejoin="round"/><path d="M4.4 7.2L12 11.6l7.6-4.4M12 11.6V21" stroke="#04160f" stroke-width="1.7" stroke-linejoin="round"/></svg></span>
      <span>RE<em>:</em>SOURCE</span>
    </a>
    <div class="quote" style="position:relative;z-index:1">An item that is no longer useful to one person may be <em>valuable to someone else.</em></div>
    <div class="av-stats" style="position:relative;z-index:1">
      <div><div class="n">6</div><div class="l">paths for every item</div></div>
      <div><div class="n">1 min</div><div class="l">to scan and list</div></div>
      <div><div class="n">0</div><div class="l">useful things wasted</div></div>
    </div>
  </div>`;
}

const DEMO_ACCOUNTS = [
  ['zahra@example.com', 'Zahra', 'Individual'],
  ['wood@example.com', 'Wood Workshop', 'Business'],
  ['aid@example.com', 'Community Aid', 'Organization'],
  ['admin@example.com', 'Admin', 'Platform admin'],
];

export async function login(root, ctx) {
  const next = safeNext(ctx.query.get('next'));
  root.innerHTML = `
  <div class="auth-wrap">
    <div class="auth-panel">
      <div class="auth-form">
        <span class="eyebrow">Welcome back</span>
        <h1>Log in to RE:SOURCE</h1>
        <p>Track your listings, messages, matches and personal impact.</p>
        <form id="loginForm" novalidate>
          <div class="form-grid">
            <div class="field"><label for="lgEmail">Email</label><input class="input" id="lgEmail" name="email" type="email" autocomplete="email" placeholder="you@example.com" required /></div>
            <div class="field"><label for="lgPass">Password</label><input class="input" id="lgPass" name="password" type="password" autocomplete="current-password" placeholder="Your password" required /></div>
          </div>
          <div class="form-error" id="lgErr" hidden style="margin-bottom:14px"></div>
          <button class="btn btn-primary btn-lg btn-block" type="submit" id="lgBtn">${icon('logout')}Log in</button>
        </form>
        <p class="auth-alt">New to RE:SOURCE? <a href="#/register${ctx.query.get('next') ? `?next=${encodeURIComponent(next)}` : ''}">Create an account</a></p>

        <div class="demo-box">
          <div class="db-title">Try a demo account — one click, password “resource123”</div>
          <div class="chip-row">
            ${DEMO_ACCOUNTS.map(([email, label, kind]) => `<button class="chip" data-demo="${email}" title="${kind}">${icon(kind === 'Platform admin' ? 'shield' : kind === 'Organization' ? 'building' : kind === 'Business' ? 'briefcase' : 'user')}${label}</button>`).join('')}
          </div>
        </div>
      </div>
    </div>
    ${visualPanel()}
  </div>`;

  const form = root.querySelector('#loginForm');
  const errEl = root.querySelector('#lgErr');
  const btn = root.querySelector('#lgBtn');

  async function doLogin(email, password) {
    errEl.hidden = true;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>Logging in…';
    try {
      const res = await api.post('/api/auth/login', { email, password });
      await refreshMe();
      ctx.refreshHeader();
      toast(`Welcome back, ${res.user.name.split(' ')[0]}!`);
      ctx.go(next);
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
      btn.disabled = false;
      btn.innerHTML = `${icon('logout')}Log in`;
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    doLogin(form.email.value.trim(), form.password.value);
  });

  root.querySelectorAll('[data-demo]').forEach((chip) => chip.addEventListener('click', () => {
    form.email.value = chip.dataset.demo;
    form.password.value = 'resource123';
    doLogin(chip.dataset.demo, 'resource123');
  }));
}

export async function register(root, ctx) {
  const next = safeNext(ctx.query.get('next'));
  root.innerHTML = `
  <div class="auth-wrap">
    <div class="auth-panel">
      <div class="auth-form" style="width:min(100%,500px)">
        <span class="eyebrow">Join the pilot</span>
        <h1>Create your RE:SOURCE account</h1>
        <p>Free for individuals and community organizations. One minute to sign up.</p>
        <form id="regForm" novalidate>
          <div class="form-grid">
            <div class="field">
              <span class="label">I am joining as…</span>
              <div class="role-grid">
                <label class="role-opt"><input type="radio" name="role" value="individual" checked /><span class="ro-body">${icon('user')}<b>Individual</b><span>Donate, swap, sell, find</span></span></label>
                <label class="role-opt"><input type="radio" name="role" value="business" /><span class="ro-body">${icon('briefcase')}<b>Business</b><span>Surplus &amp; equipment</span></span></label>
                <label class="role-opt"><input type="radio" name="role" value="organization" /><span class="ro-body">${icon('building')}<b>Organization</b><span>Charity or NGO</span></span></label>
              </div>
            </div>
            <div class="field"><label for="rgName">Full name</label><input class="input" id="rgName" name="name" autocomplete="name" placeholder="e.g. Zahra Ahmadi" required /></div>
            <div class="field" id="orgField" hidden><label for="rgOrg">Organization or business name</label><input class="input" id="rgOrg" name="orgName" placeholder="e.g. Herat Wood Workshop" /></div>
            <div class="form-grid two">
              <div class="field"><label for="rgEmail">Email</label><input class="input" id="rgEmail" name="email" type="email" autocomplete="email" placeholder="you@example.com" required /></div>
              <div class="field"><label for="rgPass">Password</label><input class="input" id="rgPass" name="password" type="password" autocomplete="new-password" placeholder="At least 6 characters" minlength="6" required /></div>
            </div>
            <div class="field"><label for="rgDistrict">District</label><select class="select" id="rgDistrict" name="district">${districtOptions('')}</select></div>
          </div>
          <div class="form-error" id="rgErr" hidden style="margin-bottom:14px"></div>
          <button class="btn btn-primary btn-lg btn-block" type="submit" id="rgBtn">${icon('sparkles')}Create account</button>
        </form>
        <p class="auth-alt">Already have an account? <a href="#/login${ctx.query.get('next') ? `?next=${encodeURIComponent(next)}` : ''}">Log in</a></p>
        <p class="footnote" style="text-align:center;margin-top:16px">${icon('shield')} We never show your exact address publicly. You can report anything that feels unsafe.</p>
      </div>
    </div>
    ${visualPanel()}
  </div>`;

  const form = root.querySelector('#regForm');
  const errEl = root.querySelector('#rgErr');
  const btn = root.querySelector('#rgBtn');
  const orgField = root.querySelector('#orgField');

  form.querySelectorAll('input[name="role"]').forEach((r) => r.addEventListener('change', () => {
    orgField.hidden = form.role.value === 'individual';
  }));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errEl.hidden = true;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>Creating account…';
    try {
      const res = await api.post('/api/auth/register', {
        name: form.name.value,
        email: form.email.value,
        password: form.password.value,
        role: form.role.value,
        orgName: form.orgName.value,
        district: form.district.value,
      });
      await refreshMe();
      ctx.refreshHeader();
      toast(`Welcome to RE:SOURCE, ${res.user.name.split(' ')[0]}!`);
      ctx.go(next);
    } catch (err) {
      errEl.textContent = err.message;
      errEl.hidden = false;
      btn.disabled = false;
      btn.innerHTML = `${icon('sparkles')}Create account`;
    }
  });
}
