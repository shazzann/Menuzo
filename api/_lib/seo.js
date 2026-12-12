// Search-engine tags for every page the server sends: title, description, canonical
// address, robots rules, share previews and structured data (JSON-LD).
// Files under api/_lib are not deployed as their own Vercel functions.

export const SITE_URL = 'https://menuzo.lk';
export const DEFAULT_IMAGE = '/og-menuzo.png';
export const DEFAULT_TITLE = 'Menuzo: QR Menu for Cafés & Restaurants in Sri Lanka';
export const DEFAULT_DESCRIPTION = 'Build a free QR menu for your café or restaurant in Sri Lanka. Update prices and sold-out dishes instantly, with no reprints and no app for your guests.';

// A shop is shown to search engines only once its menu is worth finding: it has a
// name, a location and at least this many dishes customers can see. The same rule is
// in the list_sitemap_menu_urls() database function; change both together.
export const MIN_INDEXABLE_ITEMS = 5;

// The first part of an address that is a Menuzo page, never a shop.
export const RESERVED_PATHS = [
  'about', 'about-us', 'admin', 'admin-login', 'admin-portal', 'api', 'assets', 'brand-book',
  'company-admin', 'contact', 'dashboard', 'demo', 'digital-menu', 'fonts', 'Landing', 'login', 'logo',
  'onboarding', 'privacy', 'qr-menu', 'restaurant-menu', 'signup', 'subscription', 'terms', 'www',
];

// Menuzo's own pages. index: false pages are kept out of search results.
export const STATIC_PAGES = {
  '/': { title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION, index: true, priority: '1.0' },
  '/qr-menu': {
    title: 'QR Code Menu for Restaurants in Sri Lanka | Menuzo',
    description: 'Create a QR code menu for your restaurant or café in Sri Lanka. Guests scan and see your latest dishes and prices, with no app to install. Start free.',
    index: true, priority: '0.9',
  },
  '/digital-menu': {
    title: 'Digital Menu for Cafés & Restaurants in Sri Lanka | Menuzo',
    description: 'Replace printed menus with a digital menu your guests open on their phones. Add photos, change prices and mark dishes sold out instantly. Start free.',
    index: true, priority: '0.9',
  },
  '/restaurant-menu': {
    title: 'Online Restaurant Menu Maker for Sri Lanka | Menuzo',
    description: 'Make an online restaurant menu with photos, categories and prices in LKR, then share it with one QR code. Manage everything from one dashboard.',
    index: true, priority: '0.9',
  },
  '/about': {
    title: 'About Menuzo | Digital QR Menus Made in Sri Lanka',
    description: 'Menuzo helps cafés, restaurants, bakeries and hotels in Sri Lanka publish a menu guests open by scanning a QR code, and keep it up to date in seconds.',
    index: true, priority: '0.6',
  },
  '/contact': {
    title: 'Contact Menuzo | Help with Your QR Menu',
    description: 'Questions about Menuzo, pricing or setting up your QR menu? Get in touch with the Menuzo team in Sri Lanka.',
    index: true, priority: '0.5',
  },
  '/demo': {
    title: 'QR Menu Demo: Try a Live Restaurant Menu | Menuzo',
    description: 'Try a live Menuzo menu the way your guests will: browse categories, open dishes and see prices on your phone.',
    index: true, priority: '0.7',
  },
  '/privacy': {
    title: 'Privacy Policy | Menuzo',
    description: 'How Menuzo collects, uses and protects information about shop owners and the guests who view their menus.',
    index: true, priority: '0.2',
  },
  '/terms': {
    title: 'Terms & Conditions | Menuzo',
    description: 'The terms that apply when you use Menuzo to create and publish a digital menu.',
    index: true, priority: '0.2',
  },
  '/signup': { title: 'Create Your Free QR Menu | Menuzo', description: DEFAULT_DESCRIPTION, index: false },
  '/login': { title: 'Sign In | Menuzo', description: DEFAULT_DESCRIPTION, index: false },
};
STATIC_PAGES['/about-us'] = { ...STATIC_PAGES['/about'], canonicalPath: '/about' };

