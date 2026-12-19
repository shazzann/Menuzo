-- Run against a disposable copy of the production schema, never production.
-- psql -f tests/theme-plan-tiers-db.sql (after loading the schema and the migrations)
-- Everything runs in one transaction and is rolled back.
\set ON_ERROR_STOP 1
BEGIN;

CREATE FUNCTION pg_temp.check(p_ok boolean, p_message text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF p_ok IS DISTINCT FROM true THEN RAISE EXCEPTION 'FAIL: %', p_message; END IF; END $$;
-- Runs a statement as a signed-in user and returns the error message, or NULL if it worked.
CREATE FUNCTION pg_temp.try_as(p_user uuid, p_sql text) RETURNS text LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claim.sub', p_user::text, true);
  PERFORM set_config('request.jwt.claim.role', 'authenticated', true);
  EXECUTE p_sql;
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN RETURN SQLERRM;
END $$;
-- How many of the test themes this user can see.
CREATE FUNCTION pg_temp.visible_as(p_user uuid) RETURNS text[] LANGUAGE plpgsql AS $$
DECLARE v text[];
BEGIN
  PERFORM set_config('request.jwt.claim.sub', coalesce(p_user::text, ''), true);
  EXECUTE format('SET LOCAL ROLE %I', CASE WHEN p_user IS NULL THEN 'anon' ELSE 'authenticated' END);
  SELECT array_agg(slug ORDER BY slug) INTO v FROM public.shop_themes WHERE slug LIKE 't-%';
  RESET ROLE;
  RETURN coalesce(v, '{}');
END $$;

-- The schema dump has no grants; restore the ones production has.
GRANT SELECT ON public.shop_themes TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.shop_themes TO authenticated;
GRANT SELECT, UPDATE ON public.shops TO authenticated;
-- Production: signed-out requests cannot run the admin check (security hardening).
REVOKE EXECUTE ON FUNCTION public.is_company_billing_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_company_billing_admin() TO authenticated;

CREATE OR REPLACE FUNCTION auth.role() RETURNS text LANGUAGE sql STABLE AS $$
  SELECT coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), 'anon') $$;

INSERT INTO auth.users (id, email, email_confirmed_at) VALUES
  ('f0000000-0000-0000-0000-000000000001', 'free@example.test', now()),
  ('f0000000-0000-0000-0000-000000000002', 'plus@example.test', now()),
  ('f0000000-0000-0000-0000-000000000003', 'ent-a@example.test', now()),
  ('f0000000-0000-0000-0000-000000000004', 'ent-b@example.test', now()),
  ('f0000000-0000-0000-0000-000000000009', 'boss@example.test', now());
INSERT INTO public.profiles (id, email, subscription_plan, subscription_status, subscription_expires_at) VALUES
  ('f0000000-0000-0000-0000-000000000001', 'free@example.test', 'free', 'active', NULL),
  ('f0000000-0000-0000-0000-000000000002', 'plus@example.test', 'plus', 'active', now() + interval '30 days'),
  ('f0000000-0000-0000-0000-000000000003', 'ent-a@example.test', 'enterprise', 'active', now() + interval '30 days'),
  ('f0000000-0000-0000-0000-000000000004', 'ent-b@example.test', 'enterprise', 'active', now() + interval '30 days'),
  ('f0000000-0000-0000-0000-000000000009', 'boss@example.test', 'free', 'active', NULL)
ON CONFLICT (id) DO UPDATE SET subscription_plan = excluded.subscription_plan, subscription_status = excluded.subscription_status,
  subscription_expires_at = excluded.subscription_expires_at;
INSERT INTO public.admins (id, email, is_active) VALUES ('f0000000-0000-0000-0000-000000000009', 'boss@example.test', true);
INSERT INTO public.shops (id, user_id, name) VALUES
  ('e1000000-0000-0000-0000-000000000001', 'f0000000-0000-0000-0000-000000000001', 'Free Shop'),
  ('e1000000-0000-0000-0000-000000000002', 'f0000000-0000-0000-0000-000000000002', 'Plus Shop'),
  ('e1000000-0000-0000-0000-000000000003', 'f0000000-0000-0000-0000-000000000003', 'Enterprise A'),
  ('e1000000-0000-0000-0000-000000000004', 'f0000000-0000-0000-0000-000000000004', 'Enterprise B');

