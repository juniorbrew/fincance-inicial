-- FinanceOS — Admin User Management RPC Functions
-- Provides secure server-side functions for admin user management
-- Enforces role-based access: admin can manage user/admin roles, superadmin can manage all roles

-- ─── 1. Function: admin_list_users ───────────────────────────────────────────
-- Returns all profiles for admin/superadmin users only
-- Uses SECURITY DEFINER so it can bypass RLS on profiles table

CREATE OR REPLACE FUNCTION public.admin_list_users()
RETURNS TABLE(
  id UUID,
  email TEXT,
  full_name TEXT,
  role TEXT,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
AS $$
BEGIN
  -- Only allow admin or superadmin to call this function
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: admin or superadmin role required';
  END IF;

  RETURN QUERY
  SELECT
    p.id,
    p.email,
    p.full_name,
    p.role,
    p.created_at,
    p.updated_at
  FROM public.profiles p
  ORDER BY p.created_at DESC;
END;
$$;

-- ─── 2. Function: admin_update_user_role ─────────────────────────────────────
-- Updates a user's role with proper permission enforcement:
--   - admin can assign/remove: user, admin
--   - superadmin can assign/remove: user, admin, superadmin
-- Returns the updated role on success

CREATE OR REPLACE FUNCTION public.admin_update_user_role(
  target_user_id UUID,
  new_role TEXT
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  caller_role TEXT;
  target_current_role TEXT;
BEGIN
  -- Get the calling user's role
  SELECT role INTO caller_role
  FROM public.profiles
  WHERE id = auth.uid();

  -- Must be admin or superadmin
  IF caller_role NOT IN ('admin', 'superadmin') THEN
    RAISE EXCEPTION 'Access denied: admin or superadmin role required';
  END IF;

  -- Validate new_role value
  IF new_role NOT IN ('user', 'admin', 'superadmin') THEN
    RAISE EXCEPTION 'Invalid role: must be user, admin, or superadmin';
  END IF;

  -- Get the target user's current role
  SELECT role INTO target_current_role
  FROM public.profiles
  WHERE id = target_user_id;

  IF target_current_role IS NULL THEN
    RAISE EXCEPTION 'User not found';
  END IF;

  -- Prevent self-role modification
  IF target_user_id = auth.uid() THEN
    RAISE EXCEPTION 'Cannot modify your own role';
  END IF;

  -- Regular admin restrictions:
  --   - cannot promote to superadmin
  --   - cannot demote a superadmin
  IF caller_role = 'admin' THEN
    IF new_role = 'superadmin' THEN
      RAISE EXCEPTION 'Access denied: only superadmin can assign superadmin role';
    END IF;
    IF target_current_role = 'superadmin' THEN
      RAISE EXCEPTION 'Access denied: only superadmin can modify a superadmin user';
    END IF;
  END IF;

  -- Apply the role update
  UPDATE public.profiles
  SET role = new_role, updated_at = NOW()
  WHERE id = target_user_id;

  RETURN new_role;
END;
$$;

-- ─── 3. Grant execute permissions to authenticated users ─────────────────────
-- The functions themselves enforce role checks internally

GRANT EXECUTE ON FUNCTION public.admin_list_users() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_update_user_role(UUID, TEXT) TO authenticated;

-- ─── 4. RLS policy: allow admin to read all profiles ─────────────────────────
-- Add a SELECT policy so admins can read profiles directly if needed
-- (The RPC functions use SECURITY DEFINER so they bypass RLS,
--  but this policy is useful for direct queries)

DROP POLICY IF EXISTS "admin_read_all_profiles" ON public.profiles;
CREATE POLICY "admin_read_all_profiles"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (
    id = auth.uid()
    OR public.is_admin()
  );
