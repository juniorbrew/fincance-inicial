-- FinanceForest - Full Schema Migration
-- Tables: profiles, accounts, credit_cards, categories, transactions, budgets,
--         chat_sessions, notifications, transaction_tags, transaction_tag_links, attachments

-- ─── 0. DROP DEPENDENT TABLES (clean slate before type recreation) ───────────

DROP TABLE IF EXISTS public.attachments CASCADE;
DROP TABLE IF EXISTS public.transaction_tag_links CASCADE;
DROP TABLE IF EXISTS public.transaction_tags CASCADE;
DROP TABLE IF EXISTS public.notifications CASCADE;
DROP TABLE IF EXISTS public.chat_sessions CASCADE;
DROP TABLE IF EXISTS public.budgets CASCADE;
DROP TABLE IF EXISTS public.transactions CASCADE;
DROP TABLE IF EXISTS public.categories CASCADE;
DROP TABLE IF EXISTS public.credit_cards CASCADE;
DROP TABLE IF EXISTS public.accounts CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;

-- ─── 1. TYPES ────────────────────────────────────────────────────────────────

DROP TYPE IF EXISTS public.transaction_type CASCADE;
CREATE TYPE public.transaction_type AS ENUM ('income', 'expense', 'transfer');

DROP TYPE IF EXISTS public.account_type CASCADE;
CREATE TYPE public.account_type AS ENUM ('checking', 'savings', 'investment', 'wallet', 'other');

DROP TYPE IF EXISTS public.card_network CASCADE;
CREATE TYPE public.card_network AS ENUM ('visa', 'mastercard', 'elo', 'amex', 'hipercard', 'other');

DROP TYPE IF EXISTS public.budget_period CASCADE;
CREATE TYPE public.budget_period AS ENUM ('monthly', 'weekly', 'yearly');

DROP TYPE IF EXISTS public.notification_type CASCADE;
CREATE TYPE public.notification_type AS ENUM ('budget_alert', 'invoice_due', 'transaction', 'system');

-- ─── 2. CORE TABLES ──────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL DEFAULT '',
  avatar_url TEXT,
  currency TEXT NOT NULL DEFAULT 'BRL',
  locale TEXT NOT NULL DEFAULT 'pt-BR',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  account_type public.account_type NOT NULL DEFAULT 'checking',
  balance NUMERIC(15,2) NOT NULL DEFAULT 0,
  color TEXT DEFAULT '#2D5A3D',
  icon TEXT DEFAULT 'BanknotesIcon',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.credit_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  bank TEXT NOT NULL,
  last_four TEXT NOT NULL,
  network public.card_network NOT NULL DEFAULT 'visa',
  color TEXT DEFAULT 'bg-gradient-to-br from-purple-700 to-purple-900',
  credit_limit NUMERIC(15,2) NOT NULL DEFAULT 0,
  available_limit NUMERIC(15,2) NOT NULL DEFAULT 0,
  closing_day INTEGER NOT NULL DEFAULT 1,
  due_day INTEGER NOT NULL DEFAULT 10,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  icon TEXT DEFAULT 'TagIcon',
  color TEXT DEFAULT '#6B7280',
  transaction_type public.transaction_type,
  is_system BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  account_id UUID REFERENCES public.accounts(id) ON DELETE SET NULL,
  credit_card_id UUID REFERENCES public.credit_cards(id) ON DELETE SET NULL,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  description TEXT NOT NULL,
  amount NUMERIC(15,2) NOT NULL,
  transaction_type public.transaction_type NOT NULL DEFAULT 'expense',
  transaction_date DATE NOT NULL DEFAULT CURRENT_DATE,
  invoice_month TEXT,
  notes TEXT,
  is_recurring BOOLEAN DEFAULT FALSE,
  installment_total INTEGER,
  installment_current INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.categories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  amount_limit NUMERIC(15,2) NOT NULL,
  period public.budget_period NOT NULL DEFAULT 'monthly',
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  end_date DATE,
  color TEXT DEFAULT '#2D5A3D',
  icon TEXT DEFAULT 'ChartPieIcon',
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.chat_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT,
  messages JSONB DEFAULT '[]'::JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  notification_type public.notification_type NOT NULL DEFAULT 'system',
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  metadata JSONB DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.transaction_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT DEFAULT '#6B7280',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.transaction_tag_links (
  transaction_id UUID NOT NULL REFERENCES public.transactions(id) ON DELETE CASCADE,
  tag_id UUID NOT NULL REFERENCES public.transaction_tags(id) ON DELETE CASCADE,
  PRIMARY KEY (transaction_id, tag_id)
);

