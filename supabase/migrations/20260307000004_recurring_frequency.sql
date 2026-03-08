-- Add recurring_frequency to transactions
-- Migration: 20260307000004_recurring_frequency.sql

ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS recurring_frequency TEXT DEFAULT 'monthly';

COMMENT ON COLUMN public.transactions.recurring_frequency IS
  'Frequency for recurring transactions: monthly, weekly, yearly. Only relevant when is_recurring = true.';
