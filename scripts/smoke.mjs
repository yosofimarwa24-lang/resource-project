/**
 * End-to-end smoke test. Run against a live server:
 *   node server.js        (in one terminal)
 *   node scripts/smoke.mjs
 */
const BASE = process.env.BASE || 'http://localhost:3000';
let pass = 0;
let fail = 0;

const cookies = new Map();

async function call(method, path, body, as) {
  const headers = { 'content-type': 'application/json' };
  if (as && cookies.has(as)) headers.cookie = cookies.get(as);
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const setCookie = res.headers.getSetCookie?.() || [];
  if (setCookie.length && as) cookies.set(as, setCookie[0].split(';')[0]);
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* html */ }
  return { status: res.status, json, text, headers: res.headers };
}

function check(name, condition, detail = '') {
  if (condition) {
    pass++;
    console.log(`  ok   ${name}`);
  } else {
    fail++;
    console.log(`  FAIL ${name} ${detail}`);
  }
}

const tinyPng = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

console.log(`\nSmoke testing ${BASE}\n`);

const health = await call('GET', '/api/health');
check('health endpoint', health.status === 200 && health.json.ok);

const cats = await call('GET', '/api/categories');
check('categories seeded', cats.json.items.length >= 14, `got ${cats.json.items.length}`);

const listings = await call('GET', '/api/listings?limit=50');
check('listings returned', listings.json.total >= 20, `total ${listings.json.total}`);
check('listing shape', !!listings.json.items[0].owner.name && !!listings.json.items[0].listingTypeLabel);

const filtered = await call('GET', '/api/listings?type=donation&category=furniture');
check('filters work', filtered.json.items.every((i) => i.listingType === 'donation'));

const search = await call('GET', '/api/listings?q=sofa');
check('search works', search.json.items.some((i) => /sofa/i.test(i.title)));

const detail = await call('GET', '/api/listings/1');
check('listing detail', detail.status === 200 && detail.json.listing.id === 1);
check('detail includes analysis', !!detail.json.analysis || detail.json.analysis === null);

const aiStatus = await call('GET', '/api/ai/status');
check('ai status endpoint', aiStatus.status === 200 && typeof aiStatus.json.configured === 'boolean');

const analyse = await call('POST', '/api/ai/analyse', { hint: 'old wooden dining chair, one leg loose' });
check('ai analyse requires a photo', analyse.status === 400 && /photo/i.test(analyse.json?.error || ''));

const login = await call('POST', '/api/auth/login', { email: 'zahra@example.com', password: 'resource123' }, 'zahra');
check('login works', login.status === 200 && login.json.user.name === 'Zahra Ahmadi');

const me = await call('GET', '/api/auth/me', null, 'zahra');
check('session works', me.json.user?.email === 'zahra@example.com');

const badLogin = await call('POST', '/api/auth/login', { email: 'zahra@example.com', password: 'wrong' });
check('bad password rejected', badLogin.status === 401);

const created = await call('POST', '/api/listings', {
  title: 'Smoke test: old wooden stool',
  description: 'Three legs are solid, one is loose. Good for a small workshop project.',
  category: 'furniture',
  condition: 'fair',
  listingType: 'donation',
  district: 'District 4',
  image: tinyPng,
  ai: {
    itemLabel: 'Wooden furniture',
    category: 'furniture',
    confidence: 0.87,
    summary: 'Stool with a repairable joint.',
    materials: ['wood'],
    reuseIdeas: [{ title: 'Repair the joint', desc: 'Glue and clamp the loose leg.', difficulty: 'Easy', time: '45 min', tools: ['wood glue', 'clamp'] }],
    safety: [],
    nextAction: { type: 'repair', label: 'Keep or repurpose it', detail: 'Glue the joint.' },
    estimate: { weightKg: 4.5, co2Kg: 10.8 },
    engine: 'Test fixture',
    featuresSeen: {},
  },
}, 'zahra');
check('create listing', created.status === 200 && created.json.listing.id > 0, created.text?.slice(0, 120));
check('image stored', created.json.listing?.imageUrl?.startsWith('/uploads/'));

const newId = created.json.listing?.id;
const complete = await call('POST', `/api/listings/${newId}/complete`, {}, 'zahra');
check('complete listing records impact', complete.status === 200 && complete.json.impact.weightKg > 0);

