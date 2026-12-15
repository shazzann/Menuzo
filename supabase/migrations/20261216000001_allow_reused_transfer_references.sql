-- Allow the same transfer reference on more than one approved payment for an owner.
-- Customers often type the same reference every month (their shop name, "Menuzo"),
-- so the hard block refused genuine renewals. Admins now see a warning in the review
-- form listing earlier approved payments with that reference, and decide themselves.
BEGIN;

DROP INDEX public.billing_unique_approved_transfer;
-- Same lookup, no longer unique: used to find earlier payments with the reference.
CREATE INDEX billing_approved_transfer_reference_idx
  ON public.billing_payment_requests (user_id, lower(btrim(transfer_reference)))
  WHERE status = 'approved';

-- Review: same as 20261215000001, minus the duplicate-reference block.
CREATE OR REPLACE FUNCTION public.admin_review_billing_payment(
  p_request_id uuid, p_decision text, p_reason text DEFAULT NULL, p_custom_slug text DEFAULT NULL,
  p_receipt_verified boolean DEFAULT false, p_referral_source text DEFAULT NULL
)
RETURNS public.billing_payment_requests
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_request public.billing_payment_requests%ROWTYPE;
  v_profile public.profiles%ROWTYPE;
  v_until timestamptz;
  v_slug text := nullif(lower(btrim(p_custom_slug)), '');
  v_new_plan text;
  v_referral text := nullif(lower(btrim(p_referral_source)), '');
  v_reused boolean := false;
BEGIN
  IF NOT public.is_company_billing_admin() THEN RAISE EXCEPTION 'Company admin access required.' USING ERRCODE = '42501'; END IF;
  IF p_decision IS NULL OR p_decision NOT IN ('approved', 'rejected') THEN RAISE EXCEPTION 'Choose approve or reject.'; END IF;
  SELECT * INTO v_request FROM public.billing_payment_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Payment request no longer exists.'; END IF;
  IF v_request.status <> 'pending' THEN RAISE EXCEPTION 'This request has already been reviewed. Refresh the list.'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.shops WHERE id = v_request.shop_id AND user_id = v_request.user_id FOR SHARE) THEN
    RAISE EXCEPTION 'Shop ownership changed. Do not approve this request.';
  END IF;
  IF p_decision = 'rejected' THEN
    IF p_reason IS NULL OR char_length(btrim(p_reason)) NOT BETWEEN 3 AND 1000 THEN RAISE EXCEPTION 'Enter a rejection reason (3-1000 characters).'; END IF;
    v_referral := NULL;
  ELSE
    IF p_receipt_verified IS DISTINCT FROM true THEN RAISE EXCEPTION 'Confirm the bank transfer and receipt before approval.'; END IF;
    IF v_referral IS NULL OR NOT EXISTS (SELECT 1 FROM public.referral_sources WHERE id = v_referral AND is_active) THEN
      RAISE EXCEPTION 'Choose the referral for this customer before approval.';
    END IF;
    SELECT * INTO v_profile FROM public.profiles WHERE id = v_request.user_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Owner profile is missing.'; END IF;
    -- A reused reference is allowed (customers often type the same text every month);
    -- the review form warns the admin and the audit event records it.
    v_reused := EXISTS (SELECT 1 FROM public.billing_payment_requests WHERE user_id = v_request.user_id
      AND status = 'approved' AND lower(btrim(transfer_reference)) = lower(btrim(v_request.transfer_reference)));
    v_until := (CASE WHEN public.is_paid_plan(v_profile.subscription_plan)
      AND v_profile.subscription_status = 'active' AND v_profile.subscription_expires_at > now()
      THEN v_profile.subscription_expires_at ELSE now() END) + make_interval(months => v_request.months);
    IF v_slug IS NOT NULL THEN
      INSERT INTO public.shop_custom_urls (shop_id, slug) VALUES (v_request.shop_id, v_slug)
        ON CONFLICT (shop_id) DO UPDATE SET slug = excluded.slug;
    END IF;

    -- The request's plan wins; an old request without one keeps the owner's current paid plan.
    v_new_plan := CASE
      WHEN public.is_paid_plan(v_request.plan_slug) THEN public.normalize_plan_slug(v_request.plan_slug)
      WHEN v_request.plan_slug IS NULL AND public.is_paid_plan(v_profile.subscription_plan)
        THEN public.normalize_plan_slug(v_profile.subscription_plan)
      ELSE 'plus'
    END;

    UPDATE public.profiles SET subscription_plan = v_new_plan,
      subscription_status = 'active', subscription_expires_at = v_until WHERE id = v_request.user_id;
  END IF;

  UPDATE public.billing_payment_requests SET status = p_decision, reviewed_at = now(), reviewed_by = auth.uid(),
    rejection_reason = CASE WHEN p_decision = 'rejected' THEN btrim(p_reason) ELSE NULL END,
    activated_until = v_until, referral_source = v_referral
    WHERE id = p_request_id RETURNING * INTO v_request;

  INSERT INTO public.billing_admin_events (actor_id, shop_id, request_id, action, reason, details)
    VALUES (auth.uid(), v_request.shop_id, v_request.id, p_decision, v_request.rejection_reason,
      jsonb_build_object('previous_expiry', v_profile.subscription_expires_at, 'activated_until', v_until,
        'months', v_request.months, 'amount', v_request.amount, 'currency', v_request.currency,
        'assigned_slug', v_slug, 'plan', v_new_plan, 'referral_source', v_referral,
        'reused_transfer_reference', v_reused));
  RETURN v_request;