// Signed-in and internal pages: never shown in search results.
const PRIVATE_PREFIXES = ['/admin', '/admin-login', '/admin-portal', '/company-admin', '/dashboard', '/onboarding', '/subscription', '/brand-book'];
// Shop pages only the owner uses.
const OWNER_SHOP_PAGES = ['dashboard', 'settings', 'menupreview', 'add-food', 'analytics'];

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
));

// JSON inside <script> must not be able to close the tag.
const jsonForScript = (value) => JSON.stringify(value)
  .replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026')
  .replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

const clean = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();

export function truncate(value, max) {
  const text = clean(value);
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:–-]+$/, '')}…`;
}

// Only https/http images or site paths; anything else falls back to the Menuzo image.
export function absoluteImageUrl(value) {
  const url = String(value ?? '').trim();
  if (url.startsWith('/') && !url.startsWith('//')) return `${SITE_URL}${url}`;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.href;
  } catch {
    // fall through
  }
  return `${SITE_URL}${DEFAULT_IMAGE}`;
}

const absoluteUrl = (path) => `${SITE_URL}${path === '/' ? '/' : path}`;
const httpUrl = (value) => {
  try {
    const parsed = new URL(String(value ?? '').trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null;
  } catch {
    return null;
  }
};
// Instagram and Facebook fields may hold a bare handle rather than a link.
const socialUrl = (value, base) => {
  const text = clean(value);
  if (!text) return null;
  const direct = httpUrl(text) || (/^(www\.)?(instagram|facebook)\.com\//i.test(text) ? httpUrl(`https://${text}`) : null);
  if (direct) return direct;
  const handle = text.replace(/^@/, '');
  return /^[A-Za-z0-9._-]{1,60}$/.test(handle) ? `${base}${handle}` : null;
};

export const shopPath = (slug, foodId) => `/${encodeURIComponent(slug)}${foodId ? `/food/${encodeURIComponent(foodId)}` : ''}`;

