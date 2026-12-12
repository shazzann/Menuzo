import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { applyHead, classifyPath, DEFAULT_DESCRIPTION, shopMeta, staticMeta } from './_lib/seo.js';

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Content-Security-Policy': "frame-ancestors 'self'; object-src 'none'; base-uri 'self'",
};

const FOOD_FIELDS = 'id,name,description,tagline,category,image,original_price,final_price,is_available';
const MAX_MENU_ITEMS = 300;

// dist/index.html holds the prerendered landing page (scripts/prerender.mjs); every other
// address gets the empty shell, dist/app.html. Falls back to dist/index.html if the build
// skipped the prerender step.
async function loadShell(protocol, host) {
  for (const parts of [['dist', 'app.html'], ['dist', 'index.html'], ['index.html']]) {
    try {
      return readFileSync(join(process.cwd(), ...parts), 'utf-8');
    } catch {
      // try the next one
    }
  }
  try {
    let response = await fetch(`${protocol}://${host}/app.html`);
    if (!response.ok) response = await fetch(`${protocol}://${host}/index.html`);
    if (response.ok) return await response.text();
  } catch (err) {
    console.error('Failed to load the page shell via fetch:', err);
  }
  return '<!DOCTYPE html><html><head></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>';
}

const missingFunction = (error) => error?.code === 'PGRST202' || error?.code === '42883';

// The shop for a menu address, with menu_slug set to its canonical address.
async function fetchShop(supabaseUrl, headers, slug) {
  const rpc = (name) => fetch(`${supabaseUrl}/rest/v1/rpc/${name}`, {
    method: 'POST', headers, body: JSON.stringify({ p_slug: slug.toLowerCase() }),
  });
  const canonical = await rpc('resolve_menu_shop_url');
  if (canonical.ok) return (await canonical.json()) || null;
  if (!missingFunction(await canonical.json().catch(() => ({})))) throw new Error(`resolve_menu_shop_url failed: ${canonical.status}`);
  const resolved = await rpc('resolve_menu_shop');
  if (!resolved.ok) throw new Error(`resolve_menu_shop failed: ${resolved.status}`);
  const rows = await resolved.json();
  return rows?.[0] ? { ...rows[0], menu_slug: rows[0].username || slug } : null;
}

// Only the dishes customers can see: the food_items read policy hides the rest.
async function fetchItems(supabaseUrl, headers, shopId) {
  const url = `${supabaseUrl}/rest/v1/food_items?shop_id=eq.${encodeURIComponent(shopId)}&select=${FOOD_FIELDS}&order=created_at.desc&limit=${MAX_MENU_ITEMS}`;
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`food_items failed: ${response.status}`);
  return response.json();
}

async function fetchFood(supabaseUrl, headers, shopId, foodId) {
  const url = `${supabaseUrl}/rest/v1/food_items?id=eq.${encodeURIComponent(foodId)}&shop_id=eq.${encodeURIComponent(shopId)}&select=${FOOD_FIELDS}&limit=1`;
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`food_items failed: ${response.status}`);
  return (await response.json())?.[0] || null;
}

// Returns { status, meta } for a shop address.
async function shopPage(route) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !anonKey) return { status: 200, meta: { description: DEFAULT_DESCRIPTION, index: false } };
  const headers = { apikey: anonKey, Authorization: `Bearer ${anonKey}`, 'Content-Type': 'application/json' };

  const shop = await fetchShop(supabaseUrl, headers, route.slug);
  if (!shop || !shop.id) return { status: 404, meta: { title: 'Menu not found | Menuzo', index: false } };
  const slug = shop.menu_slug || shop.username || route.slug;
  const items = await fetchItems(supabaseUrl, headers, shop.id);

  if (route.page === 'food') {
    const food = items.find((item) => item.id === route.foodId) || await fetchFood(supabaseUrl, headers, shop.id, route.foodId);
    if (!food) return { status: 404, meta: { title: `Dish not found | ${shop.name || 'Menuzo'}`, index: false } };
    return { status: 200, meta: shopMeta({ shop, items, slug, page: 'food', food }) };
  }
  const meta = shopMeta({ shop, items, slug, page: route.page });
  // Unknown pages under a shop show its menu in the app; send search engines to the menu.
  if (route.page === 'missing') return { status: 200, meta: { ...meta, index: false, jsonLd: null } };
  return { status: 200, meta };
}

export default async function handler(req, res) {
  // Vercel sets Host itself; X-Forwarded-Host can be supplied by the client, so it is not trusted.
  const protocol = req.headers['x-forwarded-proto'] === 'http' ? 'http' : 'https';
  const route = classifyPath(req.url);
  let html = await loadShell(protocol, req.headers.host);

  let status = 200;
  let meta;
  let cacheControl = 'public, max-age=0, s-maxage=300, stale-while-revalidate=600';

  if (route.kind === 'static') {
    meta = staticMeta(route.path, route.page);
  } else if (route.kind === 'shop') {
    try {
      ({ status, meta } = await shopPage(route));
    } catch (error) {
      // Serve the page without shop tags rather than an error; the app loads the menu itself.
      console.error('Error fetching shop for search tags:', error);
      meta = { description: DEFAULT_DESCRIPTION, index: false };
      cacheControl = 'no-store';
    }
  } else {
    // Signed-in pages and addresses that are neither a Menuzo page nor a shop.
    if (route.kind === 'unknown' && route.path.split('/').pop().includes('.')) status = 404;
    meta = { description: DEFAULT_DESCRIPTION, index: false };
    if (route.kind === 'private') cacheControl = 'no-store';
  }
  if (status === 404) cacheControl = 'public, max-age=0, s-maxage=60';

  html = applyHead(html, meta);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', cacheControl);
  if (!meta.index) res.setHeader('X-Robots-Tag', 'noindex, follow');
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) res.setHeader(name, value);
  res.status(status).send(html);
}
