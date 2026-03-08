-- Invoice Payment Flow
-- Migration: 20260307000003_invoice_payment_flow.sql
-- Adds transaction_status column and a pay_invoice RPC function

-- ─── 1. Add status column to transactions ────────────────────────────────────
ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS transaction_status TEXT NOT NULL DEFAULT 'pending';

-- Index for fast status queries
CREATE INDEX IF NOT EXISTS idx_transactions_status
  ON public.transactions(transaction_status);

-- ─── 2. pay_invoice RPC function ─────────────────────────────────────────────
-- Atomically:
--   a) Debit the paying account balance
--   b) Mark all pending invoice transactions for the card+month as 'paid'
--   c) Restore card available_limit by the invoice total paid
-- Returns error text on failure, empty string on success.
CREATE OR REPLACE FUNCTION public.pay_invoice(
  p_user_id        UUID,
  p_card_id        UUID,
  p_account_id     UUID,
  p_invoice_month  TEXT,
  p_amount         NUMERIC
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_account_balance  NUMERIC;
  v_card_limit       NUMERIC;
  v_invoice_total    NUMERIC;
BEGIN
  -- Validate ownership of account
  SELECT balance INTO v_account_balance
    FROM public.accounts
   WHERE id = p_account_id AND user_id = p_user_id;

  IF NOT FOUND THEN
    RETURN 'Conta de pagamento não encontrada.';
  END IF;

  -- Validate ownership of card
  SELECT available_limit INTO v_card_limit
    FROM public.credit_cards
   WHERE id = p_card_id AND user_id = p_user_id;

  IF NOT FOUND THEN
    RETURN 'Cartão não encontrado.';
  END IF;

  -- Check sufficient balance
  IF v_account_balance < p_amount THEN
    RETURN 'Saldo insuficiente na conta selecionada.';
  END IF;

  -- Sum pending invoice transactions for this card+month
  SELECT COALESCE(SUM(amount), 0) INTO v_invoice_total
    FROM public.transactions
   WHERE credit_card_id = p_card_id
     AND invoice_month   = p_invoice_month
     AND user_id         = p_user_id
     AND transaction_status = 'pending';

  -- Debit the paying account (triggers update_account_balance via INSERT below)
  -- We do a direct UPDATE here to avoid double-counting with the trigger.
  -- The trigger only fires on transactions table; we update accounts directly.
  UPDATE public.accounts
     SET balance    = balance - p_amount,
         updated_at = NOW()
   WHERE id = p_account_id AND user_id = p_user_id;

  -- Mark invoice transactions as paid
  UPDATE public.transactions
     SET transaction_status = 'paid',
         updated_at         = NOW()
   WHERE credit_card_id = p_card_id
     AND invoice_month   = p_invoice_month
     AND user_id         = p_user_id
     AND transaction_status = 'pending';

  -- Restore card available_limit by the amount paid
  -- (capped at credit_limit)
  UPDATE public.credit_cards
     SET available_limit = LEAST(credit_limit, available_limit + p_amount),
         updated_at      = NOW()
   WHERE id = p_card_id AND user_id = p_user_id;

  RETURN '';
EXCEPTION
  WHEN OTHERS THEN
    RETURN SQLERRM;
END;
$$;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.pay_invoice(
  UUID, UUID, UUID, TEXT, NUMERIC
) TO authenticated;