// What kind of page an address is. Shop lookups happen only for kind 'shop'.
export function classifyPath(rawPath) {
  const path = (String(rawPath || '/').split(/[?#]/)[0].replace(/\/+$/, '') || '/');
  if (STATIC_PAGES[path]) return { kind: 'static', path, page: STATIC_PAGES[path] };
  if (PRIVATE_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) return { kind: 'private', path };
  const segments = path.split('/').filter(Boolean);
  const [slug, page, detail] = segments;
  if (!slug || RESERVED_PATHS.includes(slug) || slug.includes('.')) return { kind: 'unknown', path };
  let decoded;
  try {
    decoded = decodeURIComponent(slug);
  } catch {
    return { kind: 'unknown', path };
  }
  if (OWNER_SHOP_PAGES.includes(page)) return { kind: 'shop', path, slug: decoded, page: 'owner' };
  if (page === 'food') {
    if (!UUID_PATTERN.test(detail || '') || segments.length > 3) return { kind: 'shop', path, slug: decoded, page: 'missing' };
    return { kind: 'shop', path, slug: decoded, page: 'food', foodId: detail.toLowerCase() };
  }
  if (page === 'shop' && segments.length === 2) return { kind: 'shop', path, slug: decoded, page: 'info' };
  if ((!page || page === 'menu') && segments.length <= 2) return { kind: 'shop', path, slug: decoded, page: 'menu' };
  return { kind: 'shop', path, slug: decoded, page: 'missing' };
}

export function isShopIndexable(shop, items) {
  if (!shop || shop.is_open === false) return false;
  return Boolean(clean(shop.name)) && Boolean(clean(shop.location)) && (items?.length ?? 0) >= MIN_INDEXABLE_ITEMS;
}

// The town part of a free-text address: "12 Bakery Lane, Colombo 05, Sri Lanka" → "Colombo 05".
export function shopArea(location) {
  const parts = clean(location).split(',')
    .map((part) => clean(part.replace(/\bsri\s*lanka\b/i, '').replace(/\b\d{5}\b/, '')))
    .filter(Boolean);
  const area = parts.length > 1 ? parts.pop() : parts[0];
  // A part that starts with a house number is a street, not a town.
  return area && area.length <= 25 && /[a-z]/i.test(area) && !/^\d/.test(area) ? area : '';
}

const shopTitle = (shop) => {
  const name = clean(shop.name) || 'Menu';
  const area = shopArea(shop.location);
  const withArea = area ? `${name} Menu & Prices, ${area} | Menuzo` : `${name} Menu & Prices | Menuzo`;
  return withArea.length <= 70 ? withArea : `${name} Menu & Prices | Menuzo`;
};

const shopDescription = (shop, items) => {
  const own = clean(shop.description) || clean(shop.tagline);
  const dishes = (items || []).map((item) => clean(item.name)).filter(Boolean).slice(0, 4);
  const where = clean(shop.location) ? ` in ${clean(shop.location)}` : '';
  const lead = own || `See the full menu for ${clean(shop.name)}${where}, with prices in LKR.`;
  const tail = dishes.length ? ` Popular: ${dishes.join(', ')}.` : '';
  return truncate(`${lead}${tail}`, 160);
};

const priceOf = (item) => {
  const value = Number(item.final_price ?? item.original_price);
  return Number.isFinite(value) && value > 0 ? value.toFixed(2) : null;
};

const menuItemLd = (item, slug) => {
  const price = priceOf(item);
  return {
    '@type': 'MenuItem',
    name: clean(item.name),
    url: absoluteUrl(shopPath(slug, item.id)),
    ...(clean(item.description || item.tagline) ? { description: truncate(item.description || item.tagline, 300) } : {}),
    ...(item.image ? { image: absoluteImageUrl(item.image) } : {}),
    ...(price ? {
      offers: {
        '@type': 'Offer',
        price,
        priceCurrency: 'LKR',
        availability: item.is_available === false ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
      },
    } : {}),
  };
};

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

function openingHoursLd(schedule) {
  if (!Array.isArray(schedule)) return [];
  const today = new Date().toISOString().slice(0, 10);
  return schedule.flatMap((entry) => {
    if (!entry || !entry.isOpen || !TIME.test(entry.openTime || '') || !TIME.test(entry.closeTime || '')) return [];
    if (entry.type === 'regular' && Number.isInteger(entry.dayOfWeek) && DAY_NAMES[entry.dayOfWeek]) {
      return [{ '@type': 'OpeningHoursSpecification', dayOfWeek: `https://schema.org/${DAY_NAMES[entry.dayOfWeek]}`, opens: entry.openTime, closes: entry.closeTime }];
    }
    if (entry.type === 'special' && /^\d{4}-\d{2}-\d{2}$/.test(entry.date || '') && entry.date >= today) {
      return [{ '@type': 'OpeningHoursSpecification', validFrom: entry.date, validThrough: entry.date, opens: entry.openTime, closes: entry.closeTime }];
    }
    return [];
  });
}

const visiblePhone = (shop) => {
  const contacts = Array.isArray(shop.contacts) ? shop.contacts : [];
  const shown = contacts.find((c) => c && c.isVisible !== false && clean(c.number));
  return clean(shown?.number) || clean(shop.contact_number) || null;
};

export function shopJsonLd(shop, items, slug) {
  const url = absoluteUrl(shopPath(slug));
  const sections = new Map();
  for (const item of items || []) {
    if (!clean(item.name)) continue;
    const name = clean(item.category) && item.category !== 'unassigned' ? clean(item.category) : 'Menu';
    if (!sections.has(name)) sections.set(name, []);
    sections.get(name).push(menuItemLd(item, slug));
  }
  const sameAs = [
    socialUrl(shop.instagram, 'https://www.instagram.com/'),
    socialUrl(shop.facebook, 'https://www.facebook.com/'),
    httpUrl(shop.website),
  ].filter(Boolean);
  const hours = openingHoursLd(shop.opening_hours);
  const phone = visiblePhone(shop);
  const images = [shop.banner, shop.logo].filter(Boolean).map(absoluteImageUrl);

  const restaurant = {
    '@type': 'Restaurant',
    '@id': `${url}#restaurant`,
    name: clean(shop.name),
    url,
    ...(clean(shop.description || shop.tagline) ? { description: truncate(shop.description || shop.tagline, 300) } : {}),
    ...(images.length ? { image: images } : {}),
    ...(shop.logo ? { logo: absoluteImageUrl(shop.logo) } : {}),
    ...(clean(shop.location) ? { address: { '@type': 'PostalAddress', streetAddress: clean(shop.location), addressCountry: 'LK' } } : {}),
    ...(phone ? { telephone: phone } : {}),
    ...(hours.length ? { openingHoursSpecification: hours } : {}),
    ...(sameAs.length ? { sameAs } : {}),
    currenciesAccepted: 'LKR',
    hasMenu: {
      '@type': 'Menu',
      '@id': `${url}#menu`,
      name: `${clean(shop.name)} Menu`,
      url,
      inLanguage: 'en-LK',
      hasMenuSection: [...sections].map(([name, menuItems]) => ({ '@type': 'MenuSection', name, hasMenuItem: menuItems })),
    },
  };
  return { '@context': 'https://schema.org', '@graph': [restaurant] };
}

export function foodJsonLd(shop, item, slug) {
  const shopUrl = absoluteUrl(shopPath(slug));
  return {
    '@context': 'https://schema.org',
    '@graph': [
      { ...menuItemLd(item, slug), '@id': `${absoluteUrl(shopPath(slug, item.id))}#item`, isPartOf: { '@id': `${shopUrl}#menu` } },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: clean(shop.name), item: shopUrl },
          { '@type': 'ListItem', position: 2, name: clean(item.name), item: absoluteUrl(shopPath(slug, item.id)) },
        ],
      },
    ],
  };
}