const matches = await call('GET', '/api/matches', null, 'zahra');
check('smart matching returns data', Array.isArray(matches.json.forListings) && Array.isArray(matches.json.forRequests));

const requests = await call('GET', '/api/requests');
check('requests listed', requests.json.items.length >= 5);

const newRequest = await call('POST', '/api/requests', {
  title: 'Smoke test: need two chairs',
  category: 'furniture',
  urgency: 'normal',
  district: 'District 4',
}, 'zahra');
check('create request', newRequest.status === 200 && newRequest.json.request.id > 0);

const ahmadLogin = await call('POST', '/api/auth/login', { email: 'ahmad@example.com', password: 'resource123' }, 'ahmad');
check('second user login', ahmadLogin.status === 200);

const convo = await call('POST', '/api/conversations', {
  listingId: 7,
  body: 'Salam, is the sofa still available?',
}, 'ahmad');
check('start conversation', convo.status === 200 && convo.json?.conversation?.id > 0, convo.text?.slice(0, 120));

const convoList = await call('GET', '/api/conversations', null, 'ahmad');
check('conversations listed', (convoList.json?.items?.length || 0) >= 1);

const convoId = convo.json.conversation?.id;
const msg = await call('POST', `/api/conversations/${convoId}/messages`, { body: 'Second message.' }, 'ahmad');
check('send message', msg.status === 200);

const impact = await call('GET', '/api/impact');
check('impact totals', impact.json.totals.itemsReused >= 10);
check('impact assumptions documented', typeof impact.json.assumptions === 'string');

const community = await call('GET', '/api/community');
check('community posts', community.json.items.length >= 4);

const post = await call('POST', '/api/community', { title: 'Smoke test story', body: 'We reused a stool this week and it worked well.' }, 'zahra');
check('create community post', post.status === 200);

const resources = await call('GET', '/api/resources');
const sharedItems = resources.json?.items || [];
check('community resources listed', resources.status === 200 && sharedItems.length >= 4, `count ${sharedItems.length}`);
check('shared item shape', ['id', 'title', 'category', 'condition', 'location', 'description', 'contact', 'imageUrl', 'createdAt'].every((k) => k in (sharedItems[0] || {})));
check('shared items newest first', sharedItems.every((it, i) => i === 0 || Date.parse(sharedItems[i - 1].createdAt) >= Date.parse(it.createdAt)));
check('shared items storage mode reported', ['postgres', 'local'].includes(resources.json?.storage), String(resources.json?.storage));

const badResource = await call('POST', '/api/resources', { title: 'x' });
check('share item validation', badResource.status === 400);

const shared = await call('POST', '/api/resources', {
  title: 'Smoke test: reading lamp',
  category: 'Electronics',
  condition: 'Good',
  location: 'District 4, Herat',
  description: 'A small working desk lamp with a warm bulb, free to a student.',
  contact: 'Smoke Tester · 0700 000 000',
});
check('share item saved', shared.status === 200 && shared.json?.item?.id > 0, shared.text?.slice(0, 120));

const resourcesAfter = await call('GET', '/api/resources');
check('shared item returned first', resourcesAfter.json?.items?.[0]?.id === shared.json?.item?.id);
check('shared item persisted', resourcesAfter.json?.items?.some((it) => it.id === shared.json?.item?.id));

const byCategory = await call('GET', '/api/resources?category=electronics');
check('community resources filter by category', byCategory.status === 200 && byCategory.json.items.length >= 1 && byCategory.json.items.every((it) => /electronics/i.test(it.category)), `count ${byCategory.json?.items?.length}`);

const byLocation = await call('GET', '/api/resources?location=Injil');
check('community resources filter by location', byLocation.status === 200 && byLocation.json.items.length >= 1 && byLocation.json.items.every((it) => /injil/i.test(it.location)), `count ${byLocation.json?.items?.length}`);

const byBoth = await call('GET', '/api/resources?category=Books&location=Injil');
check('community resources combine filters', byBoth.status === 200 && byBoth.json.items.length >= 1 && byBoth.json.items.every((it) => /books/i.test(it.category) && /injil/i.test(it.location)), `count ${byBoth.json?.items?.length}`);

const idea = await call('POST', '/api/ai/second-life', { prompt: 'old wooden pallet from a workshop', condition: 'good' });
check('second-life endpoint returns ideas', idea.status === 200 && typeof idea.json?.result?.itemLabel === 'string' && idea.json?.result?.ideas?.length > 0);

