-- Shop Details page in the company admin portal (DEV-11).
-- 1. admin_get_shop_details(): owner, shop, subscription, menu stats, daily views and
--    food images for one shop. Owner profiles, daily stats and auth data are hidden
--    from admins by RLS, so the page showed placeholder values.
-- 2. Activity and sign-in history. Nothing recorded menu edits or sign-ins before, so
--    two small logs start here, and admin_get_shop_activity() combines them with the
--    payment, subscription and URL records that already exist.

BEGIN;

-- ---------------------------------------------------------------------------
-- Shop details
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_get_shop_details(p_shop_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_shop public.shops%ROWTYPE;
  v_profile public.profiles%ROWTYPE;
  v_meta jsonb;
  v_phone text;
  v_period_start timestamptz;
  v_last_paid timestamptz;
  r record;
  v_today date := (now() AT TIME ZONE 'Asia/Colombo')::date;
BEGIN
  IF NOT public.is_company_billing_admin() THEN
    RAISE EXCEPTION 'Company admin access required.' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_shop FROM public.shops WHERE id = p_shop_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'This shop is no longer available.'; END IF;
  SELECT * INTO v_profile FROM public.profiles WHERE id = v_shop.user_id;
  SELECT u.raw_user_meta_data, nullif(btrim(u.phone), '') INTO v_meta, v_phone
  FROM auth.users u WHERE u.id = v_shop.user_id;

  -- Start of the current unbroken run of paid periods. Each approved payment covers
  -- the months before its activated_until; runs break where periods do not touch.
  FOR r IN
    SELECT activated_until, months, reviewed_at FROM public.billing_payment_requests
    WHERE user_id = v_shop.user_id AND status = 'approved' AND activated_until IS NOT NULL
    ORDER BY activated_until DESC
  LOOP
    v_last_paid := coalesce(v_last_paid, r.reviewed_at);
    IF v_period_start IS NULL THEN
      v_period_start := least(r.activated_until - make_interval(months => r.months), coalesce(r.reviewed_at, now()));
    ELSIF r.activated_until >= v_period_start - interval '1 day' THEN
      v_period_start := least(v_period_start, r.activated_until - make_interval(months => r.months), coalesce(r.reviewed_at, now()));
    ELSE
      EXIT;
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'shop', jsonb_build_object(
      'id', v_shop.id, 'name', v_shop.name, 'username', v_shop.username,
      'menu_slug', coalesce((SELECT c.slug FROM public.shop_custom_urls c WHERE c.shop_id = p_shop_id), nullif(btrim(v_shop.username), '')),
      'location', v_shop.location, 'contact_number', v_shop.contact_number,
      'created_at', v_shop.created_at, 'is_open', coalesce(v_shop.is_open, true),
      'total_views', coalesce(v_shop.view_count, 0), 'total_qr_scans', coalesce(v_shop.qr_scan_count, 0)),
    'owner', jsonb_build_object(
      'email', v_profile.email,
      'name', nullif(btrim(coalesce(v_meta->>'full_name', v_meta->>'name', '')), ''),
      'phone', v_phone,
      'joined_at', v_profile.created_at),
    'subscription', jsonb_build_object(
      'plan', v_profile.subscription_plan,
      'status', v_profile.subscription_status,
      'expires_at', v_profile.subscription_expires_at,
      'period_start', v_period_start,
      'last_payment_at', v_last_paid),
    'menu', (
      SELECT jsonb_build_object(
        'items', count(*),
        'categories', count(DISTINCT nullif(btrim(f.category), '')),
        'special_offers', count(*) FILTER (WHERE coalesce(f.is_special_offer, false)),
        -- Hidden by the owner, unavailable for now, or over the Free plan limit: each item once.
        'hidden_or_unavailable', count(*) FILTER (WHERE f.is_available IS FALSE
          OR f.unavailable_until > now()
          OR f.id IN (SELECT public.plan_hidden_food_item_ids(p_shop_id))))
      FROM public.food_items f WHERE f.shop_id = p_shop_id),
    'daily_stats', coalesce((
      SELECT jsonb_agg(jsonb_build_object('date', d.date, 'views', coalesce(d.views, 0), 'qr_scans', coalesce(d.qr_scans, 0)) ORDER BY d.date)
      FROM public.shop_daily_stats d
      WHERE d.shop_id = p_shop_id AND d.date > v_today - 60), '[]'::jsonb),
    'images', coalesce((
      SELECT jsonb_agg(jsonb_build_object('id', i.id, 'name', i.name, 'category', i.category, 'image', i.image) ORDER BY i.created_at DESC, i.id)
      FROM (SELECT * FROM public.food_items
            WHERE shop_id = p_shop_id AND nullif(btrim(image), '') IS NOT NULL
            ORDER BY created_at DESC, id LIMIT 200) i), '[]'::jsonb)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_shop_details(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_shop_details(uuid) TO authenticated;

-- ---------------------------------------------------------------------------
-- Activity log for menu and shop changes
-- ---------------------------------------------------------------------------
-- No foreign key: rows are written while a shop's items are being deleted with it.
CREATE TABLE IF NOT EXISTS public.shop_activity_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id uuid NOT NULL,
  actor_id uuid,
  event_type text NOT NULL,
  description text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS shop_activity_events_shop_time ON public.shop_activity_events (shop_id, created_at DESC);
ALTER TABLE public.shop_activity_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.shop_activity_events FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.shop_activity_events TO service_role;

CREATE OR REPLACE FUNCTION public.log_food_item_activity()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp' AS $$
DECLARE
  v_row public.food_items%ROWTYPE := CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
  v_changed text[] := '{}';
  v_type text;
  v_text text;
BEGIN
  -- Items removed together with their shop leave nothing to report.
  IF NOT EXISTS (SELECT 1 FROM public.shops WHERE id = v_row.shop_id) THEN RETURN NULL; END IF;

  IF TG_OP = 'INSERT' THEN
    v_type := 'item_added';
    v_text := format('Added %s', NEW.name) || coalesce(' to ' || nullif(btrim(NEW.category), ''), '');
  ELSIF TG_OP = 'DELETE' THEN
    v_type := 'item_deleted';
    v_text := format('Deleted %s', OLD.name);
  ELSE
    IF NEW.name IS DISTINCT FROM OLD.name THEN v_changed := array_append(v_changed, 'name'); END IF;
    IF NEW.description IS DISTINCT FROM OLD.description OR NEW.tagline IS DISTINCT FROM OLD.tagline THEN v_changed := array_append(v_changed, 'description'); END IF;
    IF NEW.image IS DISTINCT FROM OLD.image THEN v_changed := array_append(v_changed, 'image'); END IF;
    IF NEW.original_price IS DISTINCT FROM OLD.original_price OR NEW.final_price IS DISTINCT FROM OLD.final_price
       OR NEW.discount IS DISTINCT FROM OLD.discount OR NEW.pricing_type IS DISTINCT FROM OLD.pricing_type THEN v_changed := array_append(v_changed, 'price'); END IF;
    IF NEW.category IS DISTINCT FROM OLD.category THEN v_changed := array_append(v_changed, 'category'); END IF;
    IF NEW.is_special_offer IS DISTINCT FROM OLD.is_special_offer THEN v_changed := array_append(v_changed, 'special offer'); END IF;

    IF cardinality(v_changed) > 0 THEN
      v_type := 'item_edited';
      v_text := format('Edited %s (%s)', NEW.name, array_to_string(v_changed, ', '));
    ELSIF NEW.is_available IS DISTINCT FROM OLD.is_available OR NEW.unavailable_until IS DISTINCT FROM OLD.unavailable_until THEN
      v_type := 'availability_changed';
      v_text := CASE
        WHEN NEW.is_available IS FALSE THEN format('Hid %s from the menu', NEW.name)
        WHEN NEW.unavailable_until > now() THEN format('Marked %s unavailable for now', NEW.name)
        ELSE format('Marked %s available', NEW.name) END;
    ELSE
      RETURN NULL;
    END IF;
  END IF;

  INSERT INTO public.shop_activity_events (shop_id, actor_id, event_type, description, details)
  VALUES (v_row.shop_id, auth.uid(), v_type, v_text,
          jsonb_build_object('item_id', v_row.id, 'item', v_row.name, 'changed', to_jsonb(v_changed)));
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.log_shop_activity()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp' AS $$
DECLARE
  v_changed text[] := '{}';
BEGIN
  IF TG_OP = 'DELETE' THEN
    DELETE FROM public.shop_activity_events WHERE shop_id = OLD.id;
    RETURN NULL;
  END IF;

  -- Only colour changes count; the theme also stores QR and onboarding settings.
  IF (NEW.theme->>'primary', NEW.theme->>'secondary', NEW.theme->>'accent')
     IS DISTINCT FROM (OLD.theme->>'primary', OLD.theme->>'secondary', OLD.theme->>'accent') THEN
    INSERT INTO public.shop_activity_events (shop_id, actor_id, event_type, description, details)
    VALUES (NEW.id, auth.uid(), 'theme_changed', 'Changed the shop theme colours',
            jsonb_build_object('from', jsonb_build_object('primary', OLD.theme->>'primary', 'secondary', OLD.theme->>'secondary', 'accent', OLD.theme->>'accent'),
                               'to', jsonb_build_object('primary', NEW.theme->>'primary', 'secondary', NEW.theme->>'secondary', 'accent', NEW.theme->>'accent')));
  END IF;

  IF NEW.category_order IS DISTINCT FROM OLD.category_order THEN
    INSERT INTO public.shop_activity_events (shop_id, actor_id, event_type, description)
    VALUES (NEW.id, auth.uid(), 'categories_updated', 'Changed the menu category order');
  END IF;

  IF NEW.name IS DISTINCT FROM OLD.name THEN v_changed := array_append(v_changed, 'name'); END IF;
  IF NEW.tagline IS DISTINCT FROM OLD.tagline OR NEW.description IS DISTINCT FROM OLD.description THEN v_changed := array_append(v_changed, 'description'); END IF;
  IF NEW.logo IS DISTINCT FROM OLD.logo THEN v_changed := array_append(v_changed, 'logo'); END IF;
  IF NEW.banner IS DISTINCT FROM OLD.banner THEN v_changed := array_append(v_changed, 'banner'); END IF;
  IF NEW.location IS DISTINCT FROM OLD.location THEN v_changed := array_append(v_changed, 'location'); END IF;
  IF NEW.contact_number IS DISTINCT FROM OLD.contact_number OR NEW.email IS DISTINCT FROM OLD.email
     OR NEW.contacts IS DISTINCT FROM OLD.contacts THEN v_changed := array_append(v_changed, 'contact details'); END IF;
  IF NEW.instagram IS DISTINCT FROM OLD.instagram OR NEW.facebook IS DISTINCT FROM OLD.facebook
     OR NEW.website IS DISTINCT FROM OLD.website THEN v_changed := array_append(v_changed, 'social links'); END IF;
  IF NEW.opening_hours IS DISTINCT FROM OLD.opening_hours THEN v_changed := array_append(v_changed, 'opening hours'); END IF;
  IF NEW.is_open IS DISTINCT FROM OLD.is_open THEN v_changed := array_append(v_changed, CASE WHEN NEW.is_open THEN 'opened the menu' ELSE 'closed the menu' END); END IF;
  IF NEW.username IS DISTINCT FROM OLD.username THEN v_changed := array_append(v_changed, 'shop link'); END IF;

  IF cardinality(v_changed) > 0 THEN
    INSERT INTO public.shop_activity_events (shop_id, actor_id, event_type, description, details)
    VALUES (NEW.id, auth.uid(), 'shop_info_updated', format('Updated shop info (%s)', array_to_string(v_changed, ', ')),
            jsonb_build_object('changed', to_jsonb(v_changed)));
  END IF;
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.log_food_item_activity(), public.log_shop_activity() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS log_food_item_activity ON public.food_items;
CREATE TRIGGER log_food_item_activity AFTER INSERT OR UPDATE OR DELETE ON public.food_items
  FOR EACH ROW EXECUTE FUNCTION public.log_food_item_activity();

-- Not on view_count / qr_scan_count, which change on every menu visit.
DROP TRIGGER IF EXISTS log_shop_activity ON public.shops;
CREATE TRIGGER log_shop_activity
  AFTER UPDATE OF name, tagline, description, logo, banner, location, contact_number, email, contacts,
    instagram, facebook, website, opening_hours, is_open, username, theme, category_order
  ON public.shops FOR EACH ROW EXECUTE FUNCTION public.log_shop_activity();
DROP TRIGGER IF EXISTS log_shop_deleted ON public.shops;
CREATE TRIGGER log_shop_deleted AFTER DELETE ON public.shops
  FOR EACH ROW EXECUTE FUNCTION public.log_shop_activity();

-- ---------------------------------------------------------------------------
-- Sign-in history
-- ---------------------------------------------------------------------------
-- Supabase removes a session when its owner signs out, so each new session is copied
-- here to keep the history. No IP address is kept.
CREATE TABLE IF NOT EXISTS public.owner_sign_ins (
  session_id uuid PRIMARY KEY,
  user_id uuid NOT NULL,
  signed_in_at timestamptz NOT NULL,
  user_agent text
);
CREATE INDEX IF NOT EXISTS owner_sign_ins_user_time ON public.owner_sign_ins (user_id, signed_in_at DESC);
ALTER TABLE public.owner_sign_ins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.owner_sign_ins FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.owner_sign_ins TO service_role;

CREATE OR REPLACE FUNCTION public.record_owner_sign_in()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp' AS $$
BEGIN
  INSERT INTO public.owner_sign_ins (session_id, user_id, signed_in_at, user_agent)
  VALUES (NEW.id, NEW.user_id, coalesce(NEW.created_at, now()), left(NEW.user_agent, 500))
  ON CONFLICT (session_id) DO NOTHING;
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  -- Never block a sign-in because the history could not be written.
  RETURN NULL;
END;
$$;
REVOKE ALL ON FUNCTION public.record_owner_sign_in() FROM PUBLIC, anon, authenticated;

DO $$
BEGIN
  DROP TRIGGER IF EXISTS record_owner_sign_in ON auth.sessions;
  CREATE TRIGGER record_owner_sign_in AFTER INSERT ON auth.sessions
    FOR EACH ROW EXECUTE FUNCTION public.record_owner_sign_in();
  INSERT INTO public.owner_sign_ins (session_id, user_id, signed_in_at, user_agent)
    SELECT s.id, s.user_id, s.created_at, left(s.user_agent, 500) FROM auth.sessions s
    WHERE s.created_at IS NOT NULL
  ON CONFLICT (session_id) DO NOTHING;
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'Sign-in history will use active sessions only: %', SQLERRM;
END $$;

-- ---------------------------------------------------------------------------
-- Sign-ins and activity for one shop, last 30 days, newest first
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_get_shop_activity(p_shop_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_owner uuid;
  v_since timestamptz := now() - interval '30 days';
  v_logins jsonb;
  v_activity jsonb;
BEGIN
  IF NOT public.is_company_billing_admin() THEN
    RAISE EXCEPTION 'Company admin access required.' USING ERRCODE = '42501';
  END IF;
  SELECT user_id INTO v_owner FROM public.shops WHERE id = p_shop_id;
  IF v_owner IS NULL THEN RAISE EXCEPTION 'This shop is no longer available.'; END IF;

  -- Kept history plus sessions that are still open (covers sign-ins before the log began).
  WITH sign_ins AS (
    SELECT session_id, signed_in_at, user_agent FROM public.owner_sign_ins
    WHERE user_id = v_owner AND signed_in_at >= v_since
    UNION
    SELECT s.id, s.created_at, s.user_agent FROM auth.sessions s
    WHERE s.user_id = v_owner AND s.created_at >= v_since
  ), latest AS (
    SELECT DISTINCT ON (session_id) session_id, signed_in_at, user_agent
    FROM sign_ins ORDER BY session_id, user_agent NULLS LAST
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object(
      'at', l.signed_in_at, 'user_agent', l.user_agent,
      'active', EXISTS (SELECT 1 FROM auth.sessions s WHERE s.id = l.session_id))
    ORDER BY l.signed_in_at DESC), '[]'::jsonb)
  INTO v_logins FROM (SELECT * FROM latest ORDER BY signed_in_at DESC LIMIT 200) l;

  WITH events AS (
    SELECT e.created_at AS at, e.event_type AS type, e.description,
           e.details || jsonb_build_object('by', CASE WHEN e.actor_id IS NULL THEN NULL
             WHEN e.actor_id = v_owner THEN 'owner' ELSE 'admin' END) AS details
    FROM public.shop_activity_events e
    WHERE e.shop_id = p_shop_id AND e.created_at >= v_since
    UNION ALL
    SELECT r.created_at, 'payment_submitted',
           format('Sent a %s payment of %s %s (%s)', initcap(CASE WHEN lower(r.plan_slug) = 'pro' THEN 'plus' ELSE r.plan_slug END), r.currency, to_char(r.amount, 'FM999,999,990.00'), r.period_label),
           jsonb_build_object('reference', r.transfer_reference, 'by', 'owner')
    FROM public.billing_payment_requests r
    WHERE r.shop_id = p_shop_id AND r.created_at >= v_since
    UNION ALL
    SELECT r.reviewed_at, 'payment_' || r.status,
           CASE WHEN r.status = 'approved'
             THEN format('Payment approved: %s until %s', initcap(CASE WHEN lower(r.plan_slug) = 'pro' THEN 'plus' ELSE r.plan_slug END),
                         to_char(r.activated_until AT TIME ZONE 'Asia/Colombo', 'DD Mon YYYY'))
             ELSE 'Payment rejected' || coalesce(': ' || nullif(btrim(r.rejection_reason), ''), '') END,
           jsonb_build_object('reference', r.transfer_reference, 'by', 'admin')
    FROM public.billing_payment_requests r
    WHERE r.shop_id = p_shop_id AND r.status IN ('approved', 'rejected') AND r.reviewed_at >= v_since
    UNION ALL
    SELECT a.created_at, a.action,
           CASE a.action
             WHEN 'subscription_cancelled' THEN 'Paid access suspended'
             WHEN 'subscription_active' THEN 'Paid access restored'
             WHEN 'subscription_revoked' THEN 'Subscription revoked'
             WHEN 'subscription_expiry_changed' THEN 'Subscription end date changed'
             WHEN 'custom_url_changed' THEN 'Custom menu link changed'
             ELSE replace(initcap(replace(a.action, '_', ' ')), '  ', ' ') END
             || coalesce(': ' || nullif(btrim(a.reason), ''), ''),
           a.details || jsonb_build_object('by', 'admin')
    FROM public.billing_admin_events a
    WHERE a.shop_id = p_shop_id AND a.created_at >= v_since
      AND a.action NOT IN ('approved', 'rejected')
    UNION ALL
    SELECT h.created_at, 'url_added', format('Menu link /%s added', h.slug), jsonb_build_object('slug', h.slug)
    FROM public.shop_url_history h
    WHERE h.shop_id = p_shop_id AND h.created_at >= v_since
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object('at', at, 'type', type, 'description', description, 'details', details)
    ORDER BY at DESC), '[]'::jsonb)
  INTO v_activity FROM (SELECT * FROM events ORDER BY at DESC LIMIT 300) e;

  RETURN jsonb_build_object('logins', v_logins, 'activity', v_activity, 'since', v_since);
END;
$$;

REVOKE ALL ON FUNCTION public.admin_get_shop_activity(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_get_shop_activity(uuid) TO authenticated;

COMMIT;