// Head tags for a shop page. slug is the shop's canonical menu address.
export function shopMeta({ shop, items, slug, page, food }) {
  const indexable = isShopIndexable(shop, items);
  if (page === 'owner') {
    return { title: `${clean(shop.name) || 'Shop'} | Menuzo`, description: DEFAULT_DESCRIPTION, index: false };
  }
  if (page === 'food' && food) {
    const price = priceOf(food);
    const lead = clean(food.description) || clean(food.tagline) || `${clean(food.name)} at ${clean(shop.name)}.`;
    return {
      title: truncate(`${clean(food.name)}${price ? ` (Rs ${Number(price).toLocaleString('en-LK')})` : ''} | ${clean(shop.name)} Menu`, 70),
      description: truncate(`${lead}${price ? ` Price: Rs ${Number(price).toLocaleString('en-LK')}.` : ''} See the full menu on Menuzo.`, 160),
      canonicalPath: shopPath(slug, food.id),
      image: food.image || shop.banner || shop.logo,
      type: 'article',
      index: indexable,
      jsonLd: indexable ? foodJsonLd(shop, food, slug) : null,
    };
  }
  return {
    title: shopTitle(shop),
    description: shopDescription(shop, items),
    // The menu, /menu and /shop show the same shop: one address collects the ranking.
    canonicalPath: shopPath(slug),
    image: shop.banner || shop.logo,
    type: 'restaurant.restaurant',
    index: indexable,
    jsonLd: indexable ? shopJsonLd(shop, items, slug) : null,
  };
}

// Tags this module writes; any copy already in the page is removed first.
const MANAGED_TAGS = [
  /<title>[\s\S]*?<\/title>\s*/gi,
  /<meta\s+name="(?:description|robots|googlebot)"[^>]*>\s*/gi,
  /<meta\s+property="og:[^"]*"[^>]*>\s*/gi,
  /<meta\s+name="twitter:[^"]*"[^>]*>\s*/gi,
  /<link\s+rel="canonical"[^>]*>\s*/gi,
  /<script\s+type="application\/ld\+json"[^>]*>[\s\S]*?<\/script>\s*/gi,
];

