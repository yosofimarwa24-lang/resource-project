import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const ROOT = path.resolve(import.meta.dirname, '..');
const BUILD = import.meta.dirname;

// Prefer packages installed inside .standalone-build; fall back to the temp workspace used originally.
const candidates = [
  path.join(BUILD, 'package.json'),
  'C:/Users/Ramin _ pc/AppData/Local/Temp/opencode/bundler/package.json',
];
const pkgPath = candidates.find((p) => existsSync(path.join(path.dirname(p), 'node_modules', 'esbuild'))
  && existsSync(path.join(path.dirname(p), 'node_modules', 'sql.js')));
if (!pkgPath) {
  throw new Error('Packages esbuild and sql.js not found. Run "npm install" inside .standalone-build first.');
}
const require = createRequire(pkgPath);
const esbuild = require('esbuild');

const shimFor = new Map([
  [path.join(ROOT, 'src', 'db.js'), path.join(BUILD, 'shims', 'db.js')],
  [path.join(ROOT, 'src', 'auth.js'), path.join(BUILD, 'shims', 'auth.js')],
  [path.join(ROOT, 'src', 'http.js'), path.join(BUILD, 'shims', 'http.js')],
  [path.join(ROOT, 'src', 'upload.js'), path.join(BUILD, 'shims', 'upload.js')],
]);

const patches = new Map([
  [path.join(ROOT, 'public', 'js', 'api.js'), [
    ['We could not reach the server. Check that it is running and try again.', 'We could not reach the RE:SOURCE engine. Please reload the page and try again.'],
  ]],
]);

const standalonePlugin = {
  name: 'standalone-shims',
  setup(build) {
    // Redirect backend storage/auth/http/upload modules to browser-safe shims.
    build.onResolve({ filter: /^\./ }, (args) => {
      if (!args.importer) return undefined;
      const target = path.resolve(args.resolveDir, args.path);
      if (shimFor.has(target)) return { path: shimFor.get(target) };
      return undefined;
    });
    // sql.js keeps Node-only paths behind a runtime check; leave them external.
    build.onResolve({ filter: /^node:/ }, (args) => ({ path: args.path, external: true }));
    // Resolve sql.js from the temporary build workspace.
    build.onResolve({ filter: /^sql\.js$/ }, () => ({
      path: require.resolve('sql.js/dist/sql-wasm-inline.js'),
    }));
    // PostgreSQL is only loaded by the server when DATABASE_URL / POSTGRES_URL is set.
    // The offline standalone app stores "Share an Item" entries in its in-browser SQLite.
    build.onResolve({ filter: /^pg$/ }, () => ({ path: 'pg', namespace: 'standalone-pg-stub' }));
    build.onLoad({ filter: /.*/, namespace: 'standalone-pg-stub' }, () => ({
      contents: 'export class Pool { constructor() { throw new Error("PostgreSQL is not available in the offline app."); } } export default { Pool };',
      loader: 'js',
    }));
    // Standalone-specific wording tweaks (kept out of the server source).
    build.onLoad({ filter: /\.js$/ }, (args) => {
      const changes = patches.get(path.resolve(args.path));
      if (!changes) return undefined;
      let text = readFileSync(args.path, 'utf8');
      for (const [from, to] of changes) {
        if (!text.includes(from)) throw new Error(`Patch text not found in ${args.path}: ${from}`);
        text = text.replace(from, to);
      }
      return { contents: text, loader: 'js' };
    });
  },
};

const result = await esbuild.build({
  entryPoints: [path.join(BUILD, 'entry.js')],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['chrome100', 'edge100', 'firefox100', 'safari15.4'],
  minify: true,
  legalComments: 'none',
  charset: 'ascii',
  write: false,
  absWorkingDir: ROOT,
  plugins: [standalonePlugin],
  logLevel: 'info',
});

const js = result.outputFiles[0].text;
const closeScriptCount = (js.match(/<\/script/gi) || []).length;
const openCommentCount = (js.match(/<!--/g) || []).length;
console.log(`bundle bytes: ${Buffer.byteLength(js)} · </script occurrences: ${closeScriptCount} · <!-- occurrences: ${openCommentCount}`);
// The bundle is embedded inside a classic <script> tag in index.html.
// Escape sequences that would otherwise close the script or open an HTML comment.
let safeJs = js.replace(/<\/script/gi, '<\\/script');
if (safeJs.includes('<!--')) {
  console.log('NOTE: bundle contains <!--; escaping as <\\!-- inside strings');
  safeJs = safeJs.replace(/<!--/g, '<\\!--');
}

const css = readFileSync(path.join(ROOT, 'public', 'css', 'app.css'), 'utf8');
if (/<\/style/i.test(css)) throw new Error('CSS contains </style');

let html = readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
if (!html.includes('<link rel="stylesheet" href="/css/app.css" />')) throw new Error('stylesheet link not found');
if (!html.includes('<script type="module" src="/js/main.js"></script>')) throw new Error('module script not found');

html = html.replace(/\s*<link rel="preload" href="\/fonts\/[^>]+>\s*/g, '\n  ');
html = html.replace(
  '<link rel="stylesheet" href="/css/app.css" />',
  () => `<style>\n${css}\n  </style>`,
);
html = html.replace(
  'Impact figures are estimates unless verified · Built offline-first with Node.js',
  () => 'Impact figures are estimates unless verified · Works offline from one file on this device',
);
html = html.replace(
  /\s*<script type="module" src="\/js\/main\.js"><\/script>\s*/,
  () => `\n\n  <script>\n${safeJs}\n  </script>\n`,
);
html = html.replace(/\s*<noscript><\/noscript>\s*/g, () => '\n');

const outDir = path.join(ROOT, 'standalone');
mkdirSync(outDir, { recursive: true });
const outFile = path.join(outDir, 'index.html');
writeFileSync(outFile, html, 'utf8');
console.log(`wrote ${outFile} (${readFileSync(outFile).length} bytes)`);
