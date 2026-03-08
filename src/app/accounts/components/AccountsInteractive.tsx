'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import NavigationContainer from '@/components/common/NavigationContainer';
import Icon from '@/components/ui/AppIcon';
import { useAuth } from '@/contexts/AuthContext';
import { accountService } from '@/lib/services/financeService';
import type { Account } from '@/lib/supabase/types';
import AccountModal from './AccountModal';

const ACCOUNT_TYPE_LABELS: Record<string, string> = {
  checking: 'Conta Corrente',
  savings: 'Poupança',
  investment: 'Investimento',
  wallet: 'Carteira',
  other: 'Outra',
};

const ACCOUNT_TYPE_ICONS: Record<string, string> = {
  checking: 'BuildingLibraryIcon',
  savings: 'BanknotesIcon',
  investment: 'ChartBarIcon',
  wallet: 'WalletIcon',
  other: 'EllipsisHorizontalCircleIcon',
};

function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export default function AccountsInteractive() {
  const router = useRouter();
  const { user } = useAuth();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<Account | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  // Guard: prevent double-fetch when user reference changes but is the same user
  const loadedForUserRef = useRef<string | null>(null);

  const loadAccounts = useCallback(async () => {
    if (!user) return;
    setDataLoading(true);
    setError('');
    try {
      const data = await accountService.getAll(user.id);
      setAccounts(data);
    } catch (err: any) {
      setError('Erro ao carregar contas.');
    } finally {
      setDataLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      loadedForUserRef.current = null;
      return;
    }
    // Skip if we already loaded for this exact user id
    if (loadedForUserRef.current === user.id) return;
    loadedForUserRef.current = user.id;
    loadAccounts();
  }, [user, loadAccounts]);

  const handleSave = async (data: {
    name: string;
    accountType: string;
    institution: string;
    initialBalance: number;
    color: string;
    icon: string;
  }) => {
    if (!user) return;
    try {
      if (editingAccount) {
        await accountService.update(editingAccount.id, user.id, {
          name: data.name,
          accountType: data.accountType,
          institution: data.institution,
          color: data.color,
          icon: data.icon,
        });
      } else {
        await accountService.create(user.id, {
          name: data.name,
          accountType: data.accountType,
          institution: data.institution,
          initialBalance: data.initialBalance,
          color: data.color,
          icon: data.icon,
        });
      }
      setIsModalOpen(false);
      setEditingAccount(null);
      await loadAccounts();
    } catch (err: any) {
      throw err;
    }
  };

  const handleDelete = async (accountId: string) => {
    if (!user) return;
    setDeleting(true);
    try {
      await accountService.delete(accountId, user.id);
      setDeleteConfirm(null);
      await loadAccounts();
    } catch (err: any) {
      setError('Erro ao desativar conta.');
      setDeleteConfirm(null);
    } finally {
      setDeleting(false);
    }
  };

  const totalBalance = accounts.reduce((sum, a) => sum + a.balance, 0);

  return (
    <div className="min-h-screen bg-background">
      <NavigationContainer />

      <main className="max-w-[1200px] mx-auto px-4 py-6 pb-24 md:pb-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-heading font-semibold text-2xl text-foreground">Contas</h1>
            <p className="text-sm font-caption text-muted-foreground mt-0.5">
              Gerencie suas contas bancárias e carteiras
            </p>
          </div>
          <button
            onClick={() => { setEditingAccount(null); setIsModalOpen(true); }}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground rounded-lg text-sm font-caption font-medium transition-all duration-[250ms] hover:-translate-y-px active:scale-[0.97] min-h-[44px]"
          >
            <Icon name="PlusIcon" size={16} variant="outline" />
            Nova Conta
          </button>
        </div>

        {error && (
          <div className="flex items-center gap-2 bg-error/10 border border-error/20 text-error rounded-lg px-4 py-3 mb-4 text-sm font-caption">
            <Icon name="ExclamationCircleIcon" size={16} variant="outline" />
            {error}
            <button onClick={() => setError('')} className="ml-auto">
              <Icon name="XMarkIcon" size={14} variant="outline" />
            </button>
          </div>
        )}

        {/* Total Balance Card */}
        <div className="bg-card border border-border rounded-xl p-5 mb-6">
          <p className="text-sm font-caption text-muted-foreground mb-1">Saldo Total</p>
          <p className={`font-heading font-bold text-3xl ${
            totalBalance >= 0 ? 'text-success' : 'text-error'
          }`}>
            {formatCurrency(totalBalance)}
          </p>
          <p className="text-xs font-caption text-muted-foreground mt-1">
            {accounts.length} conta{accounts.length !== 1 ? 's' : ''} ativa{accounts.length !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Accounts Grid */}
        {dataLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-card border border-border rounded-xl p-5 animate-pulse">
                <div className="h-4 bg-muted rounded w-1/3 mb-4" />
                <div className="h-8 bg-muted rounded w-1/2 mb-2" />
                <div className="h-3 bg-muted rounded w-2/3" />
              </div>
            ))}
          </div>
        ) : accounts.length === 0 ? (
          <div className="bg-card border border-border rounded-xl p-10 text-center">
            <div className="w-14 h-14 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
              <Icon name="BanknotesIcon" size={28} variant="outline" className="text-muted-foreground" />
            </div>
            <h3 className="font-heading font-semibold text-foreground mb-2">Nenhuma conta cadastrada</h3>
            <p className="text-sm font-caption text-muted-foreground mb-4">
              Adicione suas contas bancárias para começar a controlar seu saldo.
            </p>
            <button
              onClick={() => { setEditingAccount(null); setIsModalOpen(true); }}
              className="px-4 py-2.5 bg-primary text-primary-foreground rounded-lg text-sm font-caption font-medium transition-all duration-[250ms] hover:-translate-y-px min-h-[44px]"
            >
              Adicionar Primeira Conta
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {accounts.map((account) => (
              <div
                key={account.id}
                className="bg-card border border-border rounded-xl p-5 hover:shadow-brand-md transition-all duration-[250ms] group"
              >
                {/* Account Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{ backgroundColor: (account.color || '#2D5A3D') + '20' }}
                    >
                      <Icon
                        name={(account.icon || ACCOUNT_TYPE_ICONS[account.accountType] || 'BanknotesIcon') as any}
                        size={20}
                        variant="outline"
                        style={{ color: account.color || '#2D5A3D' }}
                      />
                    </div>
                    <div>
                      <h3 className="font-heading font-semibold text-sm text-foreground leading-tight">{account.name}</h3>
                      <p className="text-xs font-caption text-muted-foreground">
                        {ACCOUNT_TYPE_LABELS[account.accountType] || account.accountType}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-[250ms]">
                    <button
                      onClick={() => { setEditingAccount(account); setIsModalOpen(true); }}
                      className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-all duration-[250ms]"
                      aria-label="Editar conta"
                    >
                      <Icon name="PencilIcon" size={14} variant="outline" />
                    </button>
                    <button
                      onClick={() => setDeleteConfirm(account.id)}
                      className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-error hover:bg-error/10 transition-all duration-[250ms]"
                      aria-label="Desativar conta"
                    >
                      <Icon name="TrashIcon" size={14} variant="outline" />
                    </button>
                  </div>
                </div>

                {/* Institution */}
                {account.institution && (
                  <p className="text-xs font-caption text-muted-foreground mb-3">{account.institution}</p>
                )}

                {/* Balance */}
                <div>
                  <p className="text-xs font-caption text-muted-foreground mb-0.5">Saldo atual</p>
                  <p className={`font-data font-bold text-xl ${
                    account.balance >= 0 ? 'text-foreground' : 'text-error'
                  }`}>
                    {formatCurrency(account.balance)}
                  </p>
                  {account.initialBalance !== undefined && account.initialBalance !== account.balance && (
                    <p className="text-xs font-caption text-muted-foreground mt-0.5">
                      Saldo inicial: {formatCurrency(account.initialBalance)}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Account Modal */}
      <AccountModal
        isOpen={isModalOpen}
        account={editingAccount}
        onClose={() => { setIsModalOpen(false); setEditingAccount(null); }}
        onSave={handleSave}
      />

      {/* Delete Confirmation */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-foreground/40" onClick={() => setDeleteConfirm(null)} />
          <div className="relative bg-card border border-border rounded-xl p-6 w-full max-w-sm shadow-brand-xl">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-error/10 flex items-center justify-center flex-shrink-0">
                <Icon name="ExclamationTriangleIcon" size={20} variant="outline" className="text-error" />
              </div>
              <div>
                <h3 className="font-heading font-semibold text-foreground">Desativar conta?</h3>
                <p className="text-sm font-caption text-muted-foreground">Esta ação pode ser revertida pelo suporte.</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-2.5 border border-border rounded-lg text-sm font-caption text-muted-foreground hover:bg-muted transition-all duration-[250ms] min-h-[44px]"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                disabled={deleting}
                className="flex-1 py-2.5 bg-error text-white rounded-lg text-sm font-caption font-medium transition-all duration-[250ms] hover:-translate-y-px disabled:opacity-50 min-h-[44px]"
              >
                {deleting ? 'Desativando...' : 'Desativar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
