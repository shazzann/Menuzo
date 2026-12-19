-- Real data for the Shop Management cards in the company admin portal (DEV-10).
-- Owner profiles and daily stats are readable only by their owner, so the admin list
-- could not see plans, expiry or views and showed every shop as Free and Active.
-- This returns, for every shop: its theme, the owner's plan, status and expiry,
-- item and category counts, and page views for the current month (Sri Lanka time).

CREATE OR REPLACE FUNCTION public.admin_list_shop_cards()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_month_start date := date_trunc('month', now() AT TIME ZONE 'Asia/Colombo')::date;
  v_result jsonb;
BEGIN
  IF NOT public.is_company_billing_admin() THEN
    RAISE EXCEPTION 'Company admin access required.' USING ERRCODE = '42501';
  END IF;

  WITH items AS (
    SELECT f.shop_id,
           count(*) AS items_count,
           count(DISTINCT nullif(btrim(f.category), '')) AS categories_count
    FROM public.food_items f
    GROUP BY f.shop_id
  ), views AS (
    SELECT d.shop_id, sum(coalesce(d.views, 0)) AS monthly_views
    FROM public.shop_daily_stats d
    WHERE d.date >= v_month_start
    GROUP BY d.shop_id
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'shop_id', s.id,
      'name', s.name,
      'username', s.username,
      'location', s.location,
      'contact_number', s.contact_number,
      'logo', s.logo,
      'banner', s.banner,
      'theme', s.theme,
      'created_at', s.created_at,
      'owner_email', p.email,
      'subscription_plan', p.subscription_plan,
      'subscription_status', p.subscription_status,
      'subscription_expires_at', p.subscription_expires_at,
      'items_count', coalesce(i.items_count, 0),
      'categories_count', coalesce(i.categories_count, 0),
      'monthly_views', coalesce(v.monthly_views, 0),
      'total_views', coalesce(s.view_count, 0),
      'qr_scans', coalesce(s.qr_scan_count, 0)
    ) ORDER BY s.created_at DESC, s.id), '[]'::jsonb)
  INTO v_result
  FROM public.shops s
  LEFT JOIN public.profiles p ON p.id = s.user_id
  LEFT JOIN items i ON i.shop_id = s.id
  LEFT JOIN views v ON v.shop_id = s.id;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_shop_cards() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_list_shop_cards() TO authenticated;
