-- FinanceOS — Superadmin Role Migration
-- a) Drop existing CHECK constraint on profiles.role
-- b) Add new CHECK (role IN ('user', 'admin', 'superadmin'))
-- c) Update is_admin() to return true for both 'admin' AND 'superadmin'
-- d) Update RLS policies on feature_flags for admin + superadmin write access

-- ─── 1. Update profiles.role CHECK constraint ─────────────────────────────────

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check
    CHECK (role IN ('user', 'admin', 'superadmin'));

-- ─── 2. Update is_admin() to include superadmin ───────────────────────────────

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role IN ('admin', 'superadmin')
  )
$$;

-- ─── 3. Update RLS policies on feature_flags ─────────────────────────────────
-- The existing admin_manage_feature_flags policy uses is_admin() which now
-- includes superadmin, so dropping and recreating ensures it picks up the change.

DROP POLICY IF EXISTS "admin_manage_feature_flags" ON public.feature_flags;
CREATE POLICY "admin_manage_feature_flags"
  ON public.feature_flags
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());
