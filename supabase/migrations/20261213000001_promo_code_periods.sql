-- Promo codes can be limited to billing periods (monthly, yearly or both).
-- Existing codes keep working for both periods. The period is checked when the
-- owner previews the code and again, with the row locked, when they submit payment.
BEGIN;

ALTER TABLE public.promo_codes
  ADD COLUMN applicable_periods text[] NOT NULL DEFAULT ARRAY['monthly', 'yearly'],
  ADD CONSTRAINT promo_codes_periods_valid CHECK (cardinality(applicable_periods) > 0);

-- Shared checks for preview and checkout, now with the billing period.
-- A NULL period skips the period check (older clients previewing without one);
-- checkout always passes the period, so the limit is still enforced on payment.
DROP FUNCTION public.preview_promo_code(text, uuid, text);
DROP FUNCTION public.promo_code_checkout_check(text, uuid, text, boolean);

CREATE FUNCTION public.promo_code_checkout_check(p_code text, p_shop_id uuid, p_plan text, p_period_id text, p_lock boolean)
RETURNS public.promo_codes LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_code public.promo_codes%ROWTYPE; v_used integer;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Sign in to use a promo code.' USING ERRCODE = '42501'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.shops WHERE id = p_shop_id AND user_id = auth.uid()) THEN
    RAISE EXCEPTION 'You can only use promo codes for your own shop.' USING ERRCODE = '42501';
  END IF;
  IF p_lock THEN
    SELECT * INTO v_code FROM public.promo_codes WHERE code = upper(btrim(coalesce(p_code, ''))) FOR UPDATE;
  ELSE
    SELECT * INTO v_code FROM public.promo_codes WHERE code = upper(btrim(coalesce(p_code, '')));
  END IF;
  IF NOT FOUND OR NOT v_code.is_active THEN RAISE EXCEPTION 'This promo code is not valid.'; END IF;
  IF now() < v_code.valid_from THEN RAISE EXCEPTION 'This promo code is not active yet.'; END IF;
  IF now() > v_code.valid_until THEN RAISE EXCEPTION 'This promo code has expired.'; END IF;
  IF p_plan IS NULL OR NOT (p_plan = ANY (v_code.applicable_plans)) THEN
    RAISE EXCEPTION 'This promo code does not apply to the selected plan.';
  END IF;
  IF p_period_id IS NOT NULL AND NOT (p_period_id = ANY (v_code.applicable_periods)) THEN
    RAISE EXCEPTION '%', CASE
      WHEN v_code.applicable_periods = ARRAY['monthly'] THEN 'This promo code is only for monthly billing.'
      WHEN v_code.applicable_periods = ARRAY['yearly'] THEN 'This promo code is only for yearly billing.'
      ELSE 'This promo code does not apply to the selected billing period.' END;
  END IF;
  IF EXISTS (SELECT 1 FROM public.promo_code_redemptions WHERE promo_code_id = v_code.id AND shop_id = p_shop_id) THEN
    RAISE EXCEPTION 'This shop has already used this promo code.';
  END IF;
  SELECT count(*) INTO v_used FROM public.promo_code_redemptions WHERE promo_code_id = v_code.id;
  IF v_used >= v_code.max_redemptions THEN RAISE EXCEPTION 'This promo code has reached its usage limit.'; END IF;
  RETURN v_code;
END;
$$;

CREATE FUNCTION public.preview_promo_code(p_code text, p_shop_id uuid, p_plan text, p_period_id text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_code public.promo_codes%ROWTYPE;
BEGIN
  v_code := public.promo_code_checkout_check(p_code, p_shop_id,
    CASE WHEN p_plan = 'pro' THEN 'plus' ELSE p_plan END, p_period_id, false);
  RETURN jsonb_build_object('code', v_code.code, 'discount_percent', v_code.discount_percent,
    'valid_until', v_code.valid_until, 'applicable_periods', v_code.applicable_periods);
END;
$$;

CREATE OR REPLACE FUNCTION public.submit_payment_request_with_promo(
  p_shop_id uuid,
  p_period_id text,
  p_payer_name text,
  p_transfer_reference text,
  p_transferred_on date,
  p_expected_amount numeric,
  p_expected_currency text,
  p_expected_months integer,
  p_requested_slug text,
  p_customer_note text,
  p_plan_slug text,
  p_promo_code text,
  p_expected_discounted_amount numeric
)
RETURNS public.billing_payment_requests
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_plan text := CASE WHEN coalesce(p_plan_slug, 'plus') = 'pro' THEN 'plus' ELSE coalesce(p_plan_slug, 'plus') END;
  v_code public.promo_codes%ROWTYPE;
  v_request public.billing_payment_requests%ROWTYPE;
  v_amount numeric;
BEGIN
  IF p_period_id IS NULL THEN RAISE EXCEPTION 'Choose a billing period.'; END IF;
  -- Locks the code row so concurrent checkouts cannot exceed the usage limit.
  v_code := public.promo_code_checkout_check(p_promo_code, p_shop_id, v_plan, p_period_id, true);
  -- The standard checks (ownership, price, bank details, pending request) still apply.
  v_request := public.submit_payment_request(
    p_shop_id => p_shop_id, p_period_id => p_period_id, p_payer_name => p_payer_name,
    p_transfer_reference => p_transfer_reference, p_transferred_on => p_transferred_on,
    p_expected_amount => p_expected_amount, p_expected_currency => p_expected_currency,
    p_expected_months => p_expected_months, p_requested_slug => p_requested_slug,
    p_customer_note => p_customer_note, p_plan_slug => p_plan_slug);
  v_amount := round(v_request.amount * (100 - v_code.discount_percent) / 100, 2);
  IF p_expected_discounted_amount IS NULL OR abs(p_expected_discounted_amount - v_amount) >= 0.01 THEN
    RAISE EXCEPTION 'The promo discount changed. Go back and review the amount before making a transfer.';
  END IF;
  UPDATE public.billing_payment_requests
    SET original_amount = amount, amount = v_amount,
        promo_code = v_code.code, promo_discount_percent = v_code.discount_percent
    WHERE id = v_request.id RETURNING * INTO v_request;
  INSERT INTO public.promo_code_redemptions (promo_code_id, shop_id, user_id, plan, discount_percent, payment_request_id)
    VALUES (v_code.id, p_shop_id, auth.uid(), v_plan, v_code.discount_percent, v_request.id);
  RETURN v_request;
END;
$$;

REVOKE ALL ON FUNCTION public.promo_code_checkout_check(text, uuid, text, text, boolean),
  public.preview_promo_code(text, uuid, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.preview_promo_code(text, uuid, text, text) TO authenticated;

COMMIT;
