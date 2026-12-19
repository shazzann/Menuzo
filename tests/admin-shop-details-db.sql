-- Run against a disposable copy of the production schema, never production.
-- psql -f tests/admin-shop-details-db.sql (after loading the schema and the migrations)
-- Everything runs in one transaction and is rolled back.
\set ON_ERROR_STOP 1
BEGIN;

CREATE FUNCTION pg_temp.check(p_ok boolean, p_message text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN IF p_ok IS DISTINCT FROM true THEN RAISE EXCEPTION 'FAIL: %', p_message; END IF; END $$;

-- Free plan limits block a third category; the fixture needs one to test hidden items.
ALTER TABLE public.food_items DISABLE TRIGGER USER;
ALTER TABLE public.food_items ENABLE TRIGGER log_food_item_activity;

INSERT INTO auth.users (id, email, phone, raw_user_meta_data, email_confirmed_at) VALUES
  ('a1000000-0000-0000-0000-000000000001', 'owner@example.test', '+94770000000', '{"full_name":"Nimal Perera"}', now()),
  ('a1000000-0000-0000-0000-000000000002', 'free@example.test', NULL, '{}', now()),
  ('a1000000-0000-0000-0000-000000000009', 'boss@example.test', NULL, '{}', now());
INSERT INTO public.profiles (id, email, subscription_plan, subscription_status, subscription_expires_at, created_at) VALUES
  ('a1000000-0000-0000-0000-000000000001', 'owner@example.test', 'plus', 'active', now() + interval '40 days', now() - interval '200 days'),
  ('a1000000-0000-0000-0000-000000000002', 'free@example.test', 'free', 'active', NULL, now() - interval '10 days')
ON CONFLICT (id) DO UPDATE SET subscription_plan = excluded.subscription_plan, subscription_status = excluded.subscription_status,
  subscription_expires_at = excluded.subscription_expires_at, created_at = excluded.created_at;
INSERT INTO public.admins (id, email, is_active) VALUES ('a1000000-0000-0000-0000-000000000009', 'boss@example.test', true);
INSERT INTO public.billing_periods (id, label, months, currency) VALUES ('monthly', 'Monthly', 1, 'LKR') ON CONFLICT (id) DO NOTHING;

INSERT INTO public.shops (id, user_id, name, location, contact_number, view_count, qr_scan_count, theme, username) VALUES
  ('b1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001', 'Paid Cafe', 'Kandy', '0812222222', 900, 120,
   '{"primary":"#111111","secondary":"#222222","accent":"#0EA5E9","qrStyle":"dots"}', 'paid-cafe'),
  ('b1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000002', 'Free Kade', NULL, NULL, 0, 0, NULL, 'free-kade');

-- Paid shop: 5 items, 3 named categories, 1 offer, 1 hidden, 1 unavailable for now.
INSERT INTO public.food_items (shop_id, name, category, original_price, final_price, is_special_offer, is_available, unavailable_until, image) VALUES
  ('b1000000-0000-0000-0000-000000000001', 'Tea', 'Drinks', 100, 100, false, true, NULL, 'https://img.test/tea.jpg'),
  ('b1000000-0000-0000-0000-000000000001', 'Coffee', 'Drinks', 200, 150, true, true, NULL, '  '),
  ('b1000000-0000-0000-0000-000000000001', 'Rice', 'Mains', 500, 500, false, false, NULL, 'https://img.test/rice.jpg'),
  ('b1000000-0000-0000-0000-000000000001', 'Cake', 'Desserts', 300, 300, false, true, now() + interval '3 hours', NULL),
  ('b1000000-0000-0000-0000-000000000001', 'Water', NULL, 50, 50, false, true, now() - interval '1 hour', NULL);
-- Free shop: the oldest category (C) is over the limit and Soup is also hidden: count it once.
INSERT INTO public.food_items (shop_id, name, category, original_price, final_price, is_available, created_at) VALUES
  ('b1000000-0000-0000-0000-000000000002', 'Roti', 'A', 50, 50, true, now() - interval '2 minutes'),
  ('b1000000-0000-0000-0000-000000000002', 'Dhal', 'B', 50, 50, true, now() - interval '1 minute'),
  ('b1000000-0000-0000-0000-000000000002', 'Soup', 'C', 50, 50, false, now() - interval '3 minutes');

-- Two touching paid periods, then an older one with a gap.
INSERT INTO public.billing_payment_requests (user_id, shop_id, period_id, period_label, months, amount, currency, payer_name,
  transfer_reference, transferred_on, status, created_at, reviewed_at, activated_until, plan_slug) VALUES
  ('a1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 'monthly', 'Monthly', 1, 1500, 'LKR', 'Nimal',
   'REF-OLD', current_date - 300, 'approved', now() - interval '300 days', now() - interval '300 days', now() - interval '270 days', 'plus'),
  ('a1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 'monthly', 'Monthly', 1, 1500, 'LKR', 'Nimal',
   'REF-1', current_date - 20, 'approved', now() - interval '20 days', now() - interval '20 days', now() + interval '10 days', 'plus'),
  ('a1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 'monthly', 'Monthly', 1, 1500, 'LKR', 'Nimal',
   'REF-2', current_date - 1, 'approved', now() - interval '1 day', now() - interval '1 day', now() + interval '40 days', 'plus'),
  ('a1000000-0000-0000-0000-000000000001', 'b1000000-0000-0000-0000-000000000001', 'monthly', 'Monthly', 1, 1500, 'LKR', 'Nimal',
   'REF-BAD', current_date, 'rejected', now() - interval '2 hours', now() - interval '1 hour', NULL, 'plus');

INSERT INTO public.shop_daily_stats (shop_id, date, views, qr_scans) VALUES
  ('b1000000-0000-0000-0000-000000000001', (now() AT TIME ZONE 'Asia/Colombo')::date, 30, 4),
  ('b1000000-0000-0000-0000-000000000001', (now() AT TIME ZONE 'Asia/Colombo')::date - 5, 12, 1),
  ('b1000000-0000-0000-0000-000000000001', (now() AT TIME ZONE 'Asia/Colombo')::date - 90, 999, 9);

-- A session from before the log began, and one created afterwards (copied by the trigger).
INSERT INTO auth.sessions (id, user_id, created_at, user_agent) VALUES
  ('c1000000-0000-0000-0000-000000000001', 'a1000000-0000-0000-0000-000000000001', now() - interval '2 days', 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari/604.1'),
  ('c1000000-0000-0000-0000-000000000002', 'a1000000-0000-0000-0000-000000000001', now() - interval '40 days', 'old');
DELETE FROM auth.sessions WHERE id = 'c1000000-0000-0000-0000-000000000001';  -- signed out: kept in the log
INSERT INTO auth.sessions (id, user_id, created_at, user_agent) VALUES
  ('c1000000-0000-0000-0000-000000000003', 'a1000000-0000-0000-0000-000000000001', now() - interval '1 hour', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0');

-- Owner edits: each should leave one activity row.
SELECT set_config('request.jwt.claim.sub', 'a1000000-0000-0000-0000-000000000001', true);
UPDATE public.food_items SET final_price = 120 WHERE name = 'Tea';
UPDATE public.food_items SET is_available = false WHERE name = 'Coffee';
UPDATE public.shops SET view_count = view_count + 1, qr_scan_count = qr_scan_count + 1 WHERE id = 'b1000000-0000-0000-0000-000000000001';
UPDATE public.shops SET theme = theme || '{"qrStyle":"square"}' WHERE id = 'b1000000-0000-0000-0000-000000000001';
UPDATE public.shops SET theme = theme || '{"accent":"#FB8500"}', location = 'Kandy City' WHERE id = 'b1000000-0000-0000-0000-000000000001';
DELETE FROM public.food_items WHERE name = 'Water';

-- Not an admin yet.
DO $$ BEGIN
  PERFORM public.admin_get_shop_details('b1000000-0000-0000-0000-000000000001');
  RAISE EXCEPTION 'FAIL: owner read admin details';
EXCEPTION WHEN insufficient_privilege THEN NULL; END $$;
DO $$ BEGIN
  PERFORM public.admin_get_shop_activity('b1000000-0000-0000-0000-000000000001');
  RAISE EXCEPTION 'FAIL: owner read admin activity';
EXCEPTION WHEN insufficient_privilege THEN NULL; END $$;

SELECT set_config('request.jwt.claim.sub', 'a1000000-0000-0000-0000-000000000009', true);

DO $$
DECLARE d jsonb := public.admin_get_shop_details('b1000000-0000-0000-0000-000000000001');
BEGIN
  PERFORM pg_temp.check(d->'owner'->>'name' = 'Nimal Perera', 'owner name');
  PERFORM pg_temp.check(d->'owner'->>'phone' = '+94770000000', 'owner phone');
  PERFORM pg_temp.check(d->'owner'->>'email' = 'owner@example.test', 'owner email');
  PERFORM pg_temp.check(d->'shop'->>'location' = 'Kandy City', 'location');
  PERFORM pg_temp.check(d->'shop'->>'menu_slug' = 'paid-cafe', 'menu link');
  PERFORM pg_temp.check((d->'shop'->>'total_views')::int = 901 AND (d->'shop'->>'total_qr_scans')::int = 121, 'totals');
  PERFORM pg_temp.check(d->'subscription'->>'plan' = 'plus', 'plan');
  -- Run starts with the payment 20 days ago (its period began 1 month before +10 days).
  PERFORM pg_temp.check(abs(extract(epoch FROM ((d->'subscription'->>'period_start')::timestamptz - (now() - interval '20 days')))) < 5, 'period start ' || (d->'subscription'->>'period_start'));
  PERFORM pg_temp.check((d->'menu'->>'items')::int = 4, 'items ' || (d->'menu'->>'items'));
  PERFORM pg_temp.check((d->'menu'->>'categories')::int = 3, 'categories');
  PERFORM pg_temp.check((d->'menu'->>'special_offers')::int = 1, 'offers');
  -- Rice and Coffee hidden, Cake unavailable for now.
  PERFORM pg_temp.check((d->'menu'->>'hidden_or_unavailable')::int = 3, 'hidden ' || (d->'menu'->>'hidden_or_unavailable'));
  PERFORM pg_temp.check(jsonb_array_length(d->'daily_stats') = 2, 'daily stats within 60 days');
  PERFORM pg_temp.check(jsonb_array_length(d->'images') = 2, 'images skip blank ones');
END $$;

DO $$
DECLARE d jsonb := public.admin_get_shop_details('b1000000-0000-0000-0000-000000000002');
BEGIN
  PERFORM pg_temp.check(d->'subscription'->>'period_start' IS NULL, 'free has no paid period');
  PERFORM pg_temp.check(d->'owner'->>'name' IS NULL AND d->'owner'->>'phone' IS NULL, 'missing owner name and phone stay empty');
  -- Soup is hidden by the owner and over the Free limit: still one item.
  PERFORM pg_temp.check((d->'menu'->>'hidden_or_unavailable')::int = 1, 'free hidden ' || (d->'menu'->>'hidden_or_unavailable'));
  PERFORM pg_temp.check(jsonb_array_length(d->'images') = 0 AND jsonb_array_length(d->'daily_stats') = 0, 'empty lists');
END $$;

DO $$
DECLARE a jsonb := public.admin_get_shop_activity('b1000000-0000-0000-0000-000000000001'); types text[];
BEGIN
  -- Signed-out session kept, new session copied, 40-day-old one left out.
  PERFORM pg_temp.check(jsonb_array_length(a->'logins') = 2, 'logins ' || (a->'logins')::text);
  PERFORM pg_temp.check((a->'logins'->0->>'active')::boolean AND NOT (a->'logins'->1->>'active')::boolean, 'active flags');
  SELECT array_agg(e->>'type') INTO types FROM jsonb_array_elements(a->'activity') e;
  PERFORM pg_temp.check('item_edited' = ANY(types), 'edit logged');
  PERFORM pg_temp.check('availability_changed' = ANY(types), 'availability logged');
  PERFORM pg_temp.check('item_deleted' = ANY(types), 'delete logged');
  PERFORM pg_temp.check(EXISTS (SELECT 1 FROM jsonb_array_elements(a->'activity') e WHERE e->>'description' = 'Added Water'), 'no category: plain text');
  PERFORM pg_temp.check((SELECT count(*) FROM unnest(types) t WHERE t = 'theme_changed') = 1, 'one theme change (QR-only change ignored)');
  PERFORM pg_temp.check('shop_info_updated' = ANY(types), 'info logged');
  PERFORM pg_temp.check('payment_rejected' = ANY(types) AND 'payment_approved' = ANY(types) AND 'payment_submitted' = ANY(types), 'payments');
  PERFORM pg_temp.check(NOT EXISTS (SELECT 1 FROM jsonb_array_elements(a->'activity') e WHERE e->'details'->>'reference' = 'REF-OLD'), 'older than 30 days left out');
  PERFORM pg_temp.check((SELECT count(*) FROM jsonb_array_elements(a->'activity') e WHERE e->>'type' = 'item_edited' AND e->'details'->>'by' = 'owner') = 1, 'edit by owner');
  -- Visit counters must not log anything.
  PERFORM pg_temp.check((SELECT count(*) FROM jsonb_array_elements(a->'activity') e WHERE e->>'type' = 'shop_info_updated') = 1, 'one info row');
END $$;

-- Deleting a shop removes its log and does not fail on its items.
DELETE FROM public.shops WHERE id = 'b1000000-0000-0000-0000-000000000001';
SELECT pg_temp.check(NOT EXISTS (SELECT 1 FROM public.shop_activity_events WHERE shop_id = 'b1000000-0000-0000-0000-000000000001'), 'log removed with shop');

SELECT pg_temp.check(NOT has_function_privilege('anon', 'public.admin_get_shop_details(uuid)', 'EXECUTE')
  AND NOT has_function_privilege('anon', 'public.admin_get_shop_activity(uuid)', 'EXECUTE'), 'anon cannot call');
SELECT pg_temp.check(NOT has_table_privilege('authenticated', 'public.shop_activity_events', 'SELECT')
  AND NOT has_table_privilege('authenticated', 'public.owner_sign_ins', 'SELECT'), 'logs not readable directly');

\echo 'PASS admin-shop-details-db'
ROLLBACK;
