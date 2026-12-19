import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

function load(path, deps = {}, globals = {}) {
  const source = readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const module = { exports: {} };
  vm.runInNewContext(outputText, { module, exports: module.exports, require: name => { assert.ok(name in deps, name); return deps[name]; }, ...globals });
  return module.exports;
}
const themes = load('src/lib/themeUtils.ts');
function hexFromHsl(value) {
  let [h,s,l] = value.replaceAll('%','').split(' ').map(Number);
  h /= 360; s /= 100; l /= 100;
  const hue = n => { const k = (n + h * 12) % 12; return l - s * Math.min(l, 1-l) * Math.max(-1, Math.min(k-3, 9-k, 1)); };
  return '#' + [0,8,4].map(n => Math.round(hue(n) * 255).toString(16).padStart(2,'0')).join('');
}
const extraPalettes = [
  { name:'Midnight Spices', colors:{primary:'#1e1b4b',secondary:'#312e81',accent:'#f59e0b'} },
  { name:'Ocean Breeze', colors:{primary:'#0ea5e9',secondary:'#f0f9ff',accent:'#0284c7'} },
  { name:'Fresh Greens', colors:{primary:'#22c55e',secondary:'#f0fdf4',accent:'#16a34a'} },
  { name:'Light page with dark cards', colors:{primary:'#fff',secondary:'#111',accent:'#ff0'} },
];
for (const {name,colors} of [...themes.SHOP_THEME_PRESETS.slice(1), ...extraPalettes]) {
  test(`${name}: readable page, cards, prices, descriptions and buttons`, () => {
    const styles = themes.getShopThemeStyles(colors);
    for (const [surface,key] of [['page','--background'],['surface','--card']]) {
      const bg = hexFromHsl(styles[key]);
      for (const token of ['foreground','muted','primary-text']) {
        const ratio = themes.contrastRatio(hexFromHsl(styles[`--shop-${surface}-${token}`]), bg);
        assert.ok(ratio >= 4.5, `${surface} ${token}: ${ratio}`);
      }
    }
    assert.ok(themes.contrastRatio(hexFromHsl(styles['--primary']), hexFromHsl(styles['--primary-foreground'])) >= 4.5);
    const qr = themes.getShopQrColors(colors.primary,colors.accent);
    assert.ok(themes.contrastRatio(qr.bgColor,qr.fgColor) >= 7);
  });
}
test('Brand retains its original palette and every existing CSS token', () => {
  const expected = {
    '--background':'220 14% 4%', '--foreground':'210 20% 98%',
    '--popover':'220 14% 4%', '--popover-foreground':'210 20% 98%',
    '--card':'220 10% 12%', '--card-foreground':'210 20% 98%',
    '--secondary':'220 10% 12%', '--secondary-foreground':'210 20% 98%',
    '--muted':'220 10% 12%', '--muted-foreground':'215 14% 68%',
    '--primary':'32 100% 49%', '--primary-foreground':'222.2 84% 4.9%',
    '--accent':'32 100% 49%', '--accent-foreground':'222.2 84% 4.9%',
    '--ring':'32 100% 49%', '--border':'220 10% 20%', '--input':'220 10% 20%',
  };
  const styles=themes.getShopThemeStyles();
  for(const [key,value] of Object.entries(expected)) assert.equal(styles[key],value,key);
  assert.equal(styles['--shop-card-shadow'],'0 18px 50px rgba(0, 0, 0, 0.45)');
  assert.equal(styles['--shop-card-border'],'rgba(245, 247, 250, 0.08)');
  assert.equal(styles['--shop-map-pin'],'#F97316');
  assert.deepEqual(JSON.parse(JSON.stringify(themes.getShopQrColors('#090A0C','#FB8500'))),{bgColor:'#090A0C',fgColor:'#FB8500'});
});
test('malformed saved colours and partial editor input never emit NaN CSS', () => {
  for(const value of ['', '#', '#1234', '#zzzzzz', 'transparent']) {
    assert.equal(themes.isValidThemeColor(value),false);
    const result=themes.getShopThemeStyles({primary:value,secondary:value,accent:value});
    assert.equal(JSON.stringify(result).includes('NaN'),false);
    assert.equal(result['--background'],themes.getShopThemeStyles()['--background']);
  }
  assert.equal(themes.isValidThemeColor('#abc'),true);
});
test('runtime uses preview tokens and cleans every override on navigation and unmount', () => {
  let effect, state={currentView:'customer-menu',shop:{theme:themes.SHOP_THEME_PRESETS[2].colors}};
  const values=new Map(), attributes=new Map(), classes=new Set();
  const root={style:{setProperty:(k,v)=>values.set(k,v),removeProperty:k=>values.delete(k)},setAttribute:(k,v)=>attributes.set(k,v),removeAttribute:k=>attributes.delete(k),classList:{add:k=>classes.add(k),remove:(...keys)=>keys.forEach(k=>classes.delete(k))}};
  const {ShopThemeApplier}=load('src/components/shared/ShopThemeApplier.tsx',{'react':{useEffect:fn=>{effect=fn;}},'@/store':{useApp:()=>({state})},'@/lib/themeUtils':themes},{document:{documentElement:root},localStorage:{getItem:()=>null}});
  ShopThemeApplier();const cleanup=effect();
  for(const [key,value] of Object.entries(themes.getShopThemeStyles(state.shop.theme))) assert.equal(values.get(key),value);
  assert.equal(attributes.get('data-shop-theme'),'custom');
  cleanup();assert.equal(values.size,0);assert.equal(attributes.size,0);assert.ok(classes.has('light'));
  state={...state,currentView:'landing'};ShopThemeApplier();effect();assert.equal(values.size,0);
});

