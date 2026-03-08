-- Add transaction_launch_mode preference to profiles table
-- Stores the user's preferred default launch mode for the transaction button

ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS transaction_launch_mode TEXT NOT NULL DEFAULT 'ask'
CONSTRAINT chk_launch_mode CHECK (transaction_launch_mode IN ('ask', 'manual', 'ai'));
