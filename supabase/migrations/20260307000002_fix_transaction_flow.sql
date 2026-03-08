-- Fix transaction flow: credit card purchases, balance rules, trigger correctness
-- Migration: 20260307000002_fix_transaction_flow.sql

-- ─── 1. Fix update_account_balance trigger ────────────────────────────────────
-- Rule: expense with credit_card_id set → do NOT debit any account (card handles it)
-- Rule: income → credit account_id (destination)
-- Rule: expense without card → debit account_id (origin)
-- Rule: transfer → debit account_id, credit destination_account_id

CREATE OR REPLACE FUNCTION public.update_account_balance()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.transaction_type = 'income' AND NEW.account_id IS NOT NULL THEN
      -- Income: credit destination account
      UPDATE public.accounts SET balance = balance + NEW.amount, updated_at = NOW()
        WHERE id = NEW.account_id;

    ELSIF NEW.transaction_type = 'expense'
          AND NEW.credit_card_id IS NULL
          AND NEW.account_id IS NOT NULL THEN
      -- Expense via account (no card): debit origin account
      UPDATE public.accounts SET balance = balance - NEW.amount, updated_at = NOW()
        WHERE id = NEW.account_id;

    ELSIF NEW.transaction_type = 'transfer' THEN
      -- Transfer: debit origin, credit destination
      IF NEW.account_id IS NOT NULL THEN
        UPDATE public.accounts SET balance = balance - NEW.amount, updated_at = NOW()
          WHERE id = NEW.account_id;
      END IF;
      IF NEW.destination_account_id IS NOT NULL THEN
        UPDATE public.accounts SET balance = balance + NEW.amount, updated_at = NOW()
          WHERE id = NEW.destination_account_id;
      END IF;
    END IF;
    -- expense with credit_card_id: no account debit (card limit handled in app layer)

  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.transaction_type = 'income' AND OLD.account_id IS NOT NULL THEN
      UPDATE public.accounts SET balance = balance - OLD.amount, updated_at = NOW()
        WHERE id = OLD.account_id;

    ELSIF OLD.transaction_type = 'expense'
          AND OLD.credit_card_id IS NULL
          AND OLD.account_id IS NOT NULL THEN
      UPDATE public.accounts SET balance = balance + OLD.amount, updated_at = NOW()
        WHERE id = OLD.account_id;

    ELSIF OLD.transaction_type = 'transfer' THEN
      IF OLD.account_id IS NOT NULL THEN
        UPDATE public.accounts SET balance = balance + OLD.amount, updated_at = NOW()
          WHERE id = OLD.account_id;
      END IF;
      IF OLD.destination_account_id IS NOT NULL THEN
        UPDATE public.accounts SET balance = balance - OLD.amount, updated_at = NOW()
          WHERE id = OLD.destination_account_id;
      END IF;
    END IF;

  ELSIF TG_OP = 'UPDATE' THEN
    -- Reverse OLD effect
    IF OLD.transaction_type = 'income' AND OLD.account_id IS NOT NULL THEN
      UPDATE public.accounts SET balance = balance - OLD.amount, updated_at = NOW()
        WHERE id = OLD.account_id;
    ELSIF OLD.transaction_type = 'expense'
          AND OLD.credit_card_id IS NULL
          AND OLD.account_id IS NOT NULL THEN
      UPDATE public.accounts SET balance = balance + OLD.amount, updated_at = NOW()
        WHERE id = OLD.account_id;
    ELSIF OLD.transaction_type = 'transfer' THEN
      IF OLD.account_id IS NOT NULL THEN
        UPDATE public.accounts SET balance = balance + OLD.amount, updated_at = NOW()
          WHERE id = OLD.account_id;
      END IF;
      IF OLD.destination_account_id IS NOT NULL THEN
        UPDATE public.accounts SET balance = balance - OLD.amount, updated_at = NOW()
          WHERE id = OLD.destination_account_id;
      END IF;
    END IF;

    -- Apply NEW effect
    IF NEW.transaction_type = 'income' AND NEW.account_id IS NOT NULL THEN
      UPDATE public.accounts SET balance = balance + NEW.amount, updated_at = NOW()
        WHERE id = NEW.account_id;
    ELSIF NEW.transaction_type = 'expense'
          AND NEW.credit_card_id IS NULL
          AND NEW.account_id IS NOT NULL THEN
      UPDATE public.accounts SET balance = balance - NEW.amount, updated_at = NOW()
        WHERE id = NEW.account_id;
    ELSIF NEW.transaction_type = 'transfer' THEN
      IF NEW.account_id IS NOT NULL THEN
        UPDATE public.accounts SET balance = balance - NEW.amount, updated_at = NOW()
          WHERE id = NEW.account_id;
      END IF;
      IF NEW.destination_account_id IS NOT NULL THEN
        UPDATE public.accounts SET balance = balance + NEW.amount, updated_at = NOW()
          WHERE id = NEW.destination_account_id;
      END IF;
    END IF;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Re-attach trigger
DROP TRIGGER IF EXISTS on_transaction_change ON public.transactions;
CREATE TRIGGER on_transaction_change
  AFTER INSERT OR UPDATE OR DELETE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.update_account_balance();
