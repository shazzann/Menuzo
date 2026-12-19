import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

function load(path) {
  const source = readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const module = { exports: {} };
  vm.runInNewContext(outputText, { module, exports: module.exports, Intl, Date, Number, Math, require(name) { throw new Error(`unexpected ${name}`); } });
  return module.exports;
}

const cards = load('src/lib/shop-cards.ts');
const now = Date.parse('2026-12-19T06:00:00Z');
const future = '2027-01-31T18:29:59Z';
const past = '2026-12-01T18:29:59Z';

const row = (over = {}) => ({
  shop_id: 's1', name: 'Cafe One', username: 'cafe', location: 'Kandy', contact_number: null,
  logo: null, banner: null, theme: { primary: '#111111', secondary: '#222222', accent: '#0EA5E9' },
  created_at: '2026-11-01T00:00:00Z', owner_email: 'owner@example.test',
  subscription_plan: 'plus', subscription_status: 'active', subscription_expires_at: future,
  items_count: '12', categories_count: '3', monthly_views: '845', total_views: '2000', qr_scans: '40',
  ...over,
});

test('status comes from the subscription, not a default', () => {
  assert.equal(cards.shopCardStatus(row(), now), 'active');
  assert.equal(cards.shopCardStatus(row({ subscription_expires_at: past }), now), 'expired');
  assert.equal(cards.shopCardStatus(row({ subscription_status: 'cancelled' }), now), 'suspended');
  assert.equal(cards.shopCardStatus(row({ subscription_status: 'cancelled', subscription_expires_at: past }), now), 'suspended');
  assert.equal(cards.shopCardStatus(row({ subscription_expires_at: null }), now), 'expired');
  // Free never expires.
  assert.equal(cards.shopCardStatus(row({ subscription_plan: 'free', subscription_status: 'cancelled', subscription_expires_at: past }), now), 'active');
});

test('plan is the real slug; pro reads as plus', () => {
  assert.equal(cards.shopCardPlan('pro'), 'plus');
  assert.equal(cards.shopCardPlan(' Enterprise '), 'enterprise');
  assert.equal(cards.shopCardPlan('gold'), 'gold');
  assert.equal(cards.shopCardPlan(null), 'free');
});

test('expiry shows the Sri Lanka date for paid plans only', () => {
  assert.equal(cards.shopCardExpiry(row()), '31 Jan 2027');
  assert.equal(cards.shopCardExpiry(row({ subscription_plan: 'free' })), 'No expiry');
  assert.equal(cards.shopCardExpiry(row({ subscription_expires_at: null })), 'No expiry');
});

test('maps counts and views from the database row', () => {
  const shop = cards.toManagedShop(row(), now);
  assert.equal(shop.plan, 'plus');
  assert.equal(shop.status, 'active');
  assert.equal(shop.menuItems, 12);
  assert.equal(shop.categories, 3);
  assert.equal(shop.monthlyViews, 845);
  assert.equal(shop.owner, 'owner');
  assert.equal(shop.theme.accent, '#0EA5E9');
});

test('missing counts show zero', () => {
  const shop = cards.toManagedShop(row({ items_count: null, categories_count: undefined, monthly_views: null }), now);
  assert.equal(shop.menuItems, 0);
  assert.equal(shop.categories, 0);
  assert.equal(shop.monthlyViews, 0);
});
