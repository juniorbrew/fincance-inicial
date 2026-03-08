-- Migration: Add installment group support and optimize invoice queries
-- Adds installment_group_id to link parcels of the same purchase
-- Adds index on invoice_month for faster invoice queries

-- Add installment_group_id column (links all parcels of the same purchase)
ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS installment_group_id UUID;

-- Add index for invoice_month queries (used by getInvoiceTransactions)
CREATE INDEX IF NOT EXISTS idx_transactions_invoice_month
  ON public.transactions(credit_card_id, invoice_month)
  WHERE credit_card_id IS NOT NULL;

-- Add index for installment group lookups
CREATE INDEX IF NOT EXISTS idx_transactions_installment_group
  ON public.transactions(installment_group_id)
  WHERE installment_group_id IS NOT NULL;
