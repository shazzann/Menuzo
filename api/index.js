// Shop owners write shop and dish names, so escape them before they go into the HTML.
const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));
// Only http(s) images or site-relative paths may go into og:image.
const safeImageUrl = (value) => {
  const url = String(value ?? '');
  if (url.startsWith('/') && !url.startsWith('//')) return url;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : '/food-burger.jpg';
  } catch {
    return '/food-burger.jpg';
  }
};
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'Content-Security-Policy': "frame-ancestors 'self'; object-src 'none'; base-uri 'self'",
};

export default async function handler(req, res) {
  // Vercel sets Host itself; X-Forwarded-Host can be supplied by the client, so it is not trusted.
  const protocol = req.headers['x-forwarded-proto'] === 'http' ? 'http' : 'https';
  const host = req.headers.host;
  
  // The path requested (e.g. /cafe14, or /login)
  // Vercel maps the path to req.url
  const path = req.url.split('?')[0];
  const segments = path.split('/').filter(Boolean);
  
  // Try to fetch the built static HTML
  let html = '';
  
  try {
    // Try reading from filesystem first (fastest, most reliable if packaged correctly)
    const fs = await import('fs');
    const path = await import('path');
    
    // dist/index.html holds the prerendered landing page (scripts/prerender.mjs);
    // every other address gets the empty shell, dist/app.html.
    // Falls back to dist/index.html if the build skipped the prerender step.
    const candidates = [['dist', 'app.html'], ['dist', 'index.html'], ['index.html']];
    for (const parts of candidates) {
      try {
        html = fs.readFileSync(path.join(process.cwd(), ...parts), 'utf-8');
        break;
      } catch {
        // try the next one
      }
    }
    if (!html) throw new Error('No HTML shell found');
  } catch (fsError) {
    try {
      // Fallback to fetching via HTTP
      let response = await fetch(`${protocol}://${host}/app.html`);
      if (!response.ok) response = await fetch(`${protocol}://${host}/index.html`);
      if (response.ok) {
        html = await response.text();
      }
    } catch (err) {
      console.error('Failed to load index.html via fetch:', err);
    }
  }

  // Final fallback (should theoretically never happen if deployed correctly)
  if (!html) {
    html = '<!DOCTYPE html><html><head></head><body><div id="root"></div><script type="module" src="/src/main.tsx"></script></body></html>';
  }

  // Define a list of reserved paths that aren't shop usernames
  const reservedPaths = [
    'login', 'signup', 'contact', 'privacy', 'terms', 'demo', 
    'onboarding', 'dashboard', 'admin', 'company-admin', 'api', 'subscription',
    'admin-login', 'admin-portal', 'brand-book', 'qr-menu', 'digital-menu', 'restaurant-menu'
  ];

  // If there's a first segment and it's not reserved, treat it as a username
  const possibleUsername = segments[0];
  // Food ids are UUIDs; anything else must not reach the database query string.
  const isFoodDetail = segments[1] === 'food' && UUID_PATTERN.test(segments[2] || '');
  const foodId = isFoodDetail ? segments[2] : null;

  if (possibleUsername && !reservedPaths.includes(possibleUsername) && !possibleUsername.includes('.')) {
    const supabaseUrl = process.env.VITE_SUPABASE_URL;
    const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
    
    if (supabaseUrl && anonKey) {
      try {
        const headers = {
          'apikey': anonKey,
          'Authorization': `Bearer ${anonKey}`,
          'Content-Type': 'application/json'
        };

        const shopPromise = fetch(`${supabaseUrl}/rest/v1/rpc/resolve_menu_shop`, {
          method: 'POST', headers, body: JSON.stringify({ p_slug: decodeURIComponent(possibleUsername) }),
        }).then(async response => {
          if (response.ok) return response;
          const error = await response.clone().json().catch(() => ({}));
          if (error.code !== 'PGRST202' && error.code !== '42883') return response;
          return fetch(`${supabaseUrl}/rest/v1/shops?username=eq.${encodeURIComponent(possibleUsername)}&select=name,description,logo,banner,tagline`, { headers });
        });

        let foodPromise = null;
        if (foodId) {
          const foodUrl = `${supabaseUrl}/rest/v1/food_items?id=eq.${encodeURIComponent(foodId)}&select=name,description,tagline,image`;
          foodPromise = fetch(foodUrl, { headers });
        }

        const [shopRes, foodRes] = await Promise.all([shopPromise, foodPromise]);

        let shop = null;
        if (shopRes.ok) {
          const shops = await shopRes.json();
          if (shops && shops.length > 0) shop = shops[0];
        }

        let food = null;
        if (foodRes && foodRes.ok) {
          const foods = await foodRes.json();
          if (foods && foods.length > 0) food = foods[0];
        }

        let title = 'Menuzo | Digital Menu';
        let description = 'Create premium QR menus for your restaurant in minutes.';
        let image = '/food-burger.jpg';

        if (food && shop) {
          title = `${food.name} | ${shop.name}`;
          description = food.description || food.tagline || `Check out ${food.name} at ${shop.name}!`;
          image = food.image || shop.logo || shop.banner || '/food-burger.jpg';
        } else if (shop) {
          title = `${shop.name} | Digital Menu`;
          description = shop.description || shop.tagline || `View the digital menu for ${shop.name} on Menuzo.`;
          image = shop.logo || shop.banner || '/food-burger.jpg';
        }

        if (shop || food) {
          title = escapeHtml(title);
          description = escapeHtml(description);
          image = escapeHtml(safeImageUrl(image));
          // Replacement functions stop "$&"-style patterns in shop text from being expanded.
          const tags = {
            title: () => `<title>${title}</title>`,
            description: () => `<meta name="description" content="${description}" />`,
            ogTitle: () => `<meta property="og:title" content="${title}" />`,
            ogDescription: () => `<meta property="og:description" content="${description}" />`,
            ogImage: () => `<meta property="og:image" content="${image}" />\n    <meta name="twitter:card" content="summary_large_image" />\n    <meta name="twitter:image" content="${image}" />`,
          };
          html = html
            .replace(/<title>.*?<\/title>/, tags.title)
            .replace(/<meta name="description" content=".*?" \/>/, tags.description)
            .replace(/<meta property="og:title" content=".*?" \/>/, tags.ogTitle)
            .replace(/<meta property="og:description" content=".*?" \/>/, tags.ogDescription)
            .replace(/<meta property="og:image" content=".*?" \/>/, tags.ogImage);
        }
      } catch (error) {
        console.error('Error fetching data for OG tags:', error);
      }
    }
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) res.setHeader(name, value);
  res.status(200).send(html);
}
