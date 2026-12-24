/**
 * In-browser backend for the standalone RE:SOURCE build.
 *
 * The real API modules from src/api are bundled unchanged. They talk to a
 * SQLite database running in WebAssembly (sql.js), seeded with the same demo
 * data as the server. The database is saved locally in IndexedDB (with a
 * localStorage fallback) after every API request.
 */
import initSqlJs from 'sql.js';
import { Router } from '../src/router.js';
import { HttpError } from './shims/http.js';
import { initDb, exportDb } from './shims/db.js';
import { currentUser } from './shims/auth.js';
import { seedIfEmpty } from '../src/seed.js';
import { listCategories } from '../src/queries.js';

import * as authApi from '../src/api/auth.js';
import * as listingsApi from '../src/api/listings.js';
import * as requestsApi from '../src/api/requests.js';
import * as messagesApi from '../src/api/messages.js';
import * as aiApi from '../src/api/ai.js';
import * as impactApi from '../src/api/impact.js';
import * as communityApi from '../src/api/community.js';
import * as resourcesApi from '../src/api/resources.js';
import * as discoveryApi from '../src/api/discovery.js';
import * as adminApi from '../src/api/admin.js';

/* --------------------------------------------------------------------------
   Local persistence: IndexedDB first, localStorage as a fallback
   -------------------------------------------------------------------------- */
const IDB_NAME = 'resource-standalone';
const IDB_STORE = 'state';
const IDB_KEY = 'database';
const LS_KEY = 'resource.standalone.db.v1';

let idbPromise = null;
let idbDead = false;
let warnedIdb = false;
let warnedLs = false;

function warnOnce(which, err) {
  const flag = which === 'idb' ? 'warnedIdb' : 'warnedLs';
  if (which === 'idb' ? warnedIdb : warnedLs) return;
  if (flag === 'warnedIdb') warnedIdb = true; else warnedLs = true;
  console.warn(`[standalone] ${which === 'idb' ? 'IndexedDB' : 'localStorage'} unavailable:`, err?.message || err);
}

function openIdb() {
  if (idbDead) return Promise.reject(new Error('IndexedDB disabled'));
  if (!idbPromise) {
    idbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('No IndexedDB'));
        return;
      }
      let settled = false;
      const finish = (ok, value) => {
        if (settled) return;
        settled = true;
        if (ok) resolve(value); else reject(value);
      };
      let req;
      try {
        req = indexedDB.open(IDB_NAME, 1);
      } catch (err) {
        finish(false, err);
        return;
      }
      req.onupgradeneeded = () => {
        try {
          if (!req.result.objectStoreNames.contains(IDB_STORE)) req.result.createObjectStore(IDB_STORE);
        } catch { /* ignore */ }
      };
      req.onsuccess = () => finish(true, req.result);
      req.onerror = () => finish(false, req.error || new Error('Could not open IndexedDB'));
      req.onblocked = () => finish(false, new Error('IndexedDB is blocked'));
      setTimeout(() => finish(false, new Error('IndexedDB timed out')), 1800);
    }).catch((err) => {
      idbDead = true;
      idbPromise = null;
      throw err;
    });
  }
  return idbPromise;
}

function withTimeout(promise, ms, label) {
  return new Promise((resolve, reject) => {
    let done = false;
    const timer = setTimeout(() => {
      if (done) return;
      done = true;
      reject(new Error(`${label} timed out`));
    }, ms);
    promise.then(
      (value) => { if (!done) { done = true; clearTimeout(timer); resolve(value); } },
      (err) => { if (!done) { done = true; clearTimeout(timer); reject(err); } },
    );
  });
}

async function idbGet(key) {
  const db = await openIdb();
  return withTimeout(new Promise((resolve, reject) => {
    let tx;
    try {
      tx = db.transaction(IDB_STORE, 'readonly');
    } catch (err) {
      reject(err);
      return;
    }
    const req = tx.objectStore(IDB_STORE).get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB read failed'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB read aborted'));
  }), 2500, 'IndexedDB read');
}

async function idbPut(key, value) {
  const db = await openIdb();
  return withTimeout(new Promise((resolve, reject) => {
    let tx;
    try {
      tx = db.transaction(IDB_STORE, 'readwrite');
    } catch (err) {
      reject(err);
      return;
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('IndexedDB write failed'));
    tx.onabort = () => reject(tx.error || new Error('IndexedDB write aborted'));
    tx.objectStore(IDB_STORE).put(value, key);
  }), 3500, 'IndexedDB write');
}

async function idbDelete(key) {
  const db = await openIdb();
  return withTimeout(new Promise((resolve, reject) => {
    let tx;
    try {
      tx = db.transaction(IDB_STORE, 'readwrite');
    } catch (err) {
      reject(err);
      return;
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('IndexedDB delete failed'));
    tx.objectStore(IDB_STORE).delete(key);
  }), 2500, 'IndexedDB delete');
}

function toBytes(value) {
  if (!value) return null;
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  return null;
}

function bytesToBase64(bytes) {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToBytes(text) {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function loadSaved() {
  let best = null;
  try {
    const rec = await idbGet(IDB_KEY);
    const bytes = toBytes(rec && rec.bytes);
    if (bytes && bytes.length) best = { savedAt: Number(rec.savedAt) || 0, bytes };
  } catch (err) {
    warnOnce('idb', err);
  }
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const rec = JSON.parse(raw);
      const savedAt = Number(rec && rec.savedAt) || 0;
      if (rec && typeof rec.bytes === 'string' && (!best || savedAt > best.savedAt)) {
        const bytes = base64ToBytes(rec.bytes);
        if (bytes.length) best = { savedAt, bytes };
      }
    }
  } catch (err) {
    // Missing or unreadable fallback is fine; a fresh demo database is created.
    if (!(err instanceof SyntaxError)) warnOnce('ls', err);
  }
  return best ? best.bytes : null;
}

