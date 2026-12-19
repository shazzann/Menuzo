-- Theme Library: Free / Plus / Enterprise themes and Enterprise theme assignment (DEV-13).
-- Themes used to be Free or "Pro" (is_premium). Now:
--   free        visible to everyone, anyone can apply it
--   plus        visible to everyone, applied only on a plan with custom themes (Plus, Enterprise)
--   enterprise  visible and applicable only to the shops it is assigned to
-- Existing Pro themes become Plus. is_premium stays, kept in step by a trigger, so
-- older app versions still read and write themes correctly during the deploy.

BEGIN;

ALTER TABLE public.shop_themes ADD COLUMN IF NOT EXISTS plan_tier text NOT NULL DEFAULT 'free';
UPDATE public.shop_themes SET plan_tier = CASE WHEN is_premium THEN 'plus' ELSE 'free' END
  WHERE plan_tier = 'free' AND is_premium;
ALTER TABLE public.shop_themes DROP CONSTRAINT IF EXISTS shop_themes_plan_tier_check;
ALTER TABLE public.shop_themes ADD CONSTRAINT shop_themes_plan_tier_check
  CHECK (plan_tier IN ('free', 'plus', 'enterprise'));

-- plan_tier is the source of truth; a write that only sets is_premium (older app) still works.
CREATE OR REPLACE FUNCTION public.sync_shop_theme_tier()
RETURNS trigger LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.plan_tier = 'free' AND NEW.is_premium THEN NEW.plan_tier := 'plus'; END IF;
  ELSIF NEW.plan_tier IS NOT DISTINCT FROM OLD.plan_tier AND NEW.is_premium IS DISTINCT FROM OLD.is_premium THEN
    NEW.plan_tier := CASE WHEN NEW.is_premium THEN 'plus' ELSE 'free' END;
  END IF;
  NEW.is_premium := NEW.plan_tier <> 'free';
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS sync_shop_theme_tier ON public.shop_themes;
CREATE TRIGGER sync_shop_theme_tier BEFORE INSERT OR UPDATE ON public.shop_themes
  FOR EACH ROW EXECUTE FUNCTION public.sync_shop_theme_tier();

-- Which shops may use each Enterprise theme.
CREATE TABLE IF NOT EXISTS public.shop_theme_assignments (
  theme_id uuid NOT NULL REFERENCES public.shop_themes(id) ON DELETE CASCADE,
  shop_id uuid NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  created_by uuid DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (theme_id, shop_id)
);
CREATE INDEX IF NOT EXISTS shop_theme_assignments_shop ON public.shop_theme_assignments (shop_id);
ALTER TABLE public.shop_theme_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Company admins manage theme assignments" ON public.shop_theme_assignments;
CREATE POLICY "Company admins manage theme assignments"
  ON public.shop_theme_assignments FOR ALL TO authenticated
  USING ((SELECT public.is_company_billing_admin()))
  WITH CHECK ((SELECT public.is_company_billing_admin()));
DROP POLICY IF EXISTS "Owners see their shops' theme assignments" ON public.shop_theme_assignments;
CREATE POLICY "Owners see their shops' theme assignments"
  ON public.shop_theme_assignments FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.shops s WHERE s.id = shop_id AND s.user_id = (SELECT auth.uid())));

REVOKE ALL ON public.shop_theme_assignments FROM PUBLIC, anon;
GRANT SELECT, INSERT, DELETE ON public.shop_theme_assignments TO authenticated;
GRANT ALL ON public.shop_theme_assignments TO service_role;

-- True when the signed-in user owns a shop the theme is assigned to.
CREATE OR REPLACE FUNCTION public.owns_assigned_theme(p_theme_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.shop_theme_assignments a JOIN public.shops s ON s.id = a.shop_id
    WHERE a.theme_id = p_theme_id AND s.user_id = auth.uid()
  );
$$;
REVOKE ALL ON FUNCTION public.owns_assigned_theme(uuid) FROM PUBLIC;
-- anon evaluates the policy too (always false for them: no signed-in user).
GRANT EXECUTE ON FUNCTION public.owns_assigned_theme(uuid) TO anon, authenticated;

-- Free and Plus themes stay public; Enterprise themes only for their shops and admins.
DROP POLICY IF EXISTS "Anyone can view shop themes" ON public.shop_themes;
DROP POLICY IF EXISTS "Shops see the themes their plan allows" ON public.shop_themes;
CREATE POLICY "Shops see the themes their plan allows"
  ON public.shop_themes FOR SELECT
  USING (
    plan_tier <> 'enterprise'
    OR (SELECT public.is_company_billing_admin())
    OR public.owns_assigned_theme(id)
  );

-- Applying a theme: free always; plus needs a plan with custom themes; enterprise needs
-- an assignment to this shop. Colours that match no library theme are left alone.
CREATE OR REPLACE FUNCTION public.enforce_pro_shop_themes() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public', 'pg_temp'
    AS $$
DECLARE
  v_free boolean := false;
  v_plus boolean := false;
  v_enterprise boolean := false;
  v_assigned boolean := false;
BEGIN
  IF coalesce(auth.role(), '') <> 'authenticated' OR NEW.theme IS NULL THEN
    RETURN NEW;
  END IF;

  -- Saving other theme settings (QR style, etc.) keeps an already applied theme.
  IF TG_OP = 'UPDATE'
    AND upper(coalesce(NEW.theme->>'primary', '')) = upper(coalesce(OLD.theme->>'primary', ''))
    AND upper(coalesce(NEW.theme->>'secondary', '')) = upper(coalesce(OLD.theme->>'secondary', ''))
    AND upper(coalesce(NEW.theme->>'accent', '')) = upper(coalesce(OLD.theme->>'accent', '')) THEN
    RETURN NEW;
  END IF;

  SELECT coalesce(bool_or(t.plan_tier = 'free'), false),
         coalesce(bool_or(t.plan_tier = 'plus'), false),
         coalesce(bool_or(t.plan_tier = 'enterprise'), false),
         coalesce(bool_or(t.plan_tier = 'enterprise' AND EXISTS (
           SELECT 1 FROM public.shop_theme_assignments a WHERE a.theme_id = t.id AND a.shop_id = NEW.id)), false)
    INTO v_free, v_plus, v_enterprise, v_assigned
  FROM public.shop_themes t
  WHERE upper(t.primary_color) = upper(NEW.theme->>'primary')
    AND upper(t.secondary_color) = upper(NEW.theme->>'secondary')
    AND upper(t.accent_color) = upper(NEW.theme->>'accent');

  IF v_free OR NOT (v_plus OR v_enterprise) OR v_assigned THEN
    RETURN NEW;
  END IF;

  -- Company admins may restyle other owners' shops; their own shops follow the rules.
  IF NEW.user_id IS DISTINCT FROM auth.uid() AND public.is_company_billing_admin() THEN
    RETURN NEW;
  END IF;

  IF v_plus AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = NEW.user_id
                        AND public.plan_has_feature(p.subscription_plan, 'custom_themes')) THEN
    RETURN NEW;
  END IF;

  IF v_plus THEN
    RAISE EXCEPTION 'This is a Plus theme. Upgrade to Plus to apply it.' USING ERRCODE = '42501';
  END IF;
  RAISE EXCEPTION 'This theme is reserved for another shop.' USING ERRCODE = '42501';
END;
$$;

COMMIT;