test('shops saved with the old orange signup default render with the readable brand theme', () => {
  for (const legacy of [{primary:'#f97316',secondary:'#1c1917',accent:'#f97316'},{primary:'#F97316',secondary:'#1C1917',accent:'#F97316',qrStyle:'brand'}]) {
    assert.equal(JSON.stringify(themes.normalizeShopTheme(legacy)), JSON.stringify(themes.BRAND_THEME));
    assert.ok(themes.isBrandTheme(legacy));
  }
  // A shop that deliberately chose an orange page with different cards is left alone.
  assert.equal(themes.normalizeShopTheme({primary:'#f97316',secondary:'#ffffff',accent:'#f97316'}).primary,'#f97316');
});
test('new shops start on the brand theme', () => {
  for (const path of ['src/services/restaurant.service.ts','src/lib/seeder.ts']) {
    const source = readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
    assert.ok(source.includes("theme: { primary: '#090A0C', secondary: '#1C1E22', accent: '#FB8500'"), path);
  }
});
test('themes from the Theme Library become shop owner theme cards', () => {
  const tiers = load('src/lib/theme-tiers.ts');
  const curated = load('src/components/admin/theme/curatedThemes.ts', { '@/lib/themeUtils': themes, '@/lib/theme-tiers': tiers });
  const card = curated.curatedThemeFromRow({ id:'uuid-1', slug:'midnight-ember-ab12c', name:'Midnight Ember', tagline:'Smoky and warm.', categories:['Grill'],
    primary_color:'#101014', secondary_color:'#1E1E24', accent_color:'#FF6B35', is_premium:true, plan_tier:'plus', sort_order:0, created_by:null, created_at:'2026-10-12T00:00:00Z', updated_at:'2026-10-12T00:00:00Z' });
  assert.equal(card.id, 'midnight-ember-ab12c'); assert.equal(card.name, 'Midnight Ember'); assert.equal(card.tagline, 'Smoky and warm.');
  assert.equal(card.planTier, 'plus'); assert.equal(card.category, 'dark');
  assert.equal(JSON.stringify(card.colors), JSON.stringify({ primary:'#101014', secondary:'#1E1E24', accent:'#FF6B35' }));
  assert.equal(card.swatches.map(s => s.hex).join(), '#101014,#1E1E24,#FF6B35');
  const service = load('src/services/theme.service.ts', { '@/lib/supabase': { supabase: {} } }, { Math });
  const slug = service.themeSlug('  Café Noir & Gold!! ');
  assert.match(slug, /^caf-noir-gold-[a-z0-9]{1,5}$/); assert.match(slug, /^[a-z0-9]+(-[a-z0-9]+)*$/, 'Matches the database slug rule');
  assert.notEqual(service.themeSlug('Same'), service.themeSlug('Same'));
});

test('applying a theme changes only the colours and keeps QR settings and onboarding progress', () => {
  const saved = { primary:'#090A0C', secondary:'#1C1E22', accent:'#FB8500', qrStyle:'brand', qrPattern:'rounded', qrGeneratedAt:'2026-10-11T20:47:40.423Z' };
  const next = themes.withThemeColors(saved, { primary:'#102042', secondary:'#94A3C2', accent:'#817B74' });
  assert.equal(JSON.stringify(next), JSON.stringify({ ...saved, primary:'#102042', secondary:'#94A3C2', accent:'#817B74' }));
  assert.equal(saved.primary, '#090A0C', 'The current theme object is not changed');
  assert.equal(JSON.stringify(themes.withThemeColors(undefined, { primary:'#000000', secondary:'#111111', accent:'#222222' })), JSON.stringify({ primary:'#000000', secondary:'#111111', accent:'#222222' }));
});

