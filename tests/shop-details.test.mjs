import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

function load(path) {
  const source = readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const module = { exports: {} };
  vm.runInNewContext(outputText, { module, exports: module.exports, Intl, Date, Number, require(name) { throw new Error(`unexpected ${name}`); } });
  return module.exports;
}

const details = load('src/lib/shop-details.ts');
const ua = (value) => JSON.parse(JSON.stringify(details.describeUserAgent(value)));

test('reads device, browser and OS from real user agents', () => {
  assert.deepEqual(ua('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1'),
    { device: 'Mobile', browser: 'Safari', os: 'iOS' });
  assert.deepEqual(ua('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'),
    { device: 'Desktop', browser: 'Chrome', os: 'Windows' });
  assert.deepEqual(ua('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0'),
    { device: 'Desktop', browser: 'Edge', os: 'Windows' });
  assert.deepEqual(ua('Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/24.0 Chrome/117.0.0.0 Mobile Safari/537.36'),
    { device: 'Mobile', browser: 'Samsung Internet', os: 'Android' });
  assert.deepEqual(ua('Mozilla/5.0 (Linux; Android 13; SM-X200) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'),
    { device: 'Tablet', browser: 'Chrome', os: 'Android' });
  assert.deepEqual(ua('Mozilla/5.0 (Macintosh; Intel Mac OS X 14.1; rv:121.0) Gecko/20100101 Firefox/121.0'),
    { device: 'Desktop', browser: 'Firefox', os: 'macOS' });
});

test('unknown user agents stay unknown instead of guessing', () => {
  assert.deepEqual(ua(null), { device: 'Unknown', browser: null, os: null });
  assert.deepEqual(ua('supabase-js/2.0'), { device: 'Unknown', browser: null, os: null });
});

test('dates use Sri Lanka time', () => {
  assert.equal(details.formatDay('2026-12-18T19:00:00Z'), '19 Dec 2026');
  assert.equal(details.formatDay(null), '—');
  assert.equal(details.formatDay(null, 'Not recorded'), 'Not recorded');
  assert.match(details.formatDateTime('2026-12-19T08:35:00Z'), /19 Dec 2026, 2:05\s?pm/i);
});

test('activity labels and menu links', () => {
  assert.equal(details.activityLabel('item_edited'), 'Menu item edited');
  assert.equal(details.activityLabel('payment_approved'), 'Subscription');
  assert.equal(details.activityLabel('something_new'), 'Something new');
  assert.equal(details.shopMenuUrl('paid-cafe', 'https://menuzo.lk/'), 'https://menuzo.lk/paid-cafe');
  assert.equal(details.shopMenuUrl('  ', 'https://menuzo.lk'), null);
});
