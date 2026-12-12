import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import {
  applyHead, buildSitemap, classifyPath, isShopIndexable, MIN_INDEXABLE_ITEMS, shopArea, shopMeta, staticMeta, STATIC_PAGES,
} from '../api/_lib/seo.js';

const shell = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const FOOD_ID = '0f8e1d2c-3b4a-4c5d-8e6f-7a8b9c0d1e2f';

const shop = {
  id: 'shop-1', name: 'Cafe 14', username: 'cafe14', location: 'Galle Road, Colombo 03',
  description: 'Kottu, rice and curry and fresh juice.', tagline: '', logo: 'https://cdn.example.com/logo.png', banner: '',
  instagram: '@cafe14', facebook: 'https://facebook.com/cafe14', website: 'javascript:alert(1)', is_open: true,
  contact_number: '0771234567', contacts: [],
  opening_hours: [
    { type: 'regular', dayOfWeek: 1, isOpen: true, openTime: '08:00', closeTime: '22:00' },
    { type: 'regular', dayOfWeek: 0, isOpen: false, openTime: '08:00', closeTime: '22:00' },
  ],
};
const items = Array.from({ length: MIN_INDEXABLE_ITEMS }, (_, i) => ({
  id: i === 0 ? FOOD_ID : `00000000-0000-4000-8000-00000000000${i}`,
  name: `Dish ${i}`, description: '', category: i < 2 ? 'Kottu' : 'Drinks', image: '',
  original_price: 1200, final_price: 1000, is_available: i !== 1,
}));
const jsonLdBlocks = (html) => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

test('addresses are sorted into Menuzo pages, private pages and shop pages', () => {
  assert.equal(classifyPath('/').kind, 'static');
  assert.equal(classifyPath('/about/').kind, 'static');
  assert.equal(classifyPath('/admin-portal/payments').kind, 'private');
  assert.equal(classifyPath('/dashboard').kind, 'private');
  assert.equal(classifyPath('/favicon.ico').kind, 'unknown');
  assert.deepEqual(classifyPath('/cafe14?source=qr'), { kind: 'shop', path: '/cafe14', slug: 'cafe14', page: 'menu' });
  assert.equal(classifyPath('/cafe14/menu').page, 'menu');
  assert.equal(classifyPath('/cafe14/shop').page, 'info');
  assert.equal(classifyPath('/cafe14/settings/theme').page, 'owner');
  assert.equal(classifyPath('/cafe14/food/not-a-uuid').page, 'missing');
  assert.equal(classifyPath(`/cafe14/food/${FOOD_ID.toUpperCase()}`).foodId, FOOD_ID);
  assert.equal(classifyPath('/%E0%A4').kind, 'unknown', 'a malformed address is not looked up');
});

test('shop titles name the town, not the street or the country', () => {
  assert.equal(shopArea('12 Bakery Lane, Colombo 05, Sri Lanka'), 'Colombo 05');
  assert.equal(shopArea('Colombo 10, Sri Lanka'), 'Colombo 10');
  assert.equal(shopArea('kattankudy'), 'kattankudy');
  assert.equal(shopArea('45 Main Street Batticaloa 30000 Sri Lanka'), '', 'too long to fit a title');
  assert.equal(shopArea(''), '');
});

test('a shop is indexed only with a name, a location and enough visible dishes', () => {
  assert.equal(isShopIndexable(shop, items), true);
  assert.equal(isShopIndexable(shop, items.slice(1)), false);
  assert.equal(isShopIndexable({ ...shop, location: '  ' }, items), false);
  assert.equal(isShopIndexable({ ...shop, is_open: false }, items), false);
});

test('shop pages point search engines at the shop, not the homepage', () => {
  for (const page of ['menu', 'info']) {
    const html = applyHead(shell, shopMeta({ shop, items, slug: 'cafe14', page }));
    assert.ok(html.includes('<link rel="canonical" href="https://menuzo.lk/cafe14" />'));
    assert.ok(!html.includes('href="https://menuzo.lk/"'), 'the homepage canonical is removed');
    assert.equal((html.match(/rel="canonical"/g) || []).length, 1);
    assert.equal((html.match(/<title>/g) || []).length, 1);
    assert.equal((html.match(/name="description"/g) || []).length, 1);
    assert.equal((html.match(/property="og:image"/g) || []).length, 1);
    assert.ok(html.includes('<title>Cafe 14 Menu &amp; Prices, Colombo 03 | Menuzo</title>'));
    assert.ok(html.includes('content="index, follow'));
  }
});

