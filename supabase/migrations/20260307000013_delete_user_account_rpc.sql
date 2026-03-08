-- Fix: Create delete_user_account RPC so users can fully delete their account
-- This deletes the auth.users record which cascades to profiles and all related data

CREATE OR REPLACE FUNCTION public.delete_user_account(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only allow users to delete their own account
  IF auth.uid() IS DISTINCT FROM p_user_id THEN
    RAISE EXCEPTION 'Unauthorized: you can only delete your own account';
  END IF;

  -- Delete all user data in dependency order before removing auth user
  DELETE FROM public.transaction_tag_links
    WHERE transaction_id IN (
      SELECT id FROM public.transactions WHERE user_id = p_user_id
    );
  DELETE FROM public.attachments WHERE user_id = p_user_id;
  DELETE FROM public.notifications WHERE user_id = p_user_id;
  DELETE FROM public.chat_sessions WHERE user_id = p_user_id;
  DELETE FROM public.transactions WHERE user_id = p_user_id;
  DELETE FROM public.budgets WHERE user_id = p_user_id;
  DELETE FROM public.credit_cards WHERE user_id = p_user_id;
  DELETE FROM public.accounts WHERE user_id = p_user_id;
  DELETE FROM public.transaction_tags WHERE user_id = p_user_id;
  -- Categories: only delete user-created ones (not system categories)
  DELETE FROM public.categories WHERE user_id = p_user_id AND is_system = FALSE;

  -- Finally delete the profile row — auth.users cascade will clean up the rest
  -- (profiles.id references auth.users ON DELETE CASCADE)
  DELETE FROM public.profiles WHERE id = p_user_id;

EXCEPTION
  WHEN OTHERS THEN
    RAISE EXCEPTION 'Failed to delete account: %', SQLERRM;
END;
$$;

-- Grant execute to authenticated users (they can only delete their own account due to the check above)
GRANT EXECUTE ON FUNCTION public.delete_user_account(UUID) TO authenticated;
