-- Fix pay_invoice RPC: restore available_limit by actual pending invoice total
-- Migration: 20260307000006_fix_pay_invoice_rpc.sql

-- Drop and recreate the pay_invoice function with correct limit restoration logic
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
  v_available_limit  NUMERIC;
  v_invoice_total    NUMERIC;
BEGIN
  -- Validate ownership of account and get balance
  SELECT balance INTO v_account_balance
    FROM public.accounts
   WHERE id = p_account_id AND user_id = p_user_id;

  IF NOT FOUND THEN
    RETURN 'Conta de pagamento não encontrada.';
  END IF;

  -- Validate ownership of card and get limits
  SELECT credit_limit, available_limit
    INTO v_card_limit, v_available_limit
    FROM public.credit_cards
   WHERE id = p_card_id AND user_id = p_user_id;

  IF NOT FOUND THEN
    RETURN 'Cartão não encontrado.';
  END IF;

  -- Check sufficient balance
  IF v_account_balance < p_amount THEN
    RETURN 'Saldo insuficiente na conta selecionada.';
  END IF;

  -- Sum ALL pending invoice transactions for this card+month (the real invoice total)
  SELECT COALESCE(SUM(amount), 0) INTO v_invoice_total
    FROM public.transactions
   WHERE credit_card_id = p_card_id
     AND invoice_month   = p_invoice_month
     AND user_id         = p_user_id
     AND transaction_status = 'pending';

  -- Debit the paying account directly (avoids double-counting with any triggers)
  UPDATE public.accounts
     SET balance    = balance - p_amount,
         updated_at = NOW()
   WHERE id = p_account_id AND user_id = p_user_id;

  -- Mark ALL pending invoice transactions as paid (regardless of partial payment)
  -- This liquidates the invoice — partial payments still mark all as paid
  UPDATE public.transactions
     SET transaction_status = 'paid',
         updated_at         = NOW()
   WHERE credit_card_id = p_card_id
     AND invoice_month   = p_invoice_month
     AND user_id         = p_user_id
     AND transaction_status = 'pending';

  -- Restore card available_limit by the ACTUAL invoice total (not just payment amount)
  -- This correctly reflects that the full invoice debt has been settled
  -- Capped at credit_limit to prevent overflow
  UPDATE public.credit_cards
     SET available_limit = LEAST(credit_limit, available_limit + v_invoice_total),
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