-- An old-style Pro theme written by an older app: becomes Plus.
INSERT INTO public.shop_themes (slug, name, primary_color, secondary_color, accent_color, is_premium)
  VALUES ('t-old-pro', 'Old Pro', '#111111', '#222222', '#333333', true);
INSERT INTO public.shop_themes (slug, name, primary_color, secondary_color, accent_color, plan_tier) VALUES
  ('t-free', 'Free', '#AAAAAA', '#BBBBBB', '#CCCCCC', 'free'),
  ('t-plus', 'Plus', '#101010', '#202020', '#303030', 'plus'),
  ('t-ent-a', 'Ent A', '#A10000', '#A20000', '#A30000', 'enterprise'),
  ('t-ent-b', 'Ent B', '#B10000', '#B20000', '#B30000', 'enterprise');
INSERT INTO public.shop_theme_assignments (theme_id, shop_id)
  SELECT id, 'e1000000-0000-0000-0000-000000000003' FROM public.shop_themes WHERE slug = 't-ent-a';
INSERT INTO public.shop_theme_assignments (theme_id, shop_id)
  SELECT id, 'e1000000-0000-0000-0000-000000000004' FROM public.shop_themes WHERE slug = 't-ent-b';

SELECT pg_temp.check((SELECT plan_tier = 'plus' AND is_premium FROM public.shop_themes WHERE slug = 't-old-pro'), 'old Pro becomes Plus');
SELECT pg_temp.check((SELECT is_premium FROM public.shop_themes WHERE slug = 't-ent-a'), 'enterprise counts as premium for old apps');
UPDATE public.shop_themes SET is_premium = false WHERE slug = 't-old-pro';
SELECT pg_temp.check((SELECT plan_tier FROM public.shop_themes WHERE slug = 't-old-pro') = 'free', 'old app un-premium sets Free');
UPDATE public.shop_themes SET plan_tier = 'plus' WHERE slug = 't-old-pro';
SELECT pg_temp.check((SELECT is_premium FROM public.shop_themes WHERE slug = 't-old-pro'), 'tier change syncs is_premium');

-- Visibility
SELECT pg_temp.check(pg_temp.visible_as(NULL) = '{t-free,t-old-pro,t-plus}', 'anon: ' || pg_temp.visible_as(NULL)::text);
SELECT pg_temp.check(pg_temp.visible_as('f0000000-0000-0000-0000-000000000001') = '{t-free,t-old-pro,t-plus}', 'free shop sees free and plus');
SELECT pg_temp.check(pg_temp.visible_as('f0000000-0000-0000-0000-000000000002') = '{t-free,t-old-pro,t-plus}', 'plus shop sees free and plus');
SELECT pg_temp.check(pg_temp.visible_as('f0000000-0000-0000-0000-000000000003') = '{t-ent-a,t-free,t-old-pro,t-plus}', 'enterprise A sees only its own: ' || pg_temp.visible_as('f0000000-0000-0000-0000-000000000003')::text);
SELECT pg_temp.check(pg_temp.visible_as('f0000000-0000-0000-0000-000000000004') = '{t-ent-b,t-free,t-old-pro,t-plus}', 'enterprise B sees only its own');
SELECT pg_temp.check(pg_temp.visible_as('f0000000-0000-0000-0000-000000000009') = '{t-ent-a,t-ent-b,t-free,t-old-pro,t-plus}', 'admin sees all');

-- Assignments: owners see their own, cannot add any; admins manage them.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', 'f0000000-0000-0000-0000-000000000003', true);
SELECT pg_temp.check((SELECT count(*) FROM public.shop_theme_assignments) = 1, 'owner sees only own assignment');
RESET ROLE;
SELECT pg_temp.check(pg_temp.try_as('f0000000-0000-0000-0000-000000000004',
  $q$SET LOCAL ROLE authenticated; INSERT INTO public.shop_theme_assignments (theme_id, shop_id)
     SELECT 'e1000000-0000-0000-0000-000000000004'::uuid, 'e1000000-0000-0000-0000-000000000004'::uuid WHERE false;
     INSERT INTO public.shop_theme_assignments (theme_id, shop_id) VALUES
     ((SELECT id FROM public.shop_themes WHERE slug = 't-free'), 'e1000000-0000-0000-0000-000000000004')$q$) LIKE '%row-level security%',
  'owner cannot assign themes');
