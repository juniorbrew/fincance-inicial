'use client';

import React, { useState, useEffect } from 'react';
import Icon from '@/components/ui/AppIcon';
import type { Category } from '@/lib/supabase/types';

interface BudgetModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: { name: string; categoryId?: string; amountLimit: number; color: string; icon: string }) => void;
  categories: Category[];
  initialData?: { name: string; categoryId?: string; amountLimit: number; color: string; icon: string };
  mode: 'create' | 'edit';
}

const COLOR_OPTIONS = [
  '#2D5A3D', '#3B82F6', '#8B5CF6', '#EC4899', '#F59E0B',
  '#10B981', '#EF4444', '#06B6D4', '#F97316', '#6366F1',
];

const ICON_OPTIONS = [
  'ChartPieIcon', 'ShoppingCartIcon', 'HomeIcon', 'TruckIcon',
  'HeartIcon', 'AcademicCapIcon', 'BriefcaseIcon', 'GlobeAltIcon',
  'MusicalNoteIcon', 'SparklesIcon', 'CurrencyDollarIcon', 'TagIcon',
];

export default function BudgetModal({ isOpen, onClose, onSubmit, categories, initialData, mode }: BudgetModalProps) {
  const [form, setForm] = useState({
    name: '',
    categoryId: '',
    amountLimit: '',
    color: '#2D5A3D',
    icon: 'ChartPieIcon',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (initialData) {
      setForm({
        name: initialData.name,
        categoryId: initialData.categoryId || '',
        amountLimit: String(initialData.amountLimit),
        color: initialData.color,
        icon: initialData.icon,
      });
    } else {
      setForm({ name: '', categoryId: '', amountLimit: '', color: '#2D5A3D', icon: 'ChartPieIcon' });
    }
    setErrors({});
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!form.name.trim()) newErrors.name = 'Nome é obrigatório';
    if (!form.amountLimit || isNaN(Number(form.amountLimit)) || Number(form.amountLimit) <= 0)
      newErrors.amountLimit = 'Valor limite deve ser maior que zero';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await onSubmit({
        name: form.name.trim(),
        categoryId: form.categoryId || undefined,
        amountLimit: Number(form.amountLimit),
        color: form.color,
        icon: form.icon,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={mode === 'create' ? 'Criar orçamento' : 'Editar orçamento'}>
      <div className="absolute inset-0 bg-foreground/40" onClick={onClose} aria-hidden="true" />
      <div className="relative bg-card rounded-xl shadow-brand-xl border border-border w-full max-w-md overflow-hidden max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border sticky top-0 bg-card z-10">
          <h2 className="font-heading font-semibold text-lg text-foreground">
            {mode === 'create' ? 'Novo Orçamento' : 'Editar Orçamento'}
          </h2>
          <button
            onClick={onClose}
            className="btn-icon"
            aria-label="Fechar"
          >
            <Icon name="XMarkIcon" size={20} variant="outline" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {/* Name */}
          <div>
            <label className="block text-xs font-caption font-medium text-foreground mb-1">Nome do Orçamento</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="Ex: Alimentação, Lazer..."
              className="input-field"
            />
            {errors.name && <p className="text-xs text-error mt-1">{errors.name}</p>}
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-caption font-medium text-foreground mb-1">Categoria (opcional)</label>
            <select
              value={form.categoryId}
              onChange={(e) => setForm((p) => ({ ...p, categoryId: e.target.value }))}
              className="input-field"
            >
              <option value="">Sem categoria vinculada</option>
              {categories.filter((c) => c.transactionType === 'expense' || !c.transactionType).map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>

          {/* Amount Limit */}
          <div>
            <label className="block text-xs font-caption font-medium text-foreground mb-1">Valor Limite (R$)</label>
            <input
              type="number"
              value={form.amountLimit}
              onChange={(e) => setForm((p) => ({ ...p, amountLimit: e.target.value }))}
              placeholder="0,00"
              min="0.01"
              step="0.01"
              className="input-field"
            />
            {errors.amountLimit && <p className="text-xs text-error mt-1">{errors.amountLimit}</p>}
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
                  className={`w-8 h-8 rounded-full transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97] ${
                    form.color === color ? 'ring-2 ring-offset-2 ring-foreground scale-110' : ''
                  }`}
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
                    form.icon === iconName
                      ? 'bg-primary/20 text-primary ring-1 ring-primary' :'bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground'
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
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0"
              style={{ backgroundColor: `${form.color}20` }}
            >
              <Icon name={form.icon as any} size={18} variant="outline" style={{ color: form.color }} />
            </div>
            <div>
              <p className="text-sm font-caption font-medium text-foreground">{form.name || 'Nome do orçamento'}</p>
              <p className="text-xs font-caption text-muted-foreground">
                Limite: {form.amountLimit ? new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(form.amountLimit)) : 'R$ 0,00'}
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary flex-1"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary flex-1"
            >
              {submitting ? 'Salvando...' : mode === 'create' ? 'Criar Orçamento' : 'Salvar Alterações'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