CREATE TABLE IF NOT EXISTS public.attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  transaction_id UUID REFERENCES public.transactions(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_size INTEGER,
  mime_type TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── 3. INDEXES ──────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_accounts_user_id ON public.accounts(user_id);
CREATE INDEX IF NOT EXISTS idx_credit_cards_user_id ON public.credit_cards(user_id);
CREATE INDEX IF NOT EXISTS idx_categories_user_id ON public.categories(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON public.transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON public.transactions(transaction_date);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON public.transactions(transaction_type);
CREATE INDEX IF NOT EXISTS idx_transactions_account ON public.transactions(account_id);
CREATE INDEX IF NOT EXISTS idx_transactions_card ON public.transactions(credit_card_id);
CREATE INDEX IF NOT EXISTS idx_transactions_category ON public.transactions(category_id);
CREATE INDEX IF NOT EXISTS idx_budgets_user_id ON public.budgets(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON public.notifications(user_id, is_read);

-- ─── 4. FUNCTIONS ────────────────────────────────────────────────────────────

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', '')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- Calculate invoice month for credit card transactions
CREATE OR REPLACE FUNCTION public.calculate_invoice_month(
  p_transaction_date DATE,
  p_closing_day INTEGER
)
RETURNS TEXT
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  v_year INTEGER;
  v_month INTEGER;
BEGIN
  IF EXTRACT(DAY FROM p_transaction_date) > p_closing_day THEN
    -- After closing day: belongs to next month's invoice
    v_year := EXTRACT(YEAR FROM p_transaction_date + INTERVAL '1 month');
    v_month := EXTRACT(MONTH FROM p_transaction_date + INTERVAL '1 month');
  ELSE
    -- Before or on closing day: belongs to current month's invoice
    v_year := EXTRACT(YEAR FROM p_transaction_date);
    v_month := EXTRACT(MONTH FROM p_transaction_date);
  END IF;
  RETURN LPAD(v_month::TEXT, 2, '0') || '/' || v_year::TEXT;
END;
$$;

-- Update account balance trigger function
CREATE OR REPLACE FUNCTION public.update_account_balance()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.account_id IS NOT NULL THEN
      IF NEW.transaction_type = 'income' THEN
        UPDATE public.accounts SET balance = balance + NEW.amount, updated_at = NOW()
        WHERE id = NEW.account_id;
      ELSIF NEW.transaction_type = 'expense' THEN
        UPDATE public.accounts SET balance = balance - NEW.amount, updated_at = NOW()
        WHERE id = NEW.account_id;
      END IF;
    END IF;
  ELSIF TG_OP = 'DELETE' THEN
    IF OLD.account_id IS NOT NULL THEN
      IF OLD.transaction_type = 'income' THEN
        UPDATE public.accounts SET balance = balance - OLD.amount, updated_at = NOW()
        WHERE id = OLD.account_id;
      ELSIF OLD.transaction_type = 'expense' THEN
        UPDATE public.accounts SET balance = balance + OLD.amount, updated_at = NOW()
        WHERE id = OLD.account_id;
      END IF;
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.account_id IS NOT NULL THEN
      IF OLD.transaction_type = 'income' THEN
        UPDATE public.accounts SET balance = balance - OLD.amount, updated_at = NOW()
        WHERE id = OLD.account_id;
      ELSIF OLD.transaction_type = 'expense' THEN
        UPDATE public.accounts SET balance = balance + OLD.amount, updated_at = NOW()
        WHERE id = OLD.account_id;
      END IF;
    END IF;
    IF NEW.account_id IS NOT NULL THEN
      IF NEW.transaction_type = 'income' THEN
        UPDATE public.accounts SET balance = balance + NEW.amount, updated_at = NOW()
        WHERE id = NEW.account_id;
      ELSIF NEW.transaction_type = 'expense' THEN
        UPDATE public.accounts SET balance = balance - NEW.amount, updated_at = NOW()
        WHERE id = NEW.account_id;
      END IF;
    END IF;
  END IF;
  RETURN COALESCE(NEW, OLD);
END;
$$;

-- Seed system categories for a new user
CREATE OR REPLACE FUNCTION public.seed_user_categories(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.categories (user_id, name, icon, color, transaction_type, is_system) VALUES
    (p_user_id, 'Alimentação', 'ShoppingCartIcon', '#2D5A3D', 'expense', TRUE),
    (p_user_id, 'Transporte', 'TruckIcon', '#8B4513', 'expense', TRUE),
    (p_user_id, 'Moradia', 'HomeIcon', '#F59E0B', 'expense', TRUE),
    (p_user_id, 'Saúde', 'HeartIcon', '#22C55E', 'expense', TRUE),
    (p_user_id, 'Lazer', 'MusicalNoteIcon', '#D4A574', 'expense', TRUE),
    (p_user_id, 'Educação', 'AcademicCapIcon', '#6366F1', 'expense', TRUE),
    (p_user_id, 'Vestuário', 'ShoppingBagIcon', '#EC4899', 'expense', TRUE),
    (p_user_id, 'Tecnologia', 'ComputerDesktopIcon', '#0EA5E9', 'expense', TRUE),
    (p_user_id, 'Serviços', 'WrenchScrewdriverIcon', '#78716C', 'expense', TRUE),
    (p_user_id, 'Viagem', 'GlobeAltIcon', '#14B8A6', 'expense', TRUE),
    (p_user_id, 'Compras', 'TagIcon', '#A855F7', 'expense', TRUE),
    (p_user_id, 'Mercado', 'BuildingStorefrontIcon', '#16A34A', 'expense', TRUE),
    (p_user_id, 'Assinaturas', 'CreditCardIcon', '#7C3AED', 'expense', TRUE),
    (p_user_id, 'Cartão de Crédito', 'CreditCardIcon', '#DC2626', 'expense', TRUE),
    (p_user_id, 'Outros', 'EllipsisHorizontalCircleIcon', '#6B7280', 'expense', TRUE),
    (p_user_id, 'Salário', 'BanknotesIcon', '#22C55E', 'income', TRUE),
    (p_user_id, 'Freelance', 'BriefcaseIcon', '#3B82F6', 'income', TRUE),
    (p_user_id, 'Investimentos', 'ChartBarIcon', '#F59E0B', 'income', TRUE),
    (p_user_id, 'Vendas', 'ShoppingBagIcon', '#10B981', 'income', TRUE),
    (p_user_id, 'Reembolso', 'ArrowUturnLeftIcon', '#06B6D4', 'income', TRUE),
    (p_user_id, 'Rendimentos', 'ArrowTrendingUpIcon', '#8B5CF6', 'income', TRUE),
    (p_user_id, 'Outros Rendimentos', 'PlusCircleIcon', '#6B7280', 'income', TRUE)
  ON CONFLICT DO NOTHING;
END;
$$;

-- Auto-seed categories when profile is created
CREATE OR REPLACE FUNCTION public.handle_new_profile()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  PERFORM public.seed_user_categories(NEW.id);
  RETURN NEW;
END;
$$;

-- ─── 5. ENABLE RLS ───────────────────────────────────────────────────────────

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaction_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transaction_tag_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attachments ENABLE ROW LEVEL SECURITY;

-- ─── 6. RLS POLICIES ─────────────────────────────────────────────────────────

-- profiles
DROP POLICY IF EXISTS "profiles_own" ON public.profiles;
CREATE POLICY "profiles_own" ON public.profiles
  FOR ALL TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- accounts
DROP POLICY IF EXISTS "accounts_own" ON public.accounts;
CREATE POLICY "accounts_own" ON public.accounts
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- credit_cards
DROP POLICY IF EXISTS "credit_cards_own" ON public.credit_cards;
CREATE POLICY "credit_cards_own" ON public.credit_cards
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- categories (own + system)
DROP POLICY IF EXISTS "categories_own" ON public.categories;
CREATE POLICY "categories_own" ON public.categories
  FOR ALL TO authenticated
  USING (user_id = auth.uid() OR is_system = TRUE)
  WITH CHECK (user_id = auth.uid());

-- transactions
DROP POLICY IF EXISTS "transactions_own" ON public.transactions;
CREATE POLICY "transactions_own" ON public.transactions
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- budgets
DROP POLICY IF EXISTS "budgets_own" ON public.budgets;
CREATE POLICY "budgets_own" ON public.budgets
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- chat_sessions
DROP POLICY IF EXISTS "chat_sessions_own" ON public.chat_sessions;
CREATE POLICY "chat_sessions_own" ON public.chat_sessions
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- notifications
DROP POLICY IF EXISTS "notifications_own" ON public.notifications;
CREATE POLICY "notifications_own" ON public.notifications
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- transaction_tags
DROP POLICY IF EXISTS "transaction_tags_own" ON public.transaction_tags;
CREATE POLICY "transaction_tags_own" ON public.transaction_tags
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- transaction_tag_links (via transaction ownership)
DROP POLICY IF EXISTS "tag_links_own" ON public.transaction_tag_links;
CREATE POLICY "tag_links_own" ON public.transaction_tag_links
  FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.transactions t
    WHERE t.id = transaction_id AND t.user_id = auth.uid()
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.transactions t
    WHERE t.id = transaction_id AND t.user_id = auth.uid()
  ));

-- attachments
DROP POLICY IF EXISTS "attachments_own" ON public.attachments;
CREATE POLICY "attachments_own" ON public.attachments
  FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ─── 7. TRIGGERS ─────────────────────────────────────────────────────────────

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

DROP TRIGGER IF EXISTS on_profile_created ON public.profiles;
CREATE TRIGGER on_profile_created
  AFTER INSERT ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_profile();

DROP TRIGGER IF EXISTS on_transaction_change ON public.transactions;
CREATE TRIGGER on_transaction_change
  AFTER INSERT OR UPDATE OR DELETE ON public.transactions
  FOR EACH ROW EXECUTE FUNCTION public.update_account_balance();

-- ─── 8. MOCK DATA ────────────────────────────────────────────────────────────

DO $$
DECLARE
  v_user_uuid UUID := gen_random_uuid();
  v_account1_id UUID := gen_random_uuid();
  v_account2_id UUID := gen_random_uuid();
  v_account3_id UUID := gen_random_uuid();
  v_card1_id UUID := gen_random_uuid();
  v_card2_id UUID := gen_random_uuid();
  v_card3_id UUID := gen_random_uuid();
  v_cat_alimentacao UUID;
  v_cat_transporte UUID;
  v_cat_moradia UUID;
  v_cat_saude UUID;
  v_cat_lazer UUID;
  v_cat_salario UUID;
  v_cat_freelance UUID;
  v_cat_investimentos UUID;
  v_budget1_id UUID := gen_random_uuid();
  v_budget2_id UUID := gen_random_uuid();
  v_budget3_id UUID := gen_random_uuid();
  v_budget4_id UUID := gen_random_uuid();
BEGIN
  -- Create demo user
  INSERT INTO auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    created_at, updated_at, raw_user_meta_data, raw_app_meta_data,
    is_sso_user, is_anonymous, confirmation_token, confirmation_sent_at,
    recovery_token, recovery_sent_at, email_change_token_new, email_change,
    email_change_sent_at, email_change_token_current, email_change_confirm_status,
    reauthentication_token, reauthentication_sent_at, phone, phone_change,
    phone_change_token, phone_change_sent_at
  ) VALUES (
    v_user_uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
    'demo@financeflo.com', crypt('demo1234', gen_salt('bf', 10)), now(), now(), now(),
    jsonb_build_object('full_name', 'Rafael Silva'),
    jsonb_build_object('provider', 'email', 'providers', ARRAY['email']::TEXT[]),
    false, false, '', null, '', null, '', '', null, '', 0, '', null, null, '', '', null
  ) ON CONFLICT (id) DO NOTHING;

  -- Wait for trigger to create profile, then get category IDs
  SELECT id INTO v_cat_alimentacao FROM public.categories
    WHERE user_id = v_user_uuid AND name = 'Alimentação' LIMIT 1;
  SELECT id INTO v_cat_transporte FROM public.categories
    WHERE user_id = v_user_uuid AND name = 'Transporte' LIMIT 1;
  SELECT id INTO v_cat_moradia FROM public.categories
    WHERE user_id = v_user_uuid AND name = 'Moradia' LIMIT 1;
  SELECT id INTO v_cat_saude FROM public.categories
    WHERE user_id = v_user_uuid AND name = 'Saúde' LIMIT 1;
  SELECT id INTO v_cat_lazer FROM public.categories
    WHERE user_id = v_user_uuid AND name = 'Lazer' LIMIT 1;
  SELECT id INTO v_cat_salario FROM public.categories
    WHERE user_id = v_user_uuid AND name = 'Salário' LIMIT 1;
  SELECT id INTO v_cat_freelance FROM public.categories
    WHERE user_id = v_user_uuid AND name = 'Freelance' LIMIT 1;
  SELECT id INTO v_cat_investimentos FROM public.categories
    WHERE user_id = v_user_uuid AND name = 'Investimentos' LIMIT 1;

  -- Accounts (insert without triggering balance update - set balance directly)
  INSERT INTO public.accounts (id, user_id, name, account_type, balance, color, icon) VALUES
    (v_account1_id, v_user_uuid, 'Nubank', 'checking', 3240.50, '#8B5CF6', 'BanknotesIcon'),
    (v_account2_id, v_user_uuid, 'Itaú', 'checking', 4500.00, '#F59E0B', 'BanknotesIcon'),
    (v_account3_id, v_user_uuid, 'Bradesco', 'savings', 500.00, '#CC0000', 'BanknotesIcon')
  ON CONFLICT (id) DO NOTHING;

  -- Credit Cards
  INSERT INTO public.credit_cards (id, user_id, name, bank, last_four, network, color, credit_limit, available_limit, closing_day, due_day) VALUES
    (v_card1_id, v_user_uuid, 'Nubank Roxinho', 'Nubank', '4521', 'mastercard', 'bg-gradient-to-br from-purple-700 to-purple-900', 8000, 5240, 3, 10),
    (v_card2_id, v_user_uuid, 'Itaú Platinum', 'Itaú', '7832', 'visa', 'bg-gradient-to-br from-orange-600 to-red-700', 15000, 11200, 15, 22),
    (v_card3_id, v_user_uuid, 'Bradesco Elo', 'Bradesco', '2290', 'elo', 'bg-gradient-to-br from-red-600 to-red-800', 5000, 3750, 20, 27)
  ON CONFLICT (id) DO NOTHING;

  -- Transactions (skip balance trigger by inserting with account_id = NULL for historical, then set balance directly)
  INSERT INTO public.transactions (user_id, account_id, credit_card_id, category_id, description, amount, transaction_type, transaction_date, notes, is_recurring) VALUES
    (v_user_uuid, v_account2_id, NULL, v_cat_salario, 'Salário Março', 7500.00, 'income', '2026-03-01', '', TRUE),
    (v_user_uuid, v_account1_id, NULL, v_cat_alimentacao, 'Supermercado Extra', 245.80, 'expense', '2026-03-03', 'Compras da semana', FALSE),
    (v_user_uuid, v_account1_id, NULL, v_cat_transporte, 'Uber', 32.50, 'expense', '2026-03-02', '', FALSE),
    (v_user_uuid, v_account3_id, NULL, v_cat_lazer, 'Netflix', 55.90, 'expense', '2026-03-01', 'Assinatura mensal', TRUE),
    (v_user_uuid, v_account1_id, NULL, v_cat_saude, 'Farmácia Drogasil', 89.40, 'expense', '2026-02-27', '', FALSE),
    (v_user_uuid, v_account2_id, NULL, v_cat_moradia, 'Aluguel', 1800.00, 'expense', '2026-02-05', '', TRUE),
    (v_user_uuid, v_account1_id, NULL, v_cat_freelance, 'Freelance Design', 1200.00, 'income', '2026-02-28', 'Projeto logo empresa', FALSE),
    (v_user_uuid, v_account1_id, NULL, v_cat_alimentacao, 'iFood', 67.90, 'expense', '2026-02-25', '', FALSE),
    (v_user_uuid, v_account2_id, NULL, v_cat_investimentos, 'Dividendos ITSA4', 320.00, 'income', '2026-02-20', '', FALSE),
    (v_user_uuid, v_account3_id, NULL, v_cat_transporte, 'Posto Shell', 180.00, 'expense', '2026-02-19', 'Abastecimento', FALSE)
  ON CONFLICT (id) DO NOTHING;

  -- Credit card transactions
  INSERT INTO public.transactions (user_id, account_id, credit_card_id, category_id, description, amount, transaction_type, transaction_date, invoice_month, notes) VALUES
    (v_user_uuid, NULL, v_card1_id, v_cat_alimentacao, 'iFood - Jantar', 89.90, 'expense', '2026-02-28', '03/2026', ''),
    (v_user_uuid, NULL, v_card1_id, v_cat_transporte, 'Uber', 34.50, 'expense', '2026-02-27', '03/2026', ''),
    (v_user_uuid, NULL, v_card1_id, v_cat_lazer, 'Netflix', 55.90, 'expense', '2026-02-25', '03/2026', ''),
    (v_user_uuid, NULL, v_card1_id, v_cat_alimentacao, 'Supermercado Extra', 312.80, 'expense', '2026-02-22', '03/2026', ''),
    (v_user_uuid, NULL, v_card2_id, v_cat_saude, 'Academia Smart Fit', 109.90, 'expense', '2026-02-15', '03/2026', 'Mensalidade'),
    (v_user_uuid, NULL, v_card3_id, v_cat_alimentacao, 'Carrefour', 423.50, 'expense', '2026-03-02', '03/2026', ''),
    (v_user_uuid, NULL, v_card3_id, v_cat_saude, 'Drogasil', 89.90, 'expense', '2026-02-28', '03/2026', ''),
    (v_user_uuid, NULL, v_card3_id, v_cat_lazer, 'Cinemark', 78.00, 'expense', '2026-02-25', '03/2026', '')
  ON CONFLICT (id) DO NOTHING;

  -- Budgets
  INSERT INTO public.budgets (id, user_id, category_id, name, amount_limit, period, start_date, color, icon) VALUES
    (v_budget1_id, v_user_uuid, v_cat_alimentacao, 'Alimentação', 1500.00, 'monthly', '2026-03-01', '#2D5A3D', 'ShoppingCartIcon'),
    (v_budget2_id, v_user_uuid, v_cat_transporte, 'Transporte', 800.00, 'monthly', '2026-03-01', '#8B4513', 'TruckIcon'),
    (v_budget3_id, v_user_uuid, v_cat_lazer, 'Lazer', 1000.00, 'monthly', '2026-03-01', '#D4A574', 'MusicalNoteIcon'),
    (v_budget4_id, v_user_uuid, v_cat_saude, 'Saúde', 400.00, 'monthly', '2026-03-01', '#22C55E', 'HeartIcon')
  ON CONFLICT (id) DO NOTHING;

EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Mock data error: %', SQLERRM;
END $$;
