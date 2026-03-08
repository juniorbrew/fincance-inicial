-- Migration: Add UNIQUE constraint on (user_id, name) for categories table
-- Step 1: Remove duplicate categories (keep oldest by created_at)
-- Step 2: Add UNIQUE constraint to prevent future duplicates
-- Step 3: Update seed_user_categories to use ON CONFLICT (user_id, name) DO NOTHING

-- ─── 1. DEDUPLICATE EXISTING CATEGORIES ──────────────────────────────────────
-- Delete duplicates, keeping the oldest record (smallest created_at) per (user_id, name)
DELETE FROM public.categories
WHERE id IN (
  SELECT id FROM (
    SELECT
      id,
      ROW_NUMBER() OVER (
        PARTITION BY user_id, name
        ORDER BY created_at ASC, id ASC
      ) AS rn
    FROM public.categories
  ) ranked
  WHERE rn > 1
);

-- ─── 2. ADD UNIQUE CONSTRAINT ────────────────────────────────────────────────
-- Use a partial unique index so ON CONFLICT (user_id, name) works correctly
DROP INDEX IF EXISTS idx_categories_user_id_name_unique;
CREATE UNIQUE INDEX idx_categories_user_id_name_unique
  ON public.categories (user_id, name);

-- ─── 3. UPDATE seed_user_categories TO USE ON CONFLICT (user_id, name) ───────
CREATE OR REPLACE FUNCTION public.seed_user_categories(p_user_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.categories (user_id, name, icon, color, transaction_type, is_system) VALUES
    (p_user_id, 'Alimentação',       'ShoppingCartIcon',  '#2D5A3D', 'expense', TRUE),
    (p_user_id, 'Transporte',        'TruckIcon',         '#8B4513', 'expense', TRUE),
    (p_user_id, 'Moradia',           'HomeIcon',          '#F59E0B', 'expense', TRUE),
    (p_user_id, 'Saúde',             'HeartIcon',         '#22C55E', 'expense', TRUE),
    (p_user_id, 'Lazer',             'MusicalNoteIcon',   '#D4A574', 'expense', TRUE),
    (p_user_id, 'Educação',          'AcademicCapIcon',   '#3B82F6', 'expense', TRUE),
    (p_user_id, 'Vestuário',         'ShoppingBagIcon',   '#EC4899', 'expense', TRUE),
    (p_user_id, 'Tecnologia',        'ComputerDesktopIcon','#6366F1','expense', TRUE),
    (p_user_id, 'Viagens',           'GlobeAltIcon',      '#14B8A6', 'expense', TRUE),
    (p_user_id, 'Outros Gastos',     'EllipsisHorizontalCircleIcon','#6B7280','expense',TRUE),
    (p_user_id, 'Salário',           'BriefcaseIcon',     '#10B981', 'income',  TRUE),
    (p_user_id, 'Freelance',         'WrenchScrewdriverIcon','#F97316','income', TRUE),
    (p_user_id, 'Investimentos',     'ChartBarIcon',      '#8B5CF6', 'income',  TRUE),
    (p_user_id, 'Outros Rendimentos','PlusCircleIcon',    '#6B7280', 'income',  TRUE)
  ON CONFLICT (user_id, name) DO NOTHING;
END;
$$;
