'use client';

import React, { useState, useEffect } from 'react';
import Icon from '@/components/ui/AppIcon';
import { useAuth } from '@/contexts/AuthContext';
import { transactionService, categoryService, accountService } from '@/lib/services/financeService';
import type { Category, Account } from '@/lib/supabase/types';

interface AddTransactionModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type TransactionType = 'expense' | 'income' | 'transfer';

const AddTransactionModal: React.FC<AddTransactionModalProps> = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const [type, setType] = useState<TransactionType>('expense');
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [accountId, setAccountId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [categories, setCategories] = useState<Category[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);

  useEffect(() => {
    if (isOpen && user) {
      categoryService.getAll(user.id).then((cats) => {
        setCategories(cats);
        const defaultCat = cats.find((c) => c.transactionType === type || !c.transactionType);
        if (defaultCat) setCategoryId(defaultCat.id);
      });
      accountService.getAll(user.id).then((accs) => {
        setAccounts(accs);
        if (accs.length > 0) setAccountId(accs[0].id);
      });
    }
  }, [isOpen, user]);

  useEffect(() => {
    const filtered = categories.filter((c) => !c.transactionType || c.transactionType === type);
    if (filtered.length > 0) setCategoryId(filtered[0].id);
  }, [type, categories]);

  if (!isOpen) return null;

  const filteredCategories = categories.filter(
    (c) => !c.transactionType || c.transactionType === type
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError('');
    setLoading(true);
    try {
      await transactionService.create(user.id, {
        description,
        amount: parseFloat(amount),
        transactionType: type,
        transactionDate: date,
        categoryId: categoryId || undefined,
        accountId: accountId || undefined,
        notes: '',
        isRecurring: false,
      });
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        setDescription('');
        setAmount('');
        setDate(new Date().toISOString().split('T')[0]);
        onClose();
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Erro ao salvar transação.');
    } finally {
      setLoading(false);
    }
  };

  const typeConfig: Record<TransactionType, { label: string; color: string; bg: string }> = {
    expense: { label: 'Despesa', color: 'text-error', bg: 'bg-error' },
    income: { label: 'Receita', color: 'text-success', bg: 'bg-success' },
    transfer: { label: 'Transferência', color: 'text-primary', bg: 'bg-primary' },
  };

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Adicionar transação">
      <div className="absolute inset-0 bg-foreground/40" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-md bg-card rounded-xl shadow-brand-xl border border-border overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h2 className="font-heading font-semibold text-lg text-foreground">Nova Transação</h2>
          <button onClick={onClose} className="btn-icon" aria-label="Fechar">
            <Icon name="XMarkIcon" size={20} variant="outline" />
          </button>
        </div>

        {success ? (
          <div className="flex flex-col items-center justify-center py-12 px-5">
            <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mb-4">
              <Icon name="CheckCircleIcon" size={32} variant="outline" className="text-success" />
            </div>
            <p className="font-heading font-semibold text-lg text-foreground">Transação registrada!</p>
            <p className="text-sm font-caption text-muted-foreground mt-1">Sua transação foi salva com sucesso.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {error && (
              <div className="flex items-center gap-2 bg-error/10 border border-error/20 text-error rounded-lg px-3 py-2 text-xs font-caption">
                <Icon name="ExclamationCircleIcon" size={14} variant="outline" />
                {error}
              </div>
            )}

            <div className="flex gap-2">
              {(Object.keys(typeConfig) as TransactionType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`flex-1 py-2 rounded-lg text-sm font-caption font-medium transition-all duration-[250ms] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring ${type === t ? `${typeConfig[t].bg} text-white` : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}
                >
                  {typeConfig[t].label}
                </button>
              ))}
            </div>

            <div>
              <label className="block text-xs font-caption text-muted-foreground mb-1.5">Descrição</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ex: Almoço no restaurante"
                required
                className="w-full bg-muted text-foreground placeholder:text-muted-foreground text-sm font-body rounded-lg px-4 py-3 border border-border focus:outline-none focus:ring-2 focus:ring-ring transition-all duration-[250ms]"
              />
            </div>

            <div>
              <label className="block text-xs font-caption text-muted-foreground mb-1.5">Valor (R$)</label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0,00"
                required
                min="0.01"
                step="0.01"
                className="w-full bg-muted text-foreground placeholder:text-muted-foreground text-sm font-data rounded-lg px-4 py-3 border border-border focus:outline-none focus:ring-2 focus:ring-ring transition-all duration-[250ms]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-caption text-muted-foreground mb-1.5">Categoria</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full bg-muted text-foreground text-sm font-body rounded-lg px-3 py-3 border border-border focus:outline-none focus:ring-2 focus:ring-ring transition-all duration-[250ms]"
                >
                  {filteredCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-caption text-muted-foreground mb-1.5">Conta</label>
                <select
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  className="w-full bg-muted text-foreground text-sm font-body rounded-lg px-3 py-3 border border-border focus:outline-none focus:ring-2 focus:ring-ring transition-all duration-[250ms]"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>{acc.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-caption text-muted-foreground mb-1.5">Data</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full bg-muted text-foreground text-sm font-body rounded-lg px-4 py-3 border border-border focus:outline-none focus:ring-2 focus:ring-ring transition-all duration-[250ms]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3"
            >
              {loading ? (
                <>
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Salvando...
                </>
              ) : 'Registrar Transação'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default AddTransactionModal;