-- Super admins manage the admin registry and user accounts.
-- Normal admins (role 'admin') keep the company-admin portal but cannot call these.
BEGIN;

ALTER TABLE public.admins ADD COLUMN IF NOT EXISTS display_name text;
ALTER TABLE public.admins ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
UPDATE public.admins SET role = 'superadmin' WHERE role IS NULL OR role NOT IN ('superadmin', 'admin');
ALTER TABLE public.admins ALTER COLUMN role SET DEFAULT 'admin';
ALTER TABLE public.admins DROP CONSTRAINT IF EXISTS admins_role_check;
ALTER TABLE public.admins ADD CONSTRAINT admins_role_check CHECK (role IN ('superadmin', 'admin'));

-- Same matching rules as is_company_billing_admin(), restricted to super admins.
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admins a JOIN auth.users u ON u.id = auth.uid()
    WHERE a.is_active = true AND a.role = 'superadmin' AND (a.id = u.id OR
      (u.email_confirmed_at IS NOT NULL AND lower(a.email) = lower(u.email)))
  );
$$;

-- Registry rows that belong to the caller (by id or confirmed email).
CREATE OR REPLACE FUNCTION public.admin_is_self(p_admin_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admins a JOIN auth.users u ON u.id = auth.uid()
    WHERE a.id = p_admin_id AND (a.id = u.id OR lower(a.email) = lower(u.email))
  );
$$;

CREATE OR REPLACE FUNCTION public.admin_list_admins()
RETURNS TABLE (
  id uuid, email text, display_name text, role text, is_active boolean, created_at timestamptz,
  has_account boolean, last_sign_in_at timestamptz, is_self boolean
) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super admin access required.' USING ERRCODE = '42501'; END IF;
  RETURN QUERY
    SELECT a.id, a.email, a.display_name, a.role, a.is_active, a.created_at,
      u.id IS NOT NULL, u.last_sign_in_at, public.admin_is_self(a.id)
    FROM public.admins a
    LEFT JOIN LATERAL (
      SELECT au.id, au.last_sign_in_at FROM auth.users au
      WHERE au.id = a.id OR lower(au.email) = lower(a.email)
      ORDER BY (au.id = a.id) DESC LIMIT 1
    ) u ON true
    ORDER BY a.is_active DESC, (a.role = 'superadmin') DESC, lower(a.email);
END;
$$;

