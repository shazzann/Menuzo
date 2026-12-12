-- Search engine support.
--
-- 1. /about and /about-us are Menuzo pages, so no shop may use them as its menu address.
-- 2. list_sitemap_menu_urls() lists the menu and dish addresses for sitemap.xml: only open
--    shops with a name, a location and at least 5 dishes customers can see. The same rule
--    is MIN_INDEXABLE_ITEMS / isShopIndexable() in api/_lib/seo.js; change both together.
BEGIN;

CREATE OR REPLACE FUNCTION public.is_reserved_menu_slug(p_slug text) RETURNS boolean
    LANGUAGE sql IMMUTABLE
    SET search_path TO 'public', 'pg_temp'
    AS $$
  SELECT lower(p_slug) = ANY (ARRAY[
    'about', 'about-us', 'admin', 'admin-login', 'admin-portal', 'api', 'assets', 'brand-book',
    'company-admin', 'dashboard', 'contact', 'demo', 'digital-menu', 'fonts', 'login', 'logo',
    'onboarding', 'privacy', 'qr-menu', 'restaurant-menu', 'signup', 'sitemap', 'subscription',
    'terms', 'www'
  ]::text[]);
$$;

-- One row per shop menu (food_id null) and one per visible dish.
CREATE OR REPLACE FUNCTION public.list_sitemap_menu_urls()
RETURNS TABLE (slug text, food_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  WITH listed AS (
    SELECT s.id, public.get_shop_menu_url(s.id)->>'menu_slug' AS slug
    FROM public.shops s
    WHERE s.is_open = true
      AND nullif(btrim(s.name), '') IS NOT NULL
      AND nullif(btrim(s.location), '') IS NOT NULL
  ), visible AS (
    SELECT l.slug, f.id AS food_id, f.created_at
    FROM listed l
    JOIN public.food_items f ON f.shop_id = l.id
    WHERE nullif(btrim(l.slug), '') IS NOT NULL
      AND NOT public.is_reserved_menu_slug(l.slug)
      AND public.food_item_is_public(f.id, f.shop_id)
  ), indexable AS (
    SELECT v.slug FROM visible v GROUP BY v.slug HAVING count(*) >= 5
  )
  SELECT i.slug, NULL::uuid FROM indexable i
  UNION ALL
  SELECT v.slug, v.food_id FROM visible v JOIN indexable i ON i.slug = v.slug;
$$;

REVOKE ALL ON FUNCTION public.list_sitemap_menu_urls() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_sitemap_menu_urls() TO anon, authenticated;

COMMIT;
