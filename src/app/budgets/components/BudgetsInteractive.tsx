'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import NavigationContainer from '@/components/common/NavigationContainer';
import Icon from '@/components/ui/AppIcon';
import { useAuth } from '@/contexts/AuthContext';
import { budgetService, categoryService } from '@/lib/services/financeService';
import type { Budget, Category } from '@/lib/supabase/types';
import BudgetModal from './BudgetModal';

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

interface BudgetWithSpent extends Budget {
  spent: number;
}

const BudgetsInteractive: React.FC = () => {
  const router = useRouter();
  const { user } = useAuth();

  const [budgets, setBudgets] = useState<BudgetWithSpent[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<BudgetWithSpent | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Stable values — computed once at component mount, not on every render
  const [year] = useState(() => new Date().getFullYear());
  const [month] = useState(() => new Date().getMonth() + 1);
  // Guard: prevent double-fetch when user reference changes but is the same user
  const loadedForUserRef = useRef<string | null>(null);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [budgetsData, catsData] = await Promise.all([
        budgetService.getAllWithSpent(user.id, year, month),
        categoryService.getAll(user.id),
      ]);
      setBudgets(budgetsData as BudgetWithSpent[]);
      setCategories(catsData);
    } catch (err: any) {
      console.error('Budgets load error:', err);
      setError('Erro ao carregar orçamentos. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }, [user, year, month]);

  useEffect(() => {
    if (!user) {
      loadedForUserRef.current = null;
      return;
    }
    // Skip if we already loaded for this exact user id
    if (loadedForUserRef.current === user.id) return;
    loadedForUserRef.current = user.id;
    loadData();
  }, [user, loadData]);

  const handleCreate = async (data: { name: string; categoryId?: string; amountLimit: number; color: string; icon: string }) => {
    if (!user) return;
    setError('');
    try {
      await budgetService.create(user.id, data);
      await loadData();
      setModalOpen(false);
    } catch (err: any) {
      console.error('[handleCreate] budget error:', err);
      const msg = err?.message || err?.details || 'Erro desconhecido';
      setError(`Erro ao criar orçamento: ${msg}`);
    }
  };

  const handleUpdate = async (data: { name: string; categoryId?: string; amountLimit: number; color: string; icon: string }) => {
    if (!editingBudget) return;
    setError('');
    try {
      await budgetService.update(editingBudget.id, data);
      await loadData();
      setEditingBudget(null);
      setModalOpen(false);
    } catch (err: any) {
      console.error('[handleUpdate] budget error:', err);
      const msg = err?.message || err?.details || 'Erro desconhecido';
      setError(`Erro ao atualizar orçamento: ${msg}`);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await budgetService.delete(id);
      await loadData();
    } catch (err: any) {
      console.error('Delete budget error:', err);
      setError('Erro ao excluir orçamento.');
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  };

  const openCreate = () => {
    setEditingBudget(null);
    setModalOpen(true);
  };

  const openEdit = (budget: BudgetWithSpent) => {
    setEditingBudget(budget);
    setModalOpen(true);
  };

  const totalLimit = budgets.reduce((s, b) => s + b.amountLimit, 0);
  const totalSpent = budgets.reduce((s, b) => s + (b.spent || 0), 0);
  const overBudgetCount = budgets.filter((b) => (b.spent || 0) >= b.amountLimit).length;

  const monthName = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  return (
    <div className="min-h-screen bg-background">
      <NavigationContainer />

      <main className="max-w-[1200px] mx-auto px-4 py-6 pb-24 md:pb-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-heading font-semibold text-2xl text-foreground">Orçamentos</h1>
            <p className="text-sm font-caption text-muted-foreground mt-0.5 capitalize">{monthName}</p>
          </div>
          <button
            onClick={openCreate}
            className="btn-primary"
          >
            <Icon name="PlusIcon" size={16} variant="outline" />
            Novo Orçamento
          </button>
        </div>

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 bg-error/10 border border-error/20 text-error rounded-lg px-4 py-3 mb-4 text-sm font-caption">
            <Icon name="ExclamationCircleIcon" size={16} variant="outline" />
            {error}
            <button onClick={loadData} className="ml-auto text-xs underline">Tentar novamente</button>
          </div>
        )}

        {/* Summary Cards */}
        {!loading && budgets.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
            <div className="bg-card border border-border rounded-xl p-4 shadow-brand-sm">
              <p className="text-xs font-caption text-muted-foreground mb-1">Total Orçado</p>
              <p className="font-heading font-semibold text-xl text-foreground">{formatCurrency(totalLimit)}</p>
            </div>
            <div className="bg-card border border-border rounded-xl p-4 shadow-brand-sm">
              <p className="text-xs font-caption text-muted-foreground mb-1">Total Gasto</p>
              <p className={`font-heading font-semibold text-xl ${totalSpent > totalLimit ? 'text-error' : 'text-foreground'}`}>
                {formatCurrency(totalSpent)}
              </p>
            </div>
            <div className="bg-card border border-border rounded-xl p-4 shadow-brand-sm">
              <p className="text-xs font-caption text-muted-foreground mb-1">Orçamentos Excedidos</p>
              <p className={`font-heading font-semibold text-xl ${overBudgetCount > 0 ? 'text-error' : 'text-success'}`}>
                {overBudgetCount} / {budgets.length}
              </p>
            </div>
          </div>
        )}

        {/* Budget List */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="bg-card border border-border rounded-xl p-5 animate-pulse">
                <div className="h-4 bg-muted rounded w-1/3 mb-3" />
                <div className="h-3 bg-muted rounded w-full mb-2" />
                <div className="h-2 bg-muted rounded-full w-full" />
              </div>
            ))}
          </div>
        ) : budgets.length === 0 ? (
          <div className="bg-card border border-border rounded-xl p-12 flex flex-col items-center justify-center text-center">
            <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mb-4">
              <Icon name="ChartPieIcon" size={28} variant="outline" className="text-primary" />
            </div>
            <h3 className="font-heading font-semibold text-lg text-foreground mb-1">Nenhum orçamento criado</h3>
            <p className="text-sm font-caption text-muted-foreground mb-5">Crie orçamentos para controlar seus gastos por categoria.</p>
            <button
              onClick={openCreate}
              className="btn-primary"
            >
              <Icon name="PlusIcon" size={16} variant="outline" />
              Criar Primeiro Orçamento
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {budgets.map((budget) => {
              const spent = budget.spent || 0;
              const percentage = budget.amountLimit > 0 ? Math.min((spent / budget.amountLimit) * 100, 110) : 0;
              const isOver = percentage >= 100;
              const isWarning = percentage >= 80 && percentage < 100;
              const barColor = isOver ? '#DC2626' : isWarning ? '#F59E0B' : budget.color;
              const remaining = budget.amountLimit - spent;

              return (
                <div key={budget.id} className="bg-card border border-border rounded-xl p-5 shadow-brand-sm hover:shadow-brand-md transition-all duration-[250ms]">
                  {/* Card Header */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: `${budget.color}20` }}
                      >
                        <Icon name={budget.icon as any} size={20} variant="outline" style={{ color: budget.color }} />
                      </div>
                      <div>
                        <h3 className="font-heading font-semibold text-base text-foreground leading-tight">{budget.name}</h3>
                        {budget.categoryName && (
                          <p className="text-xs font-caption text-muted-foreground">{budget.categoryName}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {isOver && (
                        <span className="text-[10px] font-caption bg-error/10 text-error px-2 py-0.5 rounded-full">Excedido</span>
                      )}
                      {isWarning && (
                        <span className="text-[10px] font-caption bg-warning/10 text-warning px-2 py-0.5 rounded-full">Atenção</span>
                      )}
                      <button
                        onClick={() => openEdit(budget)}
                        className="btn-icon"
                        aria-label="Editar orçamento"
                      >
                        <Icon name="PencilIcon" size={15} variant="outline" />
                      </button>
                      <button
                        onClick={() => setConfirmDeleteId(budget.id)}
                        className="btn-icon hover:bg-error/10 hover:text-error"
                        aria-label="Excluir orçamento"
                      >
                        <Icon name="TrashIcon" size={15} variant="outline" />
                      </button>
                    </div>
                  </div>

                  {/* Amounts */}
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-data text-foreground">{formatCurrency(spent)}</span>
                    <span className="text-xs font-caption text-muted-foreground">de {formatCurrency(budget.amountLimit)}</span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full h-2.5 bg-muted rounded-full overflow-hidden mb-1.5">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${Math.min(percentage, 100)}%`, backgroundColor: barColor }}
                    />
                  </div>

                  {/* Footer */}
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-caption text-muted-foreground">
                      {isOver
                        ? `Excedido em ${formatCurrency(Math.abs(remaining))}`
                        : `Restam ${formatCurrency(remaining)}`}
                    </span>
                    <span className="text-xs font-data font-medium" style={{ color: barColor }}>
                      {percentage.toFixed(0)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* Budget Modal (Create / Edit) */}
      {modalOpen && (
        <BudgetModal
          isOpen={modalOpen}
          onClose={() => { setModalOpen(false); setEditingBudget(null); }}
          onSubmit={editingBudget ? handleUpdate : handleCreate}
          categories={categories}
          initialData={editingBudget ? {
            name: editingBudget.name,
            categoryId: editingBudget.categoryId,
            amountLimit: editingBudget.amountLimit,
            color: editingBudget.color,
            icon: editingBudget.icon,
          } : undefined}
          mode={editingBudget ? 'edit' : 'create'}
        />
      )}

      {/* Delete Confirmation */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-foreground/40" onClick={() => setConfirmDeleteId(null)} aria-hidden="true" />
          <div className="relative bg-card rounded-xl shadow-brand-xl border border-border w-full max-w-sm p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-error/10 flex items-center justify-center flex-shrink-0">
                <Icon name="TrashIcon" size={20} variant="outline" className="text-error" />
              </div>
              <h3 className="font-heading font-semibold text-base text-foreground">Excluir Orçamento</h3>
            </div>
            <p className="text-sm font-caption text-muted-foreground mb-5">
              Tem certeza que deseja excluir este orçamento? Esta ação não pode ser desfeita.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="btn-secondary flex-1"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleDelete(confirmDeleteId)}
                disabled={deletingId === confirmDeleteId}
                className="btn-danger flex-1 disabled:opacity-60"
              >
                {deletingId === confirmDeleteId ? 'Excluindo...' : 'Excluir'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BudgetsInteractive;
