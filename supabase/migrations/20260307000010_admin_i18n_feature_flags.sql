-- FinanceOS — Admin, i18n & Feature Flags Migration
-- Adds: profiles.role, profiles.language, feature_flags table

-- ─── 1. Add columns to profiles ──────────────────────────────────────────────

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user'
    CHECK (role IN ('admin', 'user')),
  ADD COLUMN IF NOT EXISTS language TEXT NOT NULL DEFAULT 'pt-BR'
    CHECK (language IN ('pt-BR', 'en-US', 'es-ES'));

-- ─── 2. Create feature_flags table ───────────────────────────────────────────

CREATE TABLE IF NOT EXISTS public.feature_flags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  key TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL DEFAULT '',
  enabled_dev BOOLEAN NOT NULL DEFAULT false,
  enabled_staging BOOLEAN NOT NULL DEFAULT false,
  enabled_prod BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── 3. Indexes ───────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS idx_feature_flags_key ON public.feature_flags(key);

-- ─── 4. Functions ─────────────────────────────────────────────────────────────

-- Check if current user is admin (reads from profiles, safe for non-profiles tables)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  )
$$;

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ─── 5. Enable RLS ────────────────────────────────────────────────────────────

ALTER TABLE public.feature_flags ENABLE ROW LEVEL SECURITY;

-- ─── 6. RLS Policies ─────────────────────────────────────────────────────────

-- feature_flags: authenticated users can read
DROP POLICY IF EXISTS "authenticated_read_feature_flags" ON public.feature_flags;
CREATE POLICY "authenticated_read_feature_flags"
  ON public.feature_flags
  FOR SELECT
  TO authenticated
  USING (true);

-- feature_flags: only admins can insert/update/delete
DROP POLICY IF EXISTS "admin_manage_feature_flags" ON public.feature_flags;
CREATE POLICY "admin_manage_feature_flags"
  ON public.feature_flags
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ─── 7. Triggers ─────────────────────────────────────────────────────────────

DROP TRIGGER IF EXISTS set_feature_flags_updated_at ON public.feature_flags;
CREATE TRIGGER set_feature_flags_updated_at
  BEFORE UPDATE ON public.feature_flags
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ─── 8. Seed default feature flags ───────────────────────────────────────────

INSERT INTO public.feature_flags (key, description, enabled_dev, enabled_staging, enabled_prod)
VALUES
  ('aiAssistant',           'Habilita o assistente de transações com IA no dashboard.',                    true,  true,  true),
  ('recurringTransactions', 'Painel de transações recorrentes na gestão de transações.',                   true,  true,  true),
  ('creditCardInvoices',    'Fluxo de faturas de cartão de crédito e pagamento de fatura.',                true,  true,  true),
  ('performanceOverlay',    'Overlay de métricas de performance (Core Web Vitals, tempo de rota).',        true,  true,  false),
  ('verboseLogging',        'Logs detalhados de debug no console do navegador.',                           true,  true,  false),
  ('analytics',             'Rastreamento Google Analytics.',                                              false, true,  true)
ON CONFLICT (key) DO NOTHING;
