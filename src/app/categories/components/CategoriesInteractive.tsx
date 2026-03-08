'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import NavigationContainer from '@/components/common/NavigationContainer';
import Icon from '@/components/ui/AppIcon';
import { useAuth } from '@/contexts/AuthContext';
import { categoryService } from '@/lib/services/financeService';
import type { Category } from '@/lib/supabase/types';

const COLOR_OPTIONS = [
  '#2D5A3D', '#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B',
  '#10B981', '#EF4444', '#06B6D4', '#F97316', '#6366F1',
  '#84CC16', '#14B8A6', '#A855F7', '#F43F5E', '#64748B',
];

const ICON_OPTIONS = [
  'TagIcon', 'ShoppingCartIcon', 'HomeIcon', 'TruckIcon',
  'HeartIcon', 'AcademicCapIcon', 'BriefcaseIcon', 'GlobeAltIcon',
  'MusicalNoteIcon', 'SparklesIcon', 'CurrencyDollarIcon', 'ChartPieIcon',
  'BuildingStorefrontIcon', 'DevicePhoneMobileIcon', 'BoltIcon', 'GiftIcon',
];

const TYPE_LABELS: Record<string, string> = {
  income: 'Receita',
  expense: 'Despesa',
  '': 'Ambos',
};

interface CategoryFormData {
  name: string;
  icon: string;
  color: string;
  transactionType: string;
}

const emptyForm: CategoryFormData = {
  name: '',
  icon: 'TagIcon',
  color: '#6B7280',
  transactionType: '',
};

interface CategoryModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialData?: CategoryFormData & { id: string };
  onClose: () => void;
  onSubmit: (data: CategoryFormData) => Promise<void>;
  error: string;
}