END;
$$;

-- Admin list: each row also carries reused_reference_approvals (see above).
CREATE OR REPLACE FUNCTION public.admin_list_billing_requests(
  p_status text DEFAULT 'pending', p_query text DEFAULT '', p_offset integer DEFAULT 0,
  p_referral_source text DEFAULT 'all'
)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
  v_result jsonb;
  v_referral text := coalesce(nullif(btrim(p_referral_source), ''), 'all');
BEGIN
  IF NOT public.is_company_billing_admin() THEN RAISE EXCEPTION 'Company admin access required.' USING ERRCODE = '42501'; END IF;
  IF p_status IS NULL OR p_status NOT IN ('all', 'pending', 'approved', 'rejected') THEN RAISE EXCEPTION 'Invalid payment status.'; END IF;
  IF v_referral NOT IN ('all', 'none') AND NOT EXISTS (SELECT 1 FROM public.referral_sources WHERE id = v_referral) THEN
    RAISE EXCEPTION 'Invalid referral source.';
  END IF;
  WITH matching AS (
    SELECT r.*, s.name AS shop_name, s.username, p.email AS owner_email, rs.label AS referral_label
    FROM public.billing_payment_requests r JOIN public.shops s ON s.id = r.shop_id
    JOIN public.profiles p ON p.id = r.user_id
    LEFT JOIN public.referral_sources rs ON rs.id = r.referral_source
    WHERE (p_status = 'all' OR r.status = p_status)
      AND (v_referral = 'all' OR (v_referral = 'none' AND r.referral_source IS NULL) OR r.referral_source = v_referral)
      AND (coalesce(p_query, '') = '' OR concat_ws(' ',s.name,p.email,r.transfer_reference,r.id::text) ILIKE '%' || left(p_query,120) || '%')
  ), page AS (
    SELECT m.*, (
      -- Other approved payments from the same owner with the same transfer reference.
      SELECT coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'shop_name', os.name, 'amount', o.amount,
        'currency', o.currency, 'transferred_on', o.transferred_on, 'reviewed_at', o.reviewed_at)
        ORDER BY o.reviewed_at DESC), '[]'::jsonb)
      FROM public.billing_payment_requests o LEFT JOIN public.shops os ON os.id = o.shop_id
      WHERE o.user_id = m.user_id AND o.status = 'approved' AND o.id <> m.id
        AND lower(btrim(o.transfer_reference)) = lower(btrim(m.transfer_reference))
    ) AS reused_reference_approvals
    FROM matching m ORDER BY m.created_at DESC, m.id LIMIT 50 OFFSET greatest(coalesce(p_offset,0),0))
  SELECT jsonb_build_object('rows',coalesce((SELECT jsonb_agg(to_jsonb(page)) FROM page),'[]'::jsonb),
    'total',(SELECT count(*) FROM matching)) INTO v_result;
  RETURN v_result;
END;
$$;

COMMIT;