test('shop structured data lists the menu, prices, hours and safe links only', () => {
  const html = applyHead(shell, shopMeta({ shop, items, slug: 'cafe14', page: 'menu' }));
  const [ld] = jsonLdBlocks(html);
  const restaurant = ld['@graph'][0];
  assert.equal(restaurant['@type'], 'Restaurant');
  assert.equal(restaurant.url, 'https://menuzo.lk/cafe14');
  assert.equal(restaurant.address.addressCountry, 'LK');
  assert.deepEqual(restaurant.sameAs, ['https://www.instagram.com/cafe14', 'https://facebook.com/cafe14']);
  assert.equal(restaurant.openingHoursSpecification.length, 1, 'closed days are left out');
  assert.equal(restaurant.openingHoursSpecification[0].dayOfWeek, 'https://schema.org/Monday');
  const sections = restaurant.hasMenu.hasMenuSection;
  assert.deepEqual(sections.map((s) => s.name), ['Kottu', 'Drinks']);
  const first = sections[0].hasMenuItem[0];
  assert.equal(first.offers.price, '1000.00');
  assert.equal(first.offers.priceCurrency, 'LKR');
  assert.equal(sections[0].hasMenuItem[1].offers.availability, 'https://schema.org/OutOfStock');
  assert.equal(first.url, `https://menuzo.lk/cafe14/food/${FOOD_ID}`);
});

test('unfinished shops and owner pages are kept out of search', () => {
  const thin = applyHead(shell, shopMeta({ shop, items: items.slice(0, 2), slug: 'cafe14', page: 'menu' }));
  assert.ok(thin.includes('content="noindex, follow"'));
  assert.ok(!thin.includes('rel="canonical"'));
  assert.equal(jsonLdBlocks(thin).length, 0);
  const owner = applyHead(shell, shopMeta({ shop, items, slug: 'cafe14', page: 'owner' }));
  assert.ok(owner.includes('content="noindex, follow"'));
});

test('dish pages get their own title, canonical and breadcrumbs', () => {
  const html = applyHead(shell, shopMeta({ shop, items, slug: 'cafe14', page: 'food', food: items[0] }));
  assert.ok(html.includes(`<link rel="canonical" href="https://menuzo.lk/cafe14/food/${FOOD_ID}" />`));
  assert.ok(html.includes('<title>Dish 0 (Rs 1,000) | Cafe 14 Menu</title>'));
  const [ld] = jsonLdBlocks(html);
  assert.deepEqual(ld['@graph'].map((n) => n['@type']), ['MenuItem', 'BreadcrumbList']);
});

test('shop text cannot break out of the page head', () => {
  const evil = { ...shop, name: '</script><script>alert(1)</script>"><img src=x>', description: '$& "quoted" <b>' };
  const html = applyHead(shell, shopMeta({ shop: evil, items, slug: 'cafe14', page: 'menu' }));
  assert.ok(!html.includes('<script>alert(1)'));
  assert.ok(!html.includes('<img src=x>'));
  assert.ok(html.includes('&quot;quoted&quot;'));
  assert.equal(jsonLdBlocks(html)[0]['@graph'][0].name, evil.name, 'structured data still holds the exact name');
});

test('Menuzo pages carry their own canonical, and /about-us points at /about', () => {
  const about = applyHead(shell, staticMeta('/about-us', STATIC_PAGES['/about-us']));
  assert.ok(about.includes('<link rel="canonical" href="https://menuzo.lk/about" />'));
  const login = applyHead(shell, staticMeta('/login', STATIC_PAGES['/login']));
  assert.ok(login.includes('noindex'));
  const qr = applyHead(shell, staticMeta('/qr-menu', STATIC_PAGES['/qr-menu']));
  assert.ok(qr.includes('<link rel="canonical" href="https://menuzo.lk/qr-menu" />'));
  assert.ok(jsonLdBlocks(qr)[0]['@graph'].some((n) => n['@type'] === 'Organization'));
});

test('the sitemap lists indexable pages and shop menus once each', () => {
  const xml = buildSitemap([
    { slug: 'cafe14', food_id: null },
    { slug: 'cafe14', food_id: FOOD_ID },
    { slug: 'cafe14', food_id: null },
    { slug: 'login', food_id: null },
    { slug: 'a&b', food_id: 'nope' },
  ]);
  assert.ok(xml.startsWith('<?xml'));
  assert.ok(xml.includes('<loc>https://menuzo.lk/</loc>'));
  assert.ok(xml.includes('<loc>https://menuzo.lk/qr-menu</loc>'));
  assert.ok(!xml.includes('/login<'), 'sign-in pages are left out');
  assert.ok(!xml.includes('/about-us'), 'duplicate addresses are left out');
  assert.equal((xml.match(/<loc>https:\/\/menuzo.lk\/cafe14<\/loc>/g) || []).length, 1);
  assert.ok(xml.includes(`<loc>https://menuzo.lk/cafe14/food/${FOOD_ID}</loc>`));
  assert.ok(xml.includes('<loc>https://menuzo.lk/a%26b</loc>'));
});

test('robots.txt points at the sitemap and blocks signed-in pages', () => {
  const robots = readFileSync(new URL('../public/robots.txt', import.meta.url), 'utf8');
  assert.ok(robots.includes('Sitemap: https://menuzo.lk/sitemap.xml'));
  for (const path of ['/admin-portal', '/dashboard', '/*/settings']) assert.ok(robots.includes(`Disallow: ${path}\n`));
  const vercel = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  assert.equal(vercel.rewrites[0].source, '/sitemap.xml', 'the sitemap rewrite comes before the catch-all');
});