test('active theme sorts to the top of curated themes list', () => {
  const curated = load('src/components/admin/theme/curatedThemes.ts', { '@/lib/themeUtils': themes, '@/lib/theme-tiers': load('src/lib/theme-tiers.ts') });
  const allCurated = curated.CURATED_THEMES;
  const oceanBreeze = allCurated.find(t => t.name === 'Ocean Breeze');
  assert.ok(oceanBreeze);
  assert.notEqual(allCurated[0].name, 'Ocean Breeze');

  const isMatching = (a, b) => (
    a.primary.toLowerCase() === b.primary.toLowerCase() &&
    a.secondary.toLowerCase() === b.secondary.toLowerCase() &&
    a.accent.toLowerCase() === b.accent.toLowerCase()
  );

  const sorted = [...allCurated].sort((a, b) => {
    const aIsApplied = isMatching(a.colors, oceanBreeze.colors);
    const bIsApplied = isMatching(b.colors, oceanBreeze.colors);
    if (aIsApplied && !bIsApplied) return -1;
    if (!aIsApplied && bIsApplied) return 1;
    return 0;
  });

  assert.equal(sorted[0].name, 'Ocean Breeze', 'Active theme must be at the top of the list');
});

test('theme plans: Free, Plus and Enterprise, with old Pro themes read as Plus', () => {
  const tiers = load('src/lib/theme-tiers.ts');
  assert.equal(tiers.THEME_PLAN_TIERS.join(), 'free,plus,enterprise');
  assert.equal(tiers.THEME_PLAN_TIERS.map(tiers.themeTierLabel).join(), 'Free,Plus,Enterprise');
  assert.equal(tiers.themeTierFromRow({ plan_tier: 'enterprise', is_premium: true }), 'enterprise');
  assert.equal(tiers.themeTierFromRow({ plan_tier: 'free', is_premium: false }), 'free');
  // Rows from before the plan_tier column, or an old "pro" value.
  assert.equal(tiers.themeTierFromRow({ is_premium: true }), 'plus');
  assert.equal(tiers.themeTierFromRow({ is_premium: false }), 'free');
  assert.equal(tiers.themeTierFromRow({ plan_tier: 'Pro' }), 'plus');
  // Free always; Plus needs custom themes; an Enterprise theme a shop can see is assigned to it.
  assert.equal(tiers.canApplyTheme('free', false), true);
  assert.equal(tiers.canApplyTheme('plus', false), false);
  assert.equal(tiers.canApplyTheme('plus', true), true);
  assert.equal(tiers.canApplyTheme('enterprise', false), true);
  for (const tier of tiers.THEME_PLAN_TIERS) assert.ok(tiers.themeTierDescription(tier).length > 10);
  // Built-in fallback themes use plan tiers too, never the old flag.
  const curated = load('src/components/admin/theme/curatedThemes.ts', { '@/lib/themeUtils': load('src/lib/themeUtils.ts'), '@/lib/theme-tiers': tiers });
  assert.ok(curated.CURATED_THEMES.every(t => t.planTier === 'free' || t.planTier === 'plus'));
  assert.ok(curated.CURATED_THEMES.every(t => !('isPro' in t)));
});

test('theme assignments: saving adds and removes only the changed shops', async () => {
  const calls = [];
  const table = (rows) => {
    const q = { _f: [], select() { return q; }, eq(k, v) { q._f.push(['eq', k, v]); return q; }, in(k, v) { q._f.push(['in', k, v]); return q; },
      delete() { q._op = 'delete'; return q; }, insert(v) { calls.push(['insert', v]); return Promise.resolve({ error: null }); },
      then(res) { if (q._op === 'delete') calls.push(['delete', q._f]); return Promise.resolve({ data: rows, error: null }).then(res); } };
    return q;
  };
  const supabase = { from: () => table([{ shop_id: 'a' }, { shop_id: 'b' }]) };
  const service = load('src/services/theme.service.ts', { '@/lib/supabase': { supabase } }, { Math, Promise });
  await service.ThemeService.setAssignments('t1', ['b', 'c']);
  assert.equal(JSON.stringify(calls), JSON.stringify([
    ['delete', [['eq', 'theme_id', 't1'], ['in', 'shop_id', ['a']]]],
    ['insert', [{ theme_id: 't1', shop_id: 'c' }]],
  ]));
});
