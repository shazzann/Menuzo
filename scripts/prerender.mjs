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
import Beasties from 'beasties';
import ts from 'typescript';
import { applyHead, BRAND_JSON_LD, STATIC_PAGES, staticMeta } from '../api/_lib/seo.js';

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

const page = shell.replace(EMPTY_ROOT, `<div id="root" data-prerendered>${html}</div>`);

// Inline only the CSS rules the prerendered navbar and hero use, and load the full
// stylesheet without blocking the first paint. The rules are picked by matching
// selectors against this HTML, so it is matched with the dark class on <html> too:
// otherwise dark-mode visitors would see the light hero until the stylesheet lands.
const HTML_TAG = '<html lang="en">';
if (!page.includes(HTML_TAG)) throw new Error(`dist/index.html has no ${HTML_TAG}`);
const beasties = new Beasties({
  path: dist,
  publicPath: '/',
  preload: 'swap',
  inlineFonts: true,
  preloadFonts: false, // index.html already preloads the two hero fonts
  pruneSource: false, // dist/app.html and later pages still need the full file
  logLevel: 'warn',
});
const critical = (await beasties.process(page.replace(HTML_TAG, '<html lang="en" class="dark">')))
  // Beasties also adds its own attribute to the tag; put the original back.
  .replace(/<html lang="en" class="dark"[^>]*>/, HTML_TAG);
if (!critical.includes(HTML_TAG)) throw new Error('Could not restore the <html> tag');
if (!critical.includes('<style')) throw new Error('No critical CSS was inlined');

// The landing page's search tags and structured data: the brand, and the FAQ it shows.
const faqSource = readFileSync(path.join(root, 'src', 'content', 'landing-faqs.ts'), 'utf8');
const faqModule = ts.transpileModule(faqSource, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText;
const { LANDING_FAQS } = await import(`data:text/javascript;base64,${Buffer.from(faqModule).toString('base64')}`);
if (!LANDING_FAQS?.length) throw new Error('No landing FAQs found for the FAQPage structured data');
const faqLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: LANDING_FAQS.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
};
const withHead = applyHead(critical, { ...staticMeta('/', STATIC_PAGES['/']), jsonLd: [BRAND_JSON_LD, faqLd] });
if (!withHead.includes('"FAQPage"') || !withHead.includes('rel="canonical"')) throw new Error('Landing page search tags are missing');

writeFileSync(path.join(dist, 'index.html'), withHead);
// The landing page starts loading its lower sections when its module runs; deleting the
// SSR bundle before that import settles crashes the build, so clean up on exit instead.
process.on('exit', () => rmSync(path.join(root, 'dist-ssr'), { recursive: true, force: true }));
console.log(`Prerendered / into dist/index.html (${(html.length / 1024).toFixed(1)} KB of HTML); shell kept as dist/app.html`);