function CategoryModal({ isOpen, mode, initialData, onClose, onSubmit, error }: CategoryModalProps) {
  const [form, setForm] = useState<CategoryFormData>(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setForm(initialData ? { name: initialData.name, icon: initialData.icon, color: initialData.color, transactionType: initialData.transactionType || '' } : emptyForm);
      setFormError('');
    }
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { setFormError('Nome é obrigatório'); return; }
    setSubmitting(true);
    setFormError('');
    try {
      await onSubmit(form);
    } catch (err: any) {
      setFormError(err?.message || 'Erro ao salvar categoria');
    } finally {
      setSubmitting(false);
    }
  };

  const displayError = formError || error;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-foreground/40" onClick={onClose} aria-hidden="true" />
      <div className="relative bg-card rounded-xl shadow-brand-xl border border-border w-full max-w-md overflow-hidden max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border sticky top-0 bg-card z-10">
          <h2 className="font-heading font-semibold text-lg text-foreground">
            {mode === 'create' ? 'Nova Categoria' : 'Editar Categoria'}
          </h2>
          <button onClick={onClose} className="btn-icon" aria-label="Fechar">
            <Icon name="XMarkIcon" size={20} variant="outline" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {displayError && (
            <div className="flex items-center gap-2 bg-error/10 border border-error/20 text-error rounded-lg px-3 py-2.5 text-sm font-caption">
              <Icon name="ExclamationCircleIcon" size={16} variant="outline" />
              {displayError}
            </div>
          )}

          {/* Name */}
          <div>
            <label className="block text-xs font-caption font-medium text-foreground mb-1">Nome da Categoria *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Ex: Alimentação, Salário..."
              className="input-field"
            />
          </div>

          {/* Type */}
          <div>
            <label className="block text-xs font-caption font-medium text-foreground mb-1">Tipo</label>
            <select
              value={form.transactionType}
              onChange={(e) => setForm((p) => ({ ...p, transactionType: e.target.value }))}
              className="input-field"
            >
              <option value="">Ambos (Receita e Despesa)</option>
              <option value="income">Receita</option>
              <option value="expense">Despesa</option>
            </select>
          </div>

          {/* Color */}
          <div>
            <label className="block text-xs font-caption font-medium text-foreground mb-2">Cor</label>
            <div className="flex flex-wrap gap-2">
              {COLOR_OPTIONS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, color }))}
                  className={`w-8 h-8 rounded-full transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97] ${form.color === color ? 'ring-2 ring-offset-2 ring-foreground scale-110' : ''}`}
                  style={{ backgroundColor: color }}
                  aria-label={`Cor ${color}`}
                />
              ))}
            </div>
          </div>

          {/* Icon */}
          <div>
            <label className="block text-xs font-caption font-medium text-foreground mb-2">Ícone</label>
            <div className="flex flex-wrap gap-2">
              {ICON_OPTIONS.map((iconName) => (
                <button
                  key={iconName}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, icon: iconName }))}
                  className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97] ${
                    form.icon === iconName ? 'bg-primary/20 text-primary ring-1 ring-primary' : 'bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground'
                  }`}
                  aria-label={iconName}
                >
                  <Icon name={iconName as any} size={18} variant="outline" />
                </button>
              ))}
            </div>
          </div>

          {/* Preview */}
          <div className="bg-muted/50 rounded-lg p-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${form.color}20` }}>
              <Icon name={form.icon as any} size={18} variant="outline" style={{ color: form.color }} />
            </div>
            <div>
              <p className="text-sm font-caption font-medium text-foreground">{form.name || 'Nome da categoria'}</p>
              <p className="text-xs font-caption text-muted-foreground">{TYPE_LABELS[form.transactionType] || 'Ambos'}</p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Cancelar
            </button>
            <button type="submit" disabled={submitting} className="btn-primary flex-1 disabled:opacity-60">
              {submitting ? 'Salvando...' : mode === 'create' ? 'Criar Categoria' : 'Salvar Alterações'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CategoriesInteractive() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [modalError, setModalError] = useState('');

  const loadCategories = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      await categoryService.ensureUserHasCategories(user.id);
      const cats = await categoryService.getAll(user.id);
      setCategories(cats);
    } catch (err: any) {
      setError('Erro ao carregar categorias. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading && !user) { router.replace('/login'); return; }
    if (user) loadCategories();
  }, [user, authLoading, loadCategories, router]);

  const handleCreate = async (data: { name: string; icon: string; color: string; transactionType: string }) => {
    if (!user) return;
    setModalError('');
    await categoryService.create(user.id, {
      name: data.name,
      icon: data.icon,
      color: data.color,
      transactionType: data.transactionType || undefined,
    });
    await loadCategories();
    setModalOpen(false);
  };

  const handleUpdate = async (data: { name: string; icon: string; color: string; transactionType: string }) => {
    if (!user || !editingCategory) return;
    setModalError('');
    await categoryService.update(editingCategory.id, user.id, {
      name: data.name,
      icon: data.icon,
      color: data.color,
      transactionType: data.transactionType || undefined,
    });
    await loadCategories();
    setEditingCategory(null);
    setModalOpen(false);
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    setDeletingId(id);
    setError('');
    try {
      await categoryService.deactivate(id, user.id);
      await loadCategories();
    } catch (err: any) {
      setError('Erro ao excluir categoria.');
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  const openCreate = () => {
    setEditingCategory(null);
    setModalMode('create');
    setModalError('');
    setModalOpen(true);
  };

  const openEdit = (cat: Category) => {
    setEditingCategory(cat);
    setModalMode('edit');
    setModalError('');
    setModalOpen(true);
  };

  const filteredCategories = categories.filter((c) => {
    if (filterType === 'all') return true;
    return c.transactionType === filterType || !c.transactionType;
  });

  const systemCategories = filteredCategories.filter((c) => c.isSystem);
  const userCategories = filteredCategories.filter((c) => !c.isSystem);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <svg className="animate-spin h-8 w-8 text-primary" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <NavigationContainer />

      <main className="max-w-[1200px] mx-auto px-4 py-6 pb-24 md:pb-8" style={{ paddingTop: '88px' }}>
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-heading font-semibold text-2xl text-foreground">Categorias</h1>
            <p className="text-sm font-caption text-muted-foreground mt-0.5">Gerencie suas categorias de transações</p>
          </div>
          <button
            onClick={openCreate}
            className="btn-primary flex items-center gap-2"
          >
            <Icon name="PlusIcon" size={16} variant="outline" />
            Nova Categoria
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 bg-error/10 border border-error/20 text-error rounded-lg px-4 py-3 mb-4 text-sm font-caption">
            <Icon name="ExclamationCircleIcon" size={16} variant="outline" />
            {error}
            <button onClick={loadCategories} className="ml-auto text-xs underline">Tentar novamente</button>
          </div>
        )}

        {/* Filter Tabs */}
        <div className="flex gap-2 mb-6">
          {(['all', 'income', 'expense'] as const).map((t) => (
            <button
              key={t}
              onClick={() => setFilterType(t)}
              className={`px-4 py-2 rounded-lg text-sm font-caption font-medium transition-all duration-[250ms] min-h-[40px] ${
                filterType === t ? 'bg-primary text-primary-foreground' : 'btn-secondary'
              }`}
            >
              {t === 'all' ? 'Todas' : t === 'income' ? 'Receita' : 'Despesa'}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-3">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="bg-card border border-border rounded-xl p-4 animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-muted" />
                  <div className="flex-1">
                    <div className="h-4 bg-muted rounded w-1/3 mb-2" />
                    <div className="h-3 bg-muted rounded w-1/4" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-6">
            {/* System Categories */}
            {systemCategories.length > 0 && (
              <section>
                <div className="flex items-center gap-2 mb-3">
                  <h2 className="font-heading font-semibold text-base text-foreground">Categorias Padrão</h2>
                  <span className="text-xs font-caption bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{systemCategories.length}</span>
                  <span className="text-xs font-caption text-muted-foreground ml-1">— somente leitura</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {systemCategories.map((cat) => (
                    <div key={cat.id} className="bg-card border border-border rounded-xl p-4 flex items-center gap-3 opacity-80">
                      <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${cat.color}20` }}>
                        <Icon name={(cat.icon || 'TagIcon') as any} size={20} variant="outline" style={{ color: cat.color || '#6B7280' }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-caption font-medium text-sm text-foreground truncate">{cat.name}</p>
                        <p className="text-xs font-caption text-muted-foreground">{TYPE_LABELS[cat.transactionType || ''] || 'Ambos'}</p>
                      </div>
                      <span className="text-[10px] font-caption bg-muted text-muted-foreground px-2 py-0.5 rounded-full flex-shrink-0">Padrão</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* User Categories */}
            <section>
              <div className="flex items-center gap-2 mb-3">
                <h2 className="font-heading font-semibold text-base text-foreground">Minhas Categorias</h2>
                <span className="text-xs font-caption bg-muted text-muted-foreground px-2 py-0.5 rounded-full">{userCategories.length}</span>
              </div>
              {userCategories.length === 0 ? (
                <div className="bg-card border border-border rounded-xl p-8 flex flex-col items-center justify-center text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-3">
                    <Icon name="TagIcon" size={24} variant="outline" className="text-primary" />
                  </div>
                  <p className="font-caption font-medium text-foreground mb-1">Nenhuma categoria personalizada</p>
                  <p className="text-sm font-caption text-muted-foreground mb-4">Crie categorias personalizadas para organizar melhor suas finanças.</p>
                  <button
                    onClick={openCreate}
                    className="flex items-center gap-2 bg-primary text-primary-foreground text-sm font-caption font-medium rounded-lg px-4 py-2.5 hover:bg-primary/90 transition-all active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring min-h-[44px]"
                  >
                    <Icon name="PlusIcon" size={16} variant="outline" />
                    Criar Categoria
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {userCategories.map((cat) => (
                    <div key={cat.id} className="bg-card border border-border rounded-xl p-4 flex items-center gap-3 hover:shadow-brand-sm transition-all duration-[250ms]">
                      <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ backgroundColor: `${cat.color}20` }}>
                        <Icon name={(cat.icon || 'TagIcon') as any} size={20} variant="outline" style={{ color: cat.color || '#6B7280' }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-caption font-medium text-sm text-foreground truncate">{cat.name}</p>
                        <p className="text-xs font-caption text-muted-foreground">{TYPE_LABELS[cat.transactionType || ''] || 'Ambos'}</p>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          onClick={() => openEdit(cat)}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          aria-label="Editar categoria"
                        >
                          <Icon name="PencilIcon" size={15} variant="outline" />
                        </button>
                        {confirmDeleteId === cat.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleDelete(cat.id)}
                              disabled={deletingId === cat.id}
                              className="text-[11px] font-caption bg-error text-white px-2 py-1 rounded-md border border-[rgba(220,38,38,0.3)] hover:bg-error/90 hover:shadow-[0_2px_6px_rgba(220,38,38,0.22)] transition-all active:scale-[0.97] disabled:opacity-60"
                            >
                              {deletingId === cat.id ? '...' : 'Confirmar'}
                            </button>
                            <button
                              onClick={() => setConfirmDeleteId(null)}
                              className="text-[11px] font-caption bg-muted text-muted-foreground px-2 py-1 rounded-md border border-[rgba(0,0,0,0.07)] dark:border-[rgba(255,255,255,0.06)] hover:bg-muted/80 transition-all active:scale-[0.97]"
                            >
                              Cancelar
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => setConfirmDeleteId(cat.id)}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-error hover:bg-error/10 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            aria-label="Excluir categoria"
                          >
                            <Icon name="TrashIcon" size={15} variant="outline" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <CategoryModal
        isOpen={modalOpen}
        mode={modalMode}
        initialData={editingCategory ? { id: editingCategory.id, name: editingCategory.name, icon: editingCategory.icon || 'TagIcon', color: editingCategory.color || '#6B7280', transactionType: editingCategory.transactionType || '' } : undefined}
        onClose={() => { setModalOpen(false); setEditingCategory(null); }}
        onSubmit={modalMode === 'create' ? handleCreate : handleUpdate}
        error={modalError}
      />
    </div>
  );
}
