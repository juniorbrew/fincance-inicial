'use client';

import { useState, useEffect } from 'react';
import Icon from '@/components/ui/AppIcon';
import type { Account, AccountType } from '@/lib/supabase/types';

interface AccountModalProps {
  isOpen: boolean;
  account: Account | null;
  onClose: () => void;
  onSave: (data: {
    name: string;
    accountType: string;
    institution: string;
    initialBalance: number;
    color: string;
    icon: string;
  }) => Promise<void>;
}

const ACCOUNT_TYPES: Array<{ value: AccountType; label: string }> = [
  { value: 'checking', label: 'Conta Corrente' },
  { value: 'savings', label: 'Poupança' },
  { value: 'investment', label: 'Investimento' },
  { value: 'wallet', label: 'Carteira' },
  { value: 'other', label: 'Outra' },
];

const COLORS = [
  '#2D5A3D', '#8B5CF6', '#F59E0B', '#EF4444', '#3B82F6',
  '#10B981', '#EC4899', '#14B8A6', '#F97316', '#6366F1',
];

const ICONS = [
  'BanknotesIcon', 'BuildingLibraryIcon', 'CreditCardIcon',
  'WalletIcon', 'ChartBarIcon', 'HomeIcon',
];

const emptyForm = {
  name: '',
  accountType: 'checking' as AccountType,
  institution: '',
  initialBalance: '',
  color: '#2D5A3D',
  icon: 'BanknotesIcon',
};

export default function AccountModal({ isOpen, account, onClose, onSave }: AccountModalProps) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    if (account) {
      setForm({
        name: account.name,
        accountType: account.accountType,
        institution: account.institution || '',
        initialBalance: String(account.initialBalance ?? account.balance ?? 0),
        color: account.color || '#2D5A3D',
        icon: account.icon || 'BanknotesIcon',
      });
    } else {
      setForm(emptyForm);
    }
    setErrors({});
    setSaveError('');
  }, [account, isOpen]);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = 'Nome é obrigatório';
    if (form.initialBalance !== '' && isNaN(Number(form.initialBalance))) {
      e.initialBalance = 'Saldo inválido';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSaving(true);
    setSaveError('');
    try {
      await onSave({
        name: form.name.trim(),
        accountType: form.accountType,
        institution: form.institution.trim(),
        initialBalance: Number(form.initialBalance) || 0,
        color: form.color,
        icon: form.icon,
      });
    } catch (err: any) {
      setSaveError(err?.message || 'Erro ao salvar conta. Tente novamente.');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-foreground/40" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-md bg-card rounded-xl shadow-brand-xl border border-border overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="font-heading font-semibold text-lg text-foreground">
            {account ? 'Editar Conta' : 'Nova Conta'}
          </h2>
          <button
            onClick={onClose}
            className="btn-icon"
          >
            <Icon name="XMarkIcon" size={20} variant="outline" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4 max-h-[70vh] overflow-y-auto">
          {saveError && (
            <div className="flex items-center gap-2 bg-error/10 border border-error/20 text-error rounded-lg px-3 py-2.5 text-sm font-caption">
              <Icon name="ExclamationCircleIcon" size={14} variant="outline" />
              {saveError}
            </div>
          )}

          {/* Name */}
          <div>
            <label className="block text-xs font-caption text-muted-foreground mb-1.5">Nome da conta *</label>
            <input
              type="text"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Ex: Nubank, Itaú, Carteira"
              className={errors.name ? 'input-field-error' : 'input-field'}
            />
            {errors.name && <p className="text-xs text-error mt-1">{errors.name}</p>}
          </div>

          {/* Type */}
          <div>
            <label className="block text-xs font-caption text-muted-foreground mb-1.5">Tipo de conta</label>
            <select
              value={form.accountType}
              onChange={e => setForm(f => ({ ...f, accountType: e.target.value as AccountType }))}
              className="input-field"
            >
              {ACCOUNT_TYPES.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>

          {/* Institution */}
          <div>
            <label className="block text-xs font-caption text-muted-foreground mb-1.5">Instituição</label>
            <input
              type="text"
              value={form.institution}
              onChange={e => setForm(f => ({ ...f, institution: e.target.value }))}
              placeholder="Ex: Nubank, Itaú, Bradesco"
              className="input-field"
            />
          </div>

          {/* Initial Balance (only on create) */}
          {!account && (
            <div>
              <label className="block text-xs font-caption text-muted-foreground mb-1.5">Saldo inicial (R$)</label>
              <input
                type="number"
                value={form.initialBalance}
                onChange={e => setForm(f => ({ ...f, initialBalance: e.target.value }))}
                placeholder="0,00"
                step="0.01"
                className={errors.initialBalance ? 'input-field-error' : 'input-field'}
              />
              {errors.initialBalance && <p className="text-xs text-error mt-1">{errors.initialBalance}</p>}
              <p className="text-xs font-caption text-muted-foreground mt-1">
                O saldo será atualizado automaticamente conforme as transações.
              </p>
            </div>
          )}

          {/* Color */}
          <div>
            <label className="block text-xs font-caption text-muted-foreground mb-2">Cor</label>
            <div className="flex flex-wrap gap-2">
              {COLORS.map(color => (
                <button
                  key={color}
                  onClick={() => setForm(f => ({ ...f, color }))}
                  className={`w-8 h-8 rounded-full transition-all duration-[250ms] ${
                    form.color === color ? 'ring-2 ring-offset-2 ring-ring scale-110' : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: color }}
                  aria-label={`Cor ${color}`}
                />
              ))}
            </div>
          </div>

          {/* Icon */}
          <div>
            <label className="block text-xs font-caption text-muted-foreground mb-2">Ícone</label>
            <div className="flex flex-wrap gap-2">
              {ICONS.map(iconName => (
                <button
                  key={iconName}
                  onClick={() => setForm(f => ({ ...f, icon: iconName }))}
                  className={`w-10 h-10 rounded-lg flex items-center justify-center transition-all duration-[250ms] border ${
                    form.icon === iconName
                      ? 'border-primary bg-primary/10 text-primary' :'border-border bg-muted text-muted-foreground hover:bg-muted/80'
                  }`}
                  aria-label={iconName}
                >
                  <Icon name={iconName as any} size={18} variant="outline" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 px-6 py-4 border-t border-border">
          <button
            onClick={onClose}
            className="btn-secondary flex-1"
          >
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            disabled={saving}
            className="btn-primary flex-1 disabled:opacity-50"
          >
            {saving ? 'Salvando...' : account ? 'Salvar Alterações' : 'Criar Conta'}
          </button>
        </div>
      </div>
    </div>
  );
}
