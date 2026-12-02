-- Menuzo QR Generator MVP V1 Migration
-- Adds immutable QR generation metadata history and guarded company-admin RPCs.

BEGIN;

-- 1. Create qr_generation_history table (metadata only; no PDF, no staff ID, no branding snapshot)
CREATE TABLE IF NOT EXISTS public.qr_generation_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  paper_size text NOT NULL CHECK (paper_size IN ('A3', 'A4', 'A5', 'A6')),
  grid_layout text NOT NULL CHECK (grid_layout IN ('1x1', '2x1', '1x2', '2x2', '2x3', '3x3', '3x4', '4x4', '4x5')),
  design_theme text NOT NULL CHECK (design_theme IN ('shop_theme', 'classic')),
  orientation text NOT NULL CHECK (orientation IN ('portrait', 'landscape')),
  cutting_guides boolean NOT NULL DEFAULT false,
  menuzo_footer boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_qr_generation_history_created_at
  ON public.qr_generation_history (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_qr_generation_history_shop_created_at
  ON public.qr_generation_history (shop_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_qr_generation_history_paper_theme
  ON public.qr_generation_history (paper_size, design_theme);

-- 2. Row Level Security (immutable from UI: SELECT and INSERT only for active company admins)
ALTER TABLE public.qr_generation_history ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.qr_generation_history FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.qr_generation_history TO authenticated;
GRANT ALL ON TABLE public.qr_generation_history TO service_role;

DROP POLICY IF EXISTS "Company admins can read QR generation history" ON public.qr_generation_history;
CREATE POLICY "Company admins can read QR generation history"
  ON public.qr_generation_history
  FOR SELECT
  TO authenticated
  USING (public.is_company_billing_admin());

DROP POLICY IF EXISTS "Company admins can create QR generation history" ON public.qr_generation_history;
CREATE POLICY "Company admins can create QR generation history"
  ON public.qr_generation_history
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_company_billing_admin());

-- 3. Guarded shop search RPC for QR Generator (searches shop name, shop ID, owner name)
CREATE OR REPLACE FUNCTION public.admin_search_shops_for_qr(
  p_query text DEFAULT '',
  p_limit integer DEFAULT 20,
  p_offset integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_query text := left(btrim(coalesce(p_query, '')), 120);
  v_limit integer := least(greatest(coalesce(p_limit, 20), 1), 50);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
  v_result jsonb;
BEGIN
  IF NOT public.is_company_billing_admin() THEN
    RAISE EXCEPTION 'Company admin access required.' USING ERRCODE = '42501';
  END IF;

  WITH base AS (
    SELECT
      s.id,
      s.name,
      s.username,
      s.tagline,
      s.logo,
      s.theme,
      coalesce(s.is_open, false) AS is_open,
      coalesce(p.subscription_status, 'active') AS subscription_status,
      coalesce(
        nullif(btrim(u.raw_user_meta_data->>'owner_name'), ''),
        nullif(btrim(u.raw_user_meta_data->>'full_name'), ''),
        nullif(btrim(u.raw_user_meta_data->>'name'), ''),
        nullif(split_part(coalesce(p.email, s.email, ''), '@', 1), ''),
        'Shop Owner'
      ) AS owner_name,
      coalesce(p.email, s.email, '') AS owner_email,
      CASE
        WHEN coalesce(
          p.subscription_plan IN ('plus', 'pro', 'enterprise')
          AND p.subscription_status = 'active'
          AND p.subscription_expires_at > now(),
          false
        ) AND nullif(btrim(c.slug), '') IS NOT NULL
        THEN lower(btrim(c.slug))
        ELSE nullif(lower(btrim(s.username)), '')
      END AS menu_slug
    FROM public.shops s
    LEFT JOIN public.profiles p ON p.id = s.user_id
    LEFT JOIN auth.users u ON u.id = s.user_id
    LEFT JOIN public.shop_custom_urls c ON c.shop_id = s.id
  ),
  evaluated AS (
    SELECT
      b.id,
      b.name,
      b.username,
      b.menu_slug,
      b.tagline,
      b.logo,
      b.theme,
      b.is_open,
      b.subscription_status,
      b.owner_name,
      b.owner_email,
      (
        b.is_open = true
        AND b.subscription_status <> 'cancelled'
        AND b.menu_slug IS NOT NULL
        AND b.menu_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
        AND NOT public.is_reserved_menu_slug(b.menu_slug)
      ) AS is_eligible,
      CASE
        WHEN b.subscription_status = 'cancelled' THEN 'Shop account is inactive or suspended.'
        WHEN b.is_open IS NOT TRUE THEN 'Shop menu is unpublished or closed.'
        WHEN b.menu_slug IS NULL OR b.menu_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' OR public.is_reserved_menu_slug(b.menu_slug)
          THEN 'Shop does not have a valid public menu URL.'
        ELSE NULL
      END AS ineligible_reason
    FROM base b
    WHERE v_query = ''
       OR concat_ws(' ', b.name, b.id::text, b.owner_name, b.owner_email, b.username, b.menu_slug) ILIKE '%' || v_query || '%'
  ),
  page AS (
    SELECT *
    FROM evaluated
    ORDER BY is_eligible DESC, name ASC, id ASC
    LIMIT v_limit
    OFFSET v_offset
  )
  SELECT jsonb_build_object(
    'rows', coalesce((SELECT jsonb_agg(to_jsonb(page)) FROM page), '[]'::jsonb),
    'total', (SELECT count(*) FROM evaluated)
  ) INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_search_shops_for_qr(text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_search_shops_for_qr(text, integer, integer) TO authenticated;

-- 4. Guarded single-shop lookup RPC (used for regeneration with latest branding & validation)
CREATE OR REPLACE FUNCTION public.admin_get_shop_for_qr(
  p_shop_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_row jsonb;
BEGIN
  IF NOT public.is_company_billing_admin() THEN
    RAISE EXCEPTION 'Company admin access required.' USING ERRCODE = '42501';
  END IF;

  IF p_shop_id IS NULL THEN
    RETURN NULL;
  END IF;

  WITH base AS (
    SELECT
      s.id,
      s.name,
      s.username,
      s.tagline,
      s.logo,
      s.theme,
      coalesce(s.is_open, false) AS is_open,
      coalesce(p.subscription_status, 'active') AS subscription_status,
      coalesce(
        nullif(btrim(u.raw_user_meta_data->>'owner_name'), ''),
        nullif(btrim(u.raw_user_meta_data->>'full_name'), ''),
        nullif(btrim(u.raw_user_meta_data->>'name'), ''),
        nullif(split_part(coalesce(p.email, s.email, ''), '@', 1), ''),
        'Shop Owner'
      ) AS owner_name,
      coalesce(p.email, s.email, '') AS owner_email,
      CASE
        WHEN coalesce(
          p.subscription_plan IN ('plus', 'pro', 'enterprise')
          AND p.subscription_status = 'active'
          AND p.subscription_expires_at > now(),
          false
        ) AND nullif(btrim(c.slug), '') IS NOT NULL
        THEN lower(btrim(c.slug))
        ELSE nullif(lower(btrim(s.username)), '')
      END AS menu_slug
    FROM public.shops s
    LEFT JOIN public.profiles p ON p.id = s.user_id
    LEFT JOIN auth.users u ON u.id = s.user_id
    LEFT JOIN public.shop_custom_urls c ON c.shop_id = s.id
    WHERE s.id = p_shop_id
    LIMIT 1
  )
  SELECT to_jsonb(evaluated)
  INTO v_row
  FROM (
    SELECT
      b.id,
      b.name,
      b.username,
      b.menu_slug,
      b.tagline,
      b.logo,
      b.theme,
      b.is_open,
      b.subscription_status,
      b.owner_name,
      b.owner_email,
      (
        b.is_open = true
        AND b.subscription_status <> 'cancelled'
        AND b.menu_slug IS NOT NULL
        AND b.menu_slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
        AND NOT public.is_reserved_menu_slug(b.menu_slug)
      ) AS is_eligible,
      CASE
        WHEN b.subscription_status = 'cancelled' THEN 'Shop account is inactive or suspended.'
        WHEN b.is_open IS NOT TRUE THEN 'Shop menu is unpublished or closed.'
        WHEN b.menu_slug IS NULL OR b.menu_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' OR public.is_reserved_menu_slug(b.menu_slug)
          THEN 'Shop does not have a valid public menu URL.'
        ELSE NULL
      END AS ineligible_reason
    FROM base b
  ) evaluated;

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_shop_for_qr(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_shop_for_qr(uuid) TO authenticated;

-- 5. Guarded paginated history query RPC (20 records per page default, immutable, searchable & filterable)
CREATE OR REPLACE FUNCTION public.admin_list_qr_generation_history(
  p_query text DEFAULT '',
  p_date_from timestamptz DEFAULT NULL,
  p_date_to timestamptz DEFAULT NULL,
  p_paper_size text DEFAULT NULL,
  p_design_theme text DEFAULT NULL,
  p_sort text DEFAULT 'newest',
  p_limit integer DEFAULT 20,
  p_offset integer DEFAULT 0
)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_query text := left(btrim(coalesce(p_query, '')), 120);
  v_paper text := nullif(upper(btrim(coalesce(p_paper_size, ''))), '');
  v_theme text := nullif(lower(btrim(coalesce(p_design_theme, ''))), '');
  v_sort text := CASE WHEN lower(coalesce(p_sort, 'newest')) = 'oldest' THEN 'oldest' ELSE 'newest' END;
  v_limit integer := least(greatest(coalesce(p_limit, 20), 1), 50);
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
  v_result jsonb;
BEGIN
  IF NOT public.is_company_billing_admin() THEN
    RAISE EXCEPTION 'Company admin access required.' USING ERRCODE = '42501';
  END IF;

  WITH matching AS (
    SELECT
      h.id,
      h.shop_id,
      s.name AS shop_name,
      h.paper_size,
      h.grid_layout,
      h.design_theme,
      h.orientation,
      h.cutting_guides,
      h.menuzo_footer,
      h.created_at
    FROM public.qr_generation_history h
    JOIN public.shops s ON s.id = h.shop_id
    WHERE (v_query = '' OR s.name ILIKE '%' || v_query || '%')
      AND (p_date_from IS NULL OR h.created_at >= p_date_from)
      AND (p_date_to IS NULL OR h.created_at <= p_date_to)
      AND (v_paper IS NULL OR v_paper = 'ALL' OR h.paper_size = v_paper)
      AND (v_theme IS NULL OR v_theme = 'all' OR h.design_theme = v_theme)
  ),
  page AS (
    SELECT *
    FROM matching
    ORDER BY
      CASE WHEN v_sort = 'oldest' THEN created_at END ASC,
      CASE WHEN v_sort = 'newest' THEN created_at END DESC,
      id DESC
    LIMIT v_limit
    OFFSET v_offset
  )
  SELECT jsonb_build_object(
    'rows', coalesce((SELECT jsonb_agg(to_jsonb(page)) FROM page), '[]'::jsonb),
    'total', (SELECT count(*) FROM matching)
  ) INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_list_qr_generation_history(text, timestamptz, timestamptz, text, text, text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_qr_generation_history(text, timestamptz, timestamptz, text, text, text, integer, integer) TO authenticated;

-- 6. Guarded history record creation RPC (enforces server-side shop eligibility & valid configuration)
CREATE OR REPLACE FUNCTION public.admin_create_qr_generation_record(
  p_shop_id uuid,
  p_paper_size text,
  p_grid_layout text,
  p_design_theme text,
  p_orientation text,
  p_cutting_guides boolean,
  p_menuzo_footer boolean
)
RETURNS public.qr_generation_history
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_shop jsonb;
  v_record public.qr_generation_history%ROWTYPE;
BEGIN
  IF NOT public.is_company_billing_admin() THEN
    RAISE EXCEPTION 'Company admin access required.' USING ERRCODE = '42501';
  END IF;

  v_shop := public.admin_get_shop_for_qr(p_shop_id);
  IF v_shop IS NULL THEN
    RAISE EXCEPTION 'Selected shop does not exist.' USING ERRCODE = 'P0001';
  END IF;

  IF coalesce((v_shop->>'is_eligible')::boolean, false) IS NOT TRUE THEN
    RAISE EXCEPTION '%', coalesce(v_shop->>'ineligible_reason', 'Selected shop is unavailable for QR generation.')
      USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.qr_generation_history (
    shop_id,
    paper_size,
    grid_layout,
    design_theme,
    orientation,
    cutting_guides,
    menuzo_footer
  ) VALUES (
    p_shop_id,
    upper(btrim(p_paper_size)),
    lower(btrim(p_grid_layout)),
    lower(btrim(p_design_theme)),
    lower(btrim(p_orientation)),
    coalesce(p_cutting_guides, false),
    coalesce(p_menuzo_footer, true)
  )
  RETURNING * INTO v_record;

  RETURN v_record;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_create_qr_generation_record(uuid, text, text, text, text, boolean, boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_create_qr_generation_record(uuid, text, text, text, text, boolean, boolean) TO authenticated;

COMMIT;