RESET ROLE;

-- Applying themes (as the owner, through the trigger)
CREATE FUNCTION pg_temp.apply(p_user uuid, p_shop uuid, p_slug text) RETURNS text LANGUAGE plpgsql AS $$
DECLARE t public.shop_themes%ROWTYPE;
BEGIN
  SELECT * INTO t FROM public.shop_themes WHERE slug = p_slug;
  RETURN pg_temp.try_as(p_user, format(
    'UPDATE public.shops SET theme = jsonb_build_object(''primary'', %L, ''secondary'', %L, ''accent'', %L) WHERE id = %L',
    t.primary_color, t.secondary_color, t.accent_color, p_shop));
END $$;

SELECT pg_temp.check(pg_temp.apply('f0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 't-free') IS NULL, 'free applies free');
SELECT pg_temp.check(pg_temp.apply('f0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 't-plus') LIKE 'This is a Plus theme%', 'free blocked from plus');
SELECT pg_temp.check(pg_temp.apply('f0000000-0000-0000-0000-000000000001', 'e1000000-0000-0000-0000-000000000001', 't-ent-a') LIKE '%reserved for another shop%', 'free blocked from enterprise');
SELECT pg_temp.check(pg_temp.apply('f0000000-0000-0000-0000-000000000002', 'e1000000-0000-0000-0000-000000000002', 't-plus') IS NULL, 'plus applies plus');
SELECT pg_temp.check(pg_temp.apply('f0000000-0000-0000-0000-000000000002', 'e1000000-0000-0000-0000-000000000002', 't-ent-a') LIKE '%reserved%', 'plus blocked from enterprise');
SELECT pg_temp.check(pg_temp.apply('f0000000-0000-0000-0000-000000000003', 'e1000000-0000-0000-0000-000000000003', 't-plus') IS NULL, 'enterprise applies plus');
SELECT pg_temp.check(pg_temp.apply('f0000000-0000-0000-0000-000000000003', 'e1000000-0000-0000-0000-000000000003', 't-ent-a') IS NULL, 'enterprise A applies own theme');
SELECT pg_temp.check(pg_temp.apply('f0000000-0000-0000-0000-000000000003', 'e1000000-0000-0000-0000-000000000003', 't-ent-b') LIKE '%reserved%', 'enterprise A blocked from B''s theme');
-- Unassigning does not strip a theme already applied; saving QR settings keeps it.
DELETE FROM public.shop_theme_assignments WHERE shop_id = 'e1000000-0000-0000-0000-000000000003';
SELECT pg_temp.check(pg_temp.try_as('f0000000-0000-0000-0000-000000000003',
  $q$UPDATE public.shops SET theme = theme || '{"qrStyle":"dots"}' WHERE id = 'e1000000-0000-0000-0000-000000000003'$q$) IS NULL, 'QR save keeps applied theme');
-- Admin can restyle another owner's shop with any theme.
SELECT pg_temp.check(pg_temp.apply('f0000000-0000-0000-0000-000000000009', 'e1000000-0000-0000-0000-000000000001', 't-ent-b') IS NULL, 'admin restyles other shop');
-- Custom colours that match no library theme are not restricted here.
SELECT pg_temp.check(pg_temp.try_as('f0000000-0000-0000-0000-000000000001',
  $q$UPDATE public.shops SET theme = '{"primary":"#123456","secondary":"#654321","accent":"#ABCDEF"}' WHERE id = 'e1000000-0000-0000-0000-000000000001'$q$) IS NULL, 'custom colours untouched');

-- Deleting a theme or a shop removes its assignments.
DELETE FROM public.shop_themes WHERE slug = 't-ent-b';
SELECT pg_temp.check(NOT EXISTS (SELECT 1 FROM public.shop_theme_assignments WHERE shop_id = 'e1000000-0000-0000-0000-000000000004'), 'assignments removed with theme');

\echo 'PASS theme-plan-tiers-db'
ROLLBACK;