-- Adds an admin by email. The person signs in with that email (password or Google);
-- access starts once the email is confirmed. Re-adding an inactive admin reactivates them.
CREATE OR REPLACE FUNCTION public.admin_add_admin(p_email text, p_role text, p_display_name text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_email text := lower(btrim(coalesce(p_email, ''))); v_name text := nullif(btrim(coalesce(p_display_name, '')), '');
  v_existing public.admins%ROWTYPE; v_user uuid; v_id uuid;
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super admin access required.' USING ERRCODE = '42501'; END IF;
  IF v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR char_length(v_email) > 254 THEN RAISE EXCEPTION 'Enter a valid email address.'; END IF;
  IF p_role IS NULL OR p_role NOT IN ('superadmin', 'admin') THEN RAISE EXCEPTION 'Choose Admin or Super Admin.'; END IF;
  IF char_length(coalesce(v_name, '')) > 80 THEN RAISE EXCEPTION 'Keep the name under 80 characters.'; END IF;

  SELECT * INTO v_existing FROM public.admins WHERE lower(email) = v_email FOR UPDATE;
  IF FOUND THEN
    IF v_existing.is_active THEN RAISE EXCEPTION 'This email is already an admin.'; END IF;
    UPDATE public.admins SET role = p_role, is_active = true, display_name = coalesce(v_name, display_name), updated_at = now()
      WHERE id = v_existing.id;
    v_id := v_existing.id;
  ELSE
    SELECT id INTO v_user FROM auth.users WHERE lower(email) = v_email LIMIT 1;
    IF v_user IS NOT NULL AND EXISTS (SELECT 1 FROM public.admins WHERE id = v_user) THEN v_user := NULL; END IF;
    INSERT INTO public.admins (id, email, role, display_name, is_active)
      VALUES (coalesce(v_user, gen_random_uuid()), v_email, p_role, v_name, true)
      RETURNING id INTO v_id;
  END IF;

  INSERT INTO public.billing_admin_events (actor_id, action, details)
    VALUES (auth.uid(), 'admin_added', jsonb_build_object('admin_id', v_id, 'email', v_email, 'role', p_role));
  RETURN v_id;
END;
$$;

-- Changes an admin's role, name or active flag. Nobody can change their own role or
-- deactivate themselves, and at least one active super admin always remains.
CREATE OR REPLACE FUNCTION public.admin_update_admin(p_admin_id uuid, p_role text, p_is_active boolean, p_display_name text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_old public.admins%ROWTYPE; v_name text := nullif(btrim(coalesce(p_display_name, '')), '');
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super admin access required.' USING ERRCODE = '42501'; END IF;
  IF p_role IS NULL OR p_role NOT IN ('superadmin', 'admin') THEN RAISE EXCEPTION 'Choose Admin or Super Admin.'; END IF;
  IF p_is_active IS NULL THEN RAISE EXCEPTION 'Choose whether the admin is active.'; END IF;
  IF char_length(coalesce(v_name, '')) > 80 THEN RAISE EXCEPTION 'Keep the name under 80 characters.'; END IF;

  -- Serialise registry changes so the last-super-admin check cannot race.
  PERFORM 1 FROM public.admins FOR UPDATE;
  SELECT * INTO v_old FROM public.admins WHERE id = p_admin_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'This admin no longer exists. Refresh the list.'; END IF;
  IF public.admin_is_self(p_admin_id) AND (p_role <> v_old.role OR NOT p_is_active) THEN
    RAISE EXCEPTION 'You cannot change your own role or deactivate yourself.';
  END IF;

  UPDATE public.admins SET role = p_role, is_active = p_is_active, display_name = v_name, updated_at = now()
    WHERE id = p_admin_id;
  IF NOT EXISTS (SELECT 1 FROM public.admins WHERE is_active AND role = 'superadmin') THEN
    RAISE EXCEPTION 'At least one active super admin is required.';
  END IF;

  INSERT INTO public.billing_admin_events (actor_id, action, details)
    VALUES (auth.uid(), 'admin_updated', jsonb_build_object('admin_id', p_admin_id, 'email', v_old.email,
      'previous_role', v_old.role, 'role', p_role, 'previous_active', v_old.is_active, 'active', p_is_active));
END;
$$;

-- User accounts (auth users with their profile), 25 per page.
CREATE OR REPLACE FUNCTION public.admin_list_accounts(p_query text, p_offset integer)
RETURNS TABLE (
  id uuid, email text, username text, subscription_plan text, subscription_status text,
  created_at timestamptz, last_sign_in_at timestamptz, email_confirmed boolean, is_disabled boolean,
  shop_count integer, is_admin boolean, total_count bigint
) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_query text := lower(btrim(coalesce(p_query, '')));
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super admin access required.' USING ERRCODE = '42501'; END IF;
  RETURN QUERY
    SELECT u.id, u.email::text, p.username, p.subscription_plan, p.subscription_status,
      u.created_at, u.last_sign_in_at, u.email_confirmed_at IS NOT NULL,
      coalesce(u.banned_until > now(), false),
      (SELECT count(*)::integer FROM public.shops s WHERE s.user_id = u.id),
      EXISTS (SELECT 1 FROM public.admins a WHERE a.is_active AND (a.id = u.id OR lower(a.email) = lower(u.email))),
      count(*) OVER ()
    FROM auth.users u
    LEFT JOIN public.profiles p ON p.id = u.id
    WHERE v_query = '' OR lower(u.email) LIKE '%' || v_query || '%' OR lower(coalesce(p.username, '')) LIKE '%' || v_query || '%'
      OR EXISTS (SELECT 1 FROM public.shops s WHERE s.user_id = u.id AND lower(s.name) LIKE '%' || v_query || '%')
    ORDER BY u.created_at DESC
    LIMIT 25 OFFSET greatest(coalesce(p_offset, 0), 0);
END;
$$;

-- Blocks or restores sign-in. Disabling also ends the account's sessions.
-- Admin accounts must be deactivated as admins first.
CREATE OR REPLACE FUNCTION public.admin_set_account_disabled(p_user_id uuid, p_disabled boolean, p_reason text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE v_email text;
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'Super admin access required.' USING ERRCODE = '42501'; END IF;
  IF p_disabled IS NULL THEN RAISE EXCEPTION 'Choose whether to disable the account.'; END IF;
  IF p_reason IS NULL OR char_length(btrim(p_reason)) NOT BETWEEN 3 AND 1000 THEN RAISE EXCEPTION 'Enter a reason (3-1000 characters).'; END IF;
  IF p_user_id = auth.uid() THEN RAISE EXCEPTION 'You cannot disable your own account.'; END IF;
  SELECT email INTO v_email FROM auth.users WHERE id = p_user_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'This account no longer exists. Refresh the list.'; END IF;
  IF p_disabled AND EXISTS (SELECT 1 FROM public.admins a WHERE a.is_active AND (a.id = p_user_id OR lower(a.email) = lower(v_email))) THEN
    RAISE EXCEPTION 'This account is an active admin. Deactivate the admin first.';
  END IF;

  UPDATE auth.users SET banned_until = CASE WHEN p_disabled THEN 'infinity'::timestamptz ELSE NULL END, updated_at = now()
    WHERE id = p_user_id;
  IF p_disabled THEN DELETE FROM auth.sessions WHERE user_id = p_user_id; END IF;

  INSERT INTO public.billing_admin_events (actor_id, action, reason, details)
    VALUES (auth.uid(), CASE WHEN p_disabled THEN 'account_disabled' ELSE 'account_enabled' END, btrim(p_reason),
      jsonb_build_object('user_id', p_user_id, 'email', v_email));
END;
$$;

REVOKE ALL ON FUNCTION public.is_super_admin(), public.admin_is_self(uuid), public.admin_list_admins(),
  public.admin_add_admin(text, text, text), public.admin_update_admin(uuid, text, boolean, text),
  public.admin_list_accounts(text, integer), public.admin_set_account_disabled(uuid, boolean, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_super_admin(), public.admin_list_admins(),
  public.admin_add_admin(text, text, text), public.admin_update_admin(uuid, text, boolean, text),
  public.admin_list_accounts(text, integer), public.admin_set_account_disabled(uuid, boolean, text)
  TO authenticated;

COMMIT;
