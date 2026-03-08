-- Accounts Module Enhancement
-- Adds: destination_account_id to transactions, institution + initial_balance to accounts
-- Fixes: update_account_balance trigger to handle TRANSFER type correctly

-- ─── 1. ALTER accounts table ─────────────────────────────────────────────────

ALTER TABLE public.accounts
  ADD COLUMN IF NOT EXISTS institution TEXT DEFAULT '',
  ADD COLUMN IF NOT EXISTS initial_balance NUMERIC(15,2) NOT NULL DEFAULT 0;

-- ─── 2. ALTER transactions table ─────────────────────────────────────────────

ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS destination_account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_transactions_destination_account ON public.transactions(destination_account_id);

-- ─── 3. Fix update_account_balance trigger to handle TRANSFER ─────────────────

CREATE OR REPLACE FUNCTION public.update_account_balance()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    -- income: credit origin account
    IF NEW.transaction_type = 'income' AND NEW.account_id IS NOT NULL THEN
      UPDATE public.accounts SET balance = balance + NEW.amount, updated_at = NOW()
        WHERE id = NEW.account_id;
    -- expense: debit origin account
    ELSIF NEW.transaction_type = 'expense' AND NEW.account_id IS NOT NULL THEN
      UPDATE public.accounts SET balance = balance - NEW.amount, updated_at = NOW()
        WHERE id = NEW.account_id;
    -- transfer: debit origin, credit destination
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

  ELSIF TG_OP = 'DELETE' THEN
    -- Reverse the original effect
    IF OLD.transaction_type = 'income' AND OLD.account_id IS NOT NULL THEN
      UPDATE public.accounts SET balance = balance - OLD.amount, updated_at = NOW()
        WHERE id = OLD.account_id;
    ELSIF OLD.transaction_type = 'expense' AND OLD.account_id IS NOT NULL THEN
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
    -- Reverse old effect
    IF OLD.transaction_type = 'income' AND OLD.account_id IS NOT NULL THEN
      UPDATE public.accounts SET balance = balance - OLD.amount, updated_at = NOW()
        WHERE id = OLD.account_id;
    ELSIF OLD.transaction_type = 'expense' AND OLD.account_id IS NOT NULL THEN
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
    -- Apply new effect
    IF NEW.transaction_type = 'income' AND NEW.account_id IS NOT NULL THEN
      UPDATE public.accounts SET balance = balance + NEW.amount, updated_at = NOW()
        WHERE id = NEW.account_id;
    ELSIF NEW.transaction_type = 'expense' AND NEW.account_id IS NOT NULL THEN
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

-- Re-attach trigger (function replaced in-place, trigger already exists)
DROP TRIGGER IF EXISTS on_transaction_change ON public.transactions;
CREATE TRIGGER on_transaction_change
  AFTER INSERT OR UPDATE OR DELETE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.update_account_balance();
