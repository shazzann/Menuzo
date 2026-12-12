import { buildSitemap } from './_lib/seo.js';

// /sitemap.xml: Menuzo's own pages, then every shop menu and dish search engines may show
// (the rule is in list_sitemap_menu_urls()). Rebuilt at most once an hour per edge cache.
export default async function handler(req, res) {
  let rows = [];
  let cacheControl = 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400';
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
  if (supabaseUrl && anonKey) {
    try {
      const response = await fetch(`${supabaseUrl}/rest/v1/rpc/list_sitemap_menu_urls`, {
        method: 'POST',
        headers: { apikey: anonKey, Authorization: `Bearer ${anonKey}`, 'Content-Type': 'application/json' },
        body: '{}',
      });
      if (!response.ok) throw new Error(`list_sitemap_menu_urls failed: ${response.status}`);
      rows = await response.json();
    } catch (error) {
      // Still list Menuzo's own pages; try the shops again soon.
      console.error('Sitemap shop list failed:', error);
      cacheControl = 'public, max-age=0, s-maxage=300';
    }
  }
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.setHeader('Cache-Control', cacheControl);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.status(200).send(buildSitemap(Array.isArray(rows) ? rows : []));
}
