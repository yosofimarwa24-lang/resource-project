const JSON_HEADERS = { 'content-type': 'application/json' };

async function request(method, path, body) {
  let res;
  try {
    res = await fetch(path, {
      method,
      credentials: 'same-origin',
      headers: body !== undefined ? JSON_HEADERS : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    const err = new Error('We could not reach the server. Check that it is running and try again.');
    err.status = 0;
    throw err;
  }
  const type = res.headers.get('content-type') || '';
  const data = type.includes('application/json') ? await res.json().catch(() => null) : null;
  if (!res.ok) {
    const err = new Error(data?.error || 'Something went wrong. Please try again.');
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body = {}) => request('POST', path, body),
  patch: (path, body = {}) => request('PATCH', path, body),
  del: (path) => request('DELETE', path, {}),
};

export const store = {
  user: null,
  stats: null,
  favorites: new Set(),
  categories: [],
  impact: null,
};

function applyMe(me) {
  store.user = me?.user || null;
  store.stats = me?.stats || null;
  store.favorites = new Set(me?.favorites || []);
}

export async function bootStore() {
  try {
    const [me, cats] = await Promise.all([
      api.get('/api/auth/me'),
      api.get('/api/categories'),
    ]);
    applyMe(me);
    store.categories = cats.items;
  } catch (err) {
    console.warn('Boot failed', err);
  }
}

export async function refreshMe() {
  const me = await api.get('/api/auth/me');
  applyMe(me);
  return me;
}

export const isLoggedIn = () => !!store.user;
export const isAdmin = () => store.user?.role === 'admin';
export const categoryBySlug = (slug) => store.categories.find((c) => c.slug === slug);