// ---------- AI agent discovery, OpenAPI and CORS ----------
const manifest = await call('GET', '/.well-known/ai-plugin.json');
check('AI plugin manifest served', manifest.status === 200 && manifest.json?.name_for_human === 'RE:SOURCE' && /AI-powered resource reuse & community sharing platform for Herat, Afghanistan/.test(manifest.json?.description || '') && /\/openapi\.json$/.test(manifest.json?.api?.url || '') && Array.isArray(manifest.json?.capabilities) && manifest.json.capabilities.length >= 4 && /\/api\/resources$/.test(manifest.json?.endpoints?.resources || ''), manifest.text?.slice(0, 120));
check('AI plugin manifest CORS', manifest.headers.get('access-control-allow-origin') === '*');

const agentInfo = await call('GET', '/api/agent-info');
check('agent-info manifest served', agentInfo.status === 200 && agentInfo.json?.name_for_model === 'resource_reuse_platform' && /\/api\/listings$/.test(agentInfo.json?.endpoints?.listings || '') && agentInfo.json?.capabilities?.length >= 4);
check('agent-info CORS', agentInfo.headers.get('access-control-allow-origin') === '*');

const specRes = await call('GET', '/openapi.json');
const spec = specRes.json;
check('OpenAPI spec served', specRes.status === 200 && /^3\.0\.\d+$/.test(spec?.openapi || '') && spec?.info?.title === 'RE:SOURCE API');
const requiredOps = [['/api/resources', 'get'], ['/api/resources', 'post'], ['/api/listings', 'get'], ['/api/ai/second-life', 'post']];
check('OpenAPI documents required endpoints', requiredOps.every(([p, m]) => spec?.paths?.[p]?.[m]?.responses && Object.keys(spec.paths[p][m].responses).length > 0));
const unresolvedRefs = [];
const walkRefs = (node) => {
  if (!node || typeof node !== 'object') return;
  if (typeof node.$ref === 'string') {
    const parts = node.$ref.replace(/^#\//, '').split('/');
    let cur = spec;
    for (const p of parts) cur = cur?.[p];
    if (!cur) unresolvedRefs.push(node.$ref);
  }
  for (const value of Object.values(node)) walkRefs(value);
};
walkRefs(spec);
check('OpenAPI schema refs resolve', unresolvedRefs.length === 0, unresolvedRefs.join(', '));
check('OpenAPI CORS', specRes.headers.get('access-control-allow-origin') === '*');

check('API response CORS', resourcesAfter.headers.get('access-control-allow-origin') === '*');
const preflightApi = await call('OPTIONS', '/api/resources');
check('API preflight CORS', preflightApi.status === 204 && preflightApi.headers.get('access-control-allow-origin') === '*' && /GET/.test(preflightApi.headers.get('access-control-allow-methods') || '') && /POST/.test(preflightApi.headers.get('access-control-allow-methods') || '') && /content-type/i.test(preflightApi.headers.get('access-control-allow-headers') || ''));
const preflightManifest = await call('OPTIONS', '/.well-known/ai-plugin.json');
check('manifest preflight CORS', preflightManifest.status === 204 && preflightManifest.headers.get('access-control-allow-origin') === '*');
const preflightSpec = await call('OPTIONS', '/openapi.json');
check('OpenAPI preflight CORS', preflightSpec.status === 204 && preflightSpec.headers.get('access-control-allow-origin') === '*');

const adminLogin = await call('POST', '/api/auth/login', { email: 'admin@example.com', password: 'resource123' }, 'admin');
check('admin login', adminLogin.status === 200);

const overview = await call('GET', '/api/admin/overview', null, 'admin');
check('admin overview', overview.status === 200 && overview.json.counts.users >= 9);

const forbidden = await call('GET', '/api/admin/overview', null, 'zahra');
check('admin area protected', forbidden.status === 403);

const home = await call('GET', '/');
check('home page served', home.status === 200 && home.text.includes('RE:SOURCE'));

const notFound = await call('GET', '/api/nope');
check('unknown api 404', notFound.status === 404 && notFound.headers.get('access-control-allow-origin') === '*');

console.log(`\n${pass} passed, ${fail} failed\n`);
process.exit(fail ? 1 : 0);
