import http from 'node:http';
import path from 'node:path';
import { Router } from './src/router.js';
import { HttpError, readJson, sendError, sendJson, serveFile, safeJoin } from './src/http.js';
import { currentUser } from './src/auth.js';
import { UPLOAD_DIR, ROOT } from './src/db.js';
import { seedIfEmpty } from './src/seed.js';

import * as authApi from './src/api/auth.js';
import * as listingsApi from './src/api/listings.js';
import * as requestsApi from './src/api/requests.js';
import * as messagesApi from './src/api/messages.js';
import * as aiApi from './src/api/ai.js';
import * as impactApi from './src/api/impact.js';
import * as communityApi from './src/api/community.js';
import * as resourcesApi from './src/api/resources.js';
import * as discoveryApi from './src/api/discovery.js';
import * as adminApi from './src/api/admin.js';
import { isCorsPath } from './src/api/discovery.js';
import { listCategories } from './src/queries.js';

try { process.loadEnvFile(path.join(ROOT, '.env')); } catch { /* no .env file — use system environment variables */ }

const PUBLIC_DIR = path.join(ROOT, 'public');
const PORT = Number(process.env.PORT) || 3000;
const HAS_CLOUD_DB = Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL);

const router = new Router();
for (const mod of [authApi, listingsApi, requestsApi, messagesApi, aiApi, impactApi, communityApi, resourcesApi, discoveryApi, adminApi]) {
  mod.register(router);
}
router.get('/api/categories', () => ({ items: listCategories() }));
router.get('/api/health', () => ({ ok: true, service: 'resource', time: new Date().toISOString() }));

export default async function handler(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = decodeURIComponent(url.pathname);

  // Public CORS for API and AI agent discovery endpoints (including preflight).
  if (isCorsPath(pathname)) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Max-Age', '86400');
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }
  }

  try {
    const discoveryRoute = pathname === '/.well-known/ai-plugin.json'
      || pathname === '/.well-known/ai-plugin.json/'
      || pathname === '/openapi.json'
      || pathname === '/openapi.json/';
    if (pathname.startsWith('/api/') || discoveryRoute) {
      const match = router.match(req.method === 'HEAD' ? 'GET' : req.method, pathname);
      if (!match) throw new HttpError(404, 'That endpoint does not exist.');
      const body = ['POST', 'PATCH', 'PUT'].includes(req.method) ? await readJson(req) : {};
      const result = await match.handler({
        req,
        res,
        params: match.params,
        query: url.searchParams,
        body,
        user: currentUser(req),
      });
      if (!res.headersSent) sendJson(res, 200, result ?? { ok: true });
      return;
    }

    if (pathname.startsWith('/uploads/')) {
      const file = safeJoin(UPLOAD_DIR, pathname.replace('/uploads/', ''));
      if (file && (await serveFile(res, file, { immutable: true }))) return;
      throw new HttpError(404, 'Image not found.');
    }

    const requested = pathname === '/' ? '/index.html' : pathname;
    const file = safeJoin(PUBLIC_DIR, requested);
    if (file && (await serveFile(res, file))) return;

    // Single page app fallback
    if (await serveFile(res, path.join(PUBLIC_DIR, 'index.html'))) return;
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('Not found');
  } catch (err) {
    if (!res.headersSent) sendError(res, err);
    else res.end();
  }
}

const server = http.createServer(handler);
const seeded = seedIfEmpty();

// On Vercel the exported handler is called per request; locally we listen on a port.
if (!process.env.VERCEL) {
  server.listen(PORT, () => {
    const line = '─'.repeat(46);
    console.log(`\n  ${line}`);
    console.log('   RE:SOURCE — a second life for everything');
    console.log(`  ${line}`);
    console.log(`   Local site   http://localhost:${PORT}`);
    console.log('   Data         SQLite file in ./data/resource.db');
    console.log(`   Resources    ${HAS_CLOUD_DB ? 'Neon Postgres (shared_items) via DATABASE_URL/POSTGRES_URL' : 'local SQLite shared_items (set DATABASE_URL to use Neon Postgres)'}`);
    if (seeded) {
      console.log('   Demo data    loaded (9 accounts, 22 listings, 7 requests)');
      console.log('   Try logging in as zahra@example.com / resource123');
      console.log('   Platform admin: admin@example.com / resource123');
    }
    console.log(`  ${line}\n`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is already in use. Set a different port, for example: PORT=3100 npm start`);
      process.exit(1);
    }
    throw err;
  });
}
