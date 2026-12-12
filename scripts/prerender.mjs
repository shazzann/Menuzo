// Writes the landing page's HTML into dist/index.html at build time, so phones show the
// page as soon as the HTML arrives instead of after the JavaScript has downloaded and run.
//
// Runs after `vite build` (browser bundle in dist/) and `vite build --ssr` (dist-ssr/).
// The untouched page shell is kept as dist/app.html for every other address; the
// Vercel function (api/index.js) serves that one, so /login and shop menus never show
// the landing page while they load.
import { copyFileSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const ssrEntry = path.join(root, 'dist-ssr', 'entry-server.js');

const shell = readFileSync(path.join(dist, 'index.html'), 'utf8');
const EMPTY_ROOT = '<div id="root"></div>';
if (!shell.includes(EMPTY_ROOT)) throw new Error(`dist/index.html has no ${EMPTY_ROOT} to fill`);

copyFileSync(path.join(dist, 'index.html'), path.join(dist, 'app.html'));

const { render } = await import(pathToFileURL(ssrEntry).href);
const html = await render('/');
if (!html.includes('<h1')) throw new Error('Prerendered landing page has no headline; refusing to ship it');

writeFileSync(
  path.join(dist, 'index.html'),
  shell.replace(EMPTY_ROOT, `<div id="root" data-prerendered>${html}</div>`),
);
// The landing page starts loading its lower sections when its module runs; deleting the
// SSR bundle before that import settles crashes the build, so clean up on exit instead.
process.on('exit', () => rmSync(path.join(root, 'dist-ssr'), { recursive: true, force: true }));
console.log(`Prerendered / into dist/index.html (${(html.length / 1024).toFixed(1)} KB of HTML); shell kept as dist/app.html`);