export function headTags(meta) {
  const title = escapeHtml(meta.title || DEFAULT_TITLE);
  const description = escapeHtml(meta.description || DEFAULT_DESCRIPTION);
  const image = escapeHtml(absoluteImageUrl(meta.image || DEFAULT_IMAGE));
  const lines = [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<meta name="robots" content="${meta.index ? 'index, follow, max-image-preview:large, max-snippet:-1' : 'noindex, follow'}" />`,
  ];
  if (meta.canonicalPath && meta.index) lines.push(`<link rel="canonical" href="${escapeHtml(absoluteUrl(meta.canonicalPath))}" />`);
  if (meta.canonicalPath) lines.push(`<meta property="og:url" content="${escapeHtml(absoluteUrl(meta.canonicalPath))}" />`);
  lines.push(
    `<meta property="og:site_name" content="Menuzo" />`,
    `<meta property="og:locale" content="en_LK" />`,
    `<meta property="og:type" content="${escapeHtml(meta.type || 'website')}" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:image" content="${image}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
    `<meta name="twitter:image" content="${image}" />`,
  );
  for (const block of [].concat(meta.jsonLd || [])) {
    lines.push(`<script type="application/ld+json">${jsonForScript(block)}</script>`);
  }
  return lines.join('\n    ');
}

// Replaces the page's search tags with the ones for meta.
export function applyHead(html, meta) {
  let out = html;
  for (const pattern of MANAGED_TAGS) out = out.replace(pattern, '');
  const tags = headTags(meta);
  return out.includes('</head>') ? out.replace('</head>', () => `    ${tags}\n  </head>`) : `${tags}\n${out}`;
}

export const BRAND_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: 'Menuzo',
      url: `${SITE_URL}/`,
      logo: { '@type': 'ImageObject', url: `${SITE_URL}/logo/apple-touch-icon.png` },
      image: `${SITE_URL}${DEFAULT_IMAGE}`,
      description: DEFAULT_DESCRIPTION,
      areaServed: { '@type': 'Country', name: 'Sri Lanka' },
      // TODO(seo): add Menuzo's official social profile links here as "sameAs".
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: 'Menuzo',
      url: `${SITE_URL}/`,
      inLanguage: 'en-LK',
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
    {
      '@type': 'SoftwareApplication',
      '@id': `${SITE_URL}/#app`,
      name: 'Menuzo',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web',
      url: `${SITE_URL}/`,
      description: DEFAULT_DESCRIPTION,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'LKR', description: 'Free plan' },
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
  ],
};

export function staticMeta(path, page) {
  return {
    title: page.title,
    description: page.description,
    canonicalPath: page.canonicalPath || path,
    index: page.index,
    jsonLd: page.index ? BRAND_JSON_LD : null,
  };
}

const xmlEscape = (value) => String(value).replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]
));

// rows: { slug, food_id? } from list_sitemap_menu_urls().
export function buildSitemap(rows = []) {
  const urls = Object.entries(STATIC_PAGES)
    .filter(([path, page]) => page.index && !page.canonicalPath && path)
    .map(([path, page]) => ({ loc: absoluteUrl(path), priority: page.priority || '0.5' }));
  const seen = new Set(urls.map((u) => u.loc));
  for (const row of rows) {
    const slug = clean(row?.slug);
    if (!slug || RESERVED_PATHS.includes(slug)) continue;
    const foodId = UUID_PATTERN.test(row.food_id || '') ? row.food_id : null;
    const loc = absoluteUrl(shopPath(slug, foodId));
    if (seen.has(loc)) continue;
    seen.add(loc);
    urls.push({ loc, priority: foodId ? '0.6' : '0.8' });
  }
  const body = urls.map((u) => `  <url><loc>${xmlEscape(u.loc)}</loc><priority>${u.priority}</priority></url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}