async function saveSaved(bytes) {
  const savedAt = Date.now();
  try {
    await idbPut(IDB_KEY, { savedAt, bytes });
    try { localStorage.removeItem(LS_KEY); } catch { /* ignore */ }
    return;
  } catch (err) {
    warnOnce('idb', err);
  }
  try {
    localStorage.setItem(LS_KEY, JSON.stringify({ savedAt, bytes: bytesToBase64(bytes) }));
  } catch (err) {
    warnOnce('ls', err);
  }
}

async function clearSaved() {
  try { await idbDelete(IDB_KEY); } catch { /* ignore */ }
  try { localStorage.removeItem(LS_KEY); } catch { /* ignore */ }
}

/* --------------------------------------------------------------------------
   Router + API handlers (same modules as the server)
   -------------------------------------------------------------------------- */
const router = new Router();
for (const mod of [authApi, listingsApi, requestsApi, messagesApi, aiApi, impactApi, communityApi, resourcesApi, discoveryApi, adminApi]) {
  mod.register(router);
}
router.get('/api/categories', () => ({ items: listCategories() }));
router.get('/api/health', () => ({ ok: true, service: 'resource-standalone', time: new Date().toISOString() }));

const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, PATCH, PUT, DELETE, OPTIONS',
  'access-control-allow-headers': 'Content-Type, Authorization',
  'access-control-max-age': '86400',
};

function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...CORS_HEADERS,
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

let saveChain = Promise.resolve();

/** Snapshot the current database and persist it without blocking reads. */
function persistNow() {
  let snapshot;
  try {
    snapshot = exportDb();
  } catch (err) {
    console.warn('[standalone] Could not snapshot local data:', err);
    return Promise.resolve();
  }
  const job = saveChain.then(() => saveSaved(snapshot)).catch((err) => {
    console.warn('[standalone] Could not save local data:', err);
  });
  saveChain = job;
  return job;
}

async function handleApi(method, rawPath, rawBody) {
  if (method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS_HEADERS });
  let result;
  let status = 200;
  try {
    const url = new URL(rawPath, 'file:///');
    const pathname = decodeURIComponent(url.pathname);
    const match = router.match(method === 'HEAD' ? 'GET' : method, pathname);
    if (!match) throw new HttpError(404, 'That endpoint does not exist.');

    let body = {};
    if (['POST', 'PATCH', 'PUT'].includes(method) && rawBody) {
      try {
        const parsed = JSON.parse(rawBody);
        body = parsed && typeof parsed === 'object' ? parsed : {};
      } catch {
        throw new HttpError(400, 'We could not read that request. Please try again.');
      }
    }

    const req = { method, headers: {} };
    const res = {};
    const value = await match.handler({
      req,
      res,
      params: match.params,
      query: url.searchParams,
      body,
      user: currentUser(req),
    });
    result = value ?? { ok: true };
  } catch (err) {
    status = err instanceof HttpError ? err.status : 500;
    if (status >= 500) console.error('[api]', err);
    result = {
      error: status >= 500 ? 'Something went wrong on our side. Please try again.' : err.message,
    };
  }

  if (status === 200) await persistNow();
  return jsonResponse(status, result);
}

/* --------------------------------------------------------------------------
   Boot + fetch interception
   -------------------------------------------------------------------------- */
function installFetchBridge() {
  const nativeFetch = typeof window.fetch === 'function' ? window.fetch.bind(window) : null;
  window.fetch = async (input, init = {}) => {
    const target = typeof input === 'string' ? input : (input && input.url) || '';
    if (/^\/api(?:\/|$)/.test(target)
      || /^\/\.well-known\/ai-plugin\.json(?:\?.*)?$/.test(target)
      || /^\/openapi\.json(?:\?.*)?$/.test(target)) {
      const method = String(init.method || (input && input.method) || 'GET').toUpperCase();
      let rawBody = init.body;
      if (rawBody != null && typeof rawBody !== 'string') {
        try {
          rawBody = rawBody instanceof URLSearchParams ? rawBody.toString() : JSON.stringify(rawBody);
        } catch {
          rawBody = String(rawBody);
        }
      }
      return handleApi(method, target, rawBody);
    }
    if (!nativeFetch) throw new Error('Network access is unavailable.');
    return nativeFetch(input, init);
  };
}

export async function bootBackend() {
  installFetchBridge();

  let SQL;
  try {
    SQL = await initSqlJs({});
  } catch (err) {
    throw new Error(`The local database engine could not start. ${err?.message || ''}`.trim());
  }

  const saved = await loadSaved();
  let seeded = false;
  try {
    initDb(SQL, saved);
    seeded = seedIfEmpty();
  } catch (err) {
    if (!saved) throw err;
    console.warn('[standalone] Saved data could not be opened; starting fresh.', err);
    initDb(SQL, null);
    seeded = seedIfEmpty();
    try { await idbDelete(IDB_KEY); } catch { /* ignore */ }
    try { localStorage.removeItem(LS_KEY); } catch { /* ignore */ }
  }

  await persistNow();
  return { seeded };
}
