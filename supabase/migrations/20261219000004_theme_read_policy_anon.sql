-- Fix for 20261219000003 (DEV-13): anon cannot execute is_company_billing_admin(), so the
-- single shop_themes read policy failed for signed-out requests. Split it: anyone reads
-- Free and Plus themes without calling it; signed-in users also see Enterprise themes
-- assigned to their shops, and company admins see them all.
BEGIN;

DROP POLICY IF EXISTS "Shops see the themes their plan allows" ON public.shop_themes;
DROP POLICY IF EXISTS "Anyone can view Free and Plus themes" ON public.shop_themes;
DROP POLICY IF EXISTS "Assigned shops and admins view Enterprise themes" ON public.shop_themes;

CREATE POLICY "Anyone can view Free and Plus themes"
  ON public.shop_themes FOR SELECT TO anon, authenticated
  USING (plan_tier <> 'enterprise');

CREATE POLICY "Assigned shops and admins view Enterprise themes"
  ON public.shop_themes FOR SELECT TO authenticated
  USING ((SELECT public.is_company_billing_admin()) OR public.owns_assigned_theme(id));

-- No longer needed by anon.
REVOKE EXECUTE ON FUNCTION public.owns_assigned_theme(uuid) FROM anon;

COMMIT;
