'use client';

import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import NavigationContainer from '@/components/common/NavigationContainer';
import ChatInterfaceOverlay from '@/components/common/ChatInterfaceOverlay';
import AITransactionAssistant from '@/components/common/AITransactionAssistant';
import TransactionFilters from './TransactionFilters';
import TransactionTable from './TransactionTable';
import TransactionModal from './TransactionModal';
import TransactionDetailModal from './TransactionDetailModal';
import BulkActionsBar from './BulkActionsBar';
import RecurringPanel from './RecurringPanel';
import TransactionSummaryCards from './TransactionSummaryCards';
import Icon from '@/components/ui/AppIcon';
import { Transaction } from './types';
import { useAuth } from '@/contexts/AuthContext';
import { transactionService, categoryService, accountService, creditCardService } from '@/lib/services/financeService';
import { createClient } from '@/lib/supabase/client';
import type { RecentTransactionPattern } from '@/components/common/AITransactionAssistant';
import type { LaunchMode } from '@/components/common/TransactionLaunchButton';

interface FilterState {
  search: string;
  type: 'all' | 'income' | 'expense' | 'transfer';
  category: string;
  account: string;
  dateFrom: string;
  dateTo: string;
}

const defaultFilters: FilterState = {
  search: '',
  type: 'all',
  category: 'Todas',
  account: 'Todas',
  dateFrom: '',
  dateTo: '',
};

function mapToLocalTransaction(t: any): Transaction {
  return {
    id: t.id,
    description: t.description,
    amount: t.transactionType === 'expense' ? -Math.abs(t.amount) : Math.abs(t.amount),
    type: t.transactionType,
    category: t.categoryName || 'Outros',
    account: t.accountName || t.cardName || 'Conta',
    accountId: t.accountId,
    destinationAccountId: t.destinationAccountId,
    destinationAccountName: t.destinationAccountName,
    creditCardId: t.creditCardId,
    cardName: t.cardName,
    invoiceMonth: t.invoiceMonth,
    isInstallment: t.isInstallment,
    installmentTotal: t.installmentTotal,
    installmentCurrent: t.installmentCurrent,
    installmentGroupId: t.installmentGroupId,
    date: t.transactionDate,
    notes: t.notes || '',
    recurring: t.isRecurring,
    recurringFrequency: t.recurringFrequency || 'monthly',
  };
}

export default function TransactionsInteractive() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [filters, setFilters] = useState<FilterState>(defaultFilters);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAIOpen, setIsAIOpen] = useState(false);
  const [aiDraft, setAIDraft] = useState<Partial<Omit<Transaction, 'id'>> | undefined>(undefined);
  const [detailTransaction, setDetailTransaction] = useState<Transaction | null>(null);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [categoryMap, setCategoryMap] = useState<Record<string, string>>({});
  const [accountMap, setAccountMap] = useState<Record<string, string>>({});
  const [accountList, setAccountList] = useState<Array<{ id: string; name: string }>>([]);
  const [categoryList, setCategoryList] = useState<string[]>([]);
  const [topCategories, setTopCategories] = useState<string[]>([]);
  const [frequentAccounts, setFrequentAccounts] = useState<Array<{ id: string; name: string }>>([]);
  const [recentTransactionPatterns, setRecentTransactionPatterns] = useState<RecentTransactionPattern[]>([]);
  const [isAIContextLoading, setIsAIContextLoading] = useState(false);
  const [aiContextLoaded, setAIContextLoaded] = useState(false);
  const [launchMode, setLaunchMode] = useState<LaunchMode | undefined>(undefined);
  const [creditCardList, setCreditCardList] = useState<Array<{ id: string; name: string; closingDay?: number }>>([]);

  // Realtime: ref to hold the active channel so we never open duplicates
  const realtimeChannelRef = useRef<ReturnType<ReturnType<typeof createClient>['channel']> | null>(null);
  // Debounce timer ref to avoid cascading reloads when a single action fires multiple events
  const reloadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Guard: prevent double-fetch when user reference changes but is the same user
  const loadedForUserRef = useRef<string | null>(null);

  const loadTransactions = useCallback(async () => {
    if (!user) return;
    setDataLoading(true);
    setError('');
    try {
      const [txs, cats, accs] = await Promise.all([
        transactionService.getAll(user.id),
        categoryService.getAll(user.id),
        accountService.getAll(user.id),
      ]);
      setTransactions(txs.map(mapToLocalTransaction));
      const cMap: Record<string, string> = {};
      cats.forEach((c) => { cMap[c.id] = c.name; });
      setCategoryMap(cMap);
      setCategoryList(cats.map((c) => c.name));
      const aMap: Record<string, string> = {};
      accs.forEach((a) => { aMap[a.id] = a.name; });
      setAccountMap(aMap);
      setAccountList(accs.map((a) => ({ id: a.id, name: a.name })));
      // Load credit cards for AI assistant
      try {
        const cards = await creditCardService.getAll(user.id);
        setCreditCardList(cards.map((c) => ({ id: c.id, name: c.name, closingDay: c.closingDay })));
      } catch (cardErr) {
        if (process.env.NODE_ENV === 'development') console.warn('[TransactionsInteractive] creditCardService.getAll failed:', cardErr);
      }
    } catch (err: any) {
      setError('Erro ao carregar transações.');
    } finally {
      setDataLoading(false);
    }
  }, [user]);

  // Debounced reload — collapses multiple rapid events into a single fetch
  const scheduleReload = useCallback(() => {
    if (reloadTimerRef.current) clearTimeout(reloadTimerRef.current);
    reloadTimerRef.current = setTimeout(() => {
      loadTransactions();
    }, 300);
  }, [loadTransactions]);

  useEffect(() => {
    if (!user) {
      loadedForUserRef.current = null;
      return;
    }
    // Skip if we already loaded for this exact user id
    if (loadedForUserRef.current === user.id) return;
    loadedForUserRef.current = user.id;
    loadTransactions();
  }, [user, loadTransactions]);

  // Supabase Realtime — single subscription per mount, filtered by user_id
  useEffect(() => {
    if (!user) return;

    // Guard: do not open a second channel if one is already active
    if (realtimeChannelRef.current) return;

    const supabase = createClient();
    const channel = supabase
      .channel(`transactions-realtime-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'transactions',
          filter: `user_id=eq.${user.id}`,
        },
        (_payload) => {
          // Debounce: collapse rapid multi-event bursts (e.g. installment creation)
          scheduleReload();
        }
      )
      .subscribe();

    realtimeChannelRef.current = channel;

    return () => {
      // Cleanup: unsubscribe and release the channel on unmount
      if (reloadTimerRef.current) clearTimeout(reloadTimerRef.current);
      supabase.removeChannel(channel);
      realtimeChannelRef.current = null;
    };
  }, [user, scheduleReload]);

  // Fetch AI context once after user is available (non-blocking)
  useEffect(() => {
    if (!user) return;
    Promise.allSettled([
      transactionService.getTopCategories(user.id, 3),
      transactionService.getFrequentAccounts(user.id, 3),
      transactionService.getRecentTransactionPatterns(user.id, 5),
    ]).then(([topCats, freqAccs, recentPatterns]) => {
      if (topCats.status === 'fulfilled') setTopCategories(topCats.value);
      if (freqAccs.status === 'fulfilled') setFrequentAccounts(freqAccs.value);
      if (recentPatterns.status === 'fulfilled') setRecentTransactionPatterns(recentPatterns.value);
      setAIContextLoaded(true);

      if (process.env.NODE_ENV === 'development') {
        console.group('[TransactionsInteractive] AITransactionAssistant context');
        console.log('topCategories:', topCats.status === 'fulfilled' ? topCats.value : `FAILED: ${(topCats as any).reason}`);
        console.log('frequentAccounts:', freqAccs.status === 'fulfilled' ? freqAccs.value : `FAILED: ${(freqAccs as any).reason}`);
        console.log('recentTransactionPatterns:', recentPatterns.status === 'fulfilled' ? recentPatterns.value : `FAILED: ${(recentPatterns as any).reason}`);
        console.log('chips source:', recentPatterns.status === 'fulfilled' && recentPatterns.value.length > 0 ? `real data (${recentPatterns.value.length} items)` : 'static fallback');
        console.log('defaultAccountId (most frequent):', freqAccs.status === 'fulfilled' && freqAccs.value.length > 0 ? freqAccs.value[0] : 'none — will use first account');
        console.groupEnd();
      }
    });
  }, [user]);

  const filtered = useMemo(() => {
    return transactions.filter((tx) => {
      if (filters.search && !tx.description.toLowerCase().includes(filters.search.toLowerCase()) &&
          !tx.category.toLowerCase().includes(filters.search.toLowerCase())) return false;
      if (filters.type !== 'all' && tx.type !== filters.type) return false;
      if (filters.category !== 'Todas' && tx.category !== filters.category) return false;
      if (filters.account !== 'Todas' && tx.account !== filters.account) return false;
      if (filters.dateFrom && tx.date < filters.dateFrom) return false;
      if (filters.dateTo && tx.date > filters.dateTo) return false;
      return true;
    });
  }, [transactions, filters]);

  const handleSave = async (data: Omit<Transaction, 'id'> & { id?: string }) => {
    if (!user) return;
    setSaving(true);
    setError('');
    console.log('[TransactionsInteractive] handleSave CALLED — payload recebido:', JSON.stringify(data, null, 2));
    try {
      const cats = await categoryService.getAll(user.id);
      const cat = cats.find((c) => c.name === data.category);
      console.log('[TransactionsInteractive] categoria resolvida:', cat ? `id=${cat.id} name=${cat.name}` : 'NÃO ENCONTRADA (categoryId será undefined)');

      if (data.id) {
        console.log('[TransactionsInteractive] chamando transactionService.update id=', data.id);
        await transactionService.update(data.id, user.id, {
          description: data.description,
          amount: Math.abs(data.amount),
          transactionType: data.type,
          transactionDate: data.date,
          categoryId: cat?.id,
          accountId: data.accountId || undefined,
          destinationAccountId: data.destinationAccountId || undefined,
          creditCardId: data.creditCardId || undefined,
          notes: data.notes,
          isRecurring: data.recurring,
          recurringFrequency: data.recurringFrequency || 'monthly',
        });
        console.log('[TransactionsInteractive] transactionService.update concluído com sucesso');
      } else {
        const createPayload = {
          description: data.description,
          amount: Math.abs(data.amount),
          transactionType: data.type,
          transactionDate: data.date,
          categoryId: cat?.id,
          accountId: data.accountId || undefined,
          destinationAccountId: data.destinationAccountId || undefined,
          creditCardId: data.creditCardId || undefined,
          notes: data.notes,
          isRecurring: data.recurring,
          recurringFrequency: data.recurringFrequency || 'monthly',
          invoiceMonth: data.invoiceMonth || undefined,
          isInstallment: data.isInstallment || false,
          installmentTotal: data.installmentTotal,
        };
        console.log('[TransactionsInteractive] chamando transactionService.create — payload final:', JSON.stringify(createPayload, null, 2));
        const result = await transactionService.create(user.id, createPayload);
        console.log('[TransactionsInteractive] transactionService.create RESPOSTA:', JSON.stringify(result, null, 2));
      }
      await loadTransactions();
      setIsModalOpen(false);
      setEditingTransaction(null);
      console.log('[TransactionsInteractive] handleSave SUCESSO — lista recarregada');
    } catch (err: any) {
      console.error('[TransactionsInteractive] handleSave ERRO BRUTO:', err);
      console.error('[TransactionsInteractive] err.message:', err?.message);
      console.error('[TransactionsInteractive] err.details:', err?.details);
      console.error('[TransactionsInteractive] err.hint:', err?.hint);
      console.error('[TransactionsInteractive] err.code:', err?.code);
      const msg = err?.message || 'Erro ao salvar transação.';
      setError(msg);
      // Re-throw so AITransactionAssistant.handleSave can catch it and show error without closing
      throw err;
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id: string) => setShowDeleteConfirm(id);

  const confirmDelete = async () => {
    if (!showDeleteConfirm || !user) return;
    try {
      await transactionService.delete(showDeleteConfirm, user.id);
      setSelectedIds((prev) => prev.filter((id) => id !== showDeleteConfirm));
      setShowDeleteConfirm(null);
      await loadTransactions();
    } catch (err: any) {
      setError('Erro ao excluir transação.');
      setShowDeleteConfirm(null);
    }
  };

  const handleBulkDelete = async () => {
    if (!user) return;
    try {
      await Promise.all(selectedIds.map((id) => transactionService.delete(id, user.id)));
      setSelectedIds([]);
      await loadTransactions();
    } catch (err: any) {
      setError('Erro ao excluir transações.');
    }
  };

  const handleSelectId = (id: string) => {
    setSelectedIds((prev) => prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]);
  };

  const handleSelectAll = (ids: string[]) => setSelectedIds(ids);

  const handleEdit = (tx: Transaction) => {
    setEditingTransaction(tx);
    setIsModalOpen(true);
  };

  const handleAddTransaction = () => {
    setEditingTransaction(null);
    setIsModalOpen(true);
  };

  const handleAddAITransaction = async () => {
    if (!user) return;
    if (!aiContextLoaded) {
      // Context not yet loaded — open modal immediately with loading state
      setIsAIContextLoading(true);
      setAIDraft(undefined);
      setIsAIOpen(true);
      try {
        const [topCats, freqAccs, recentPatterns] = await Promise.allSettled([
          transactionService.getTopCategories(user.id, 3),
          transactionService.getFrequentAccounts(user.id, 3),
          transactionService.getRecentTransactionPatterns(user.id, 5),
        ]);
        if (topCats.status === 'fulfilled') setTopCategories(topCats.value);
        else if (process.env.NODE_ENV === 'development') console.warn('[TransactionsInteractive] getTopCategories failed:', (topCats as PromiseRejectedResult).reason);
        if (freqAccs.status === 'fulfilled') setFrequentAccounts(freqAccs.value);
        else if (process.env.NODE_ENV === 'development') console.warn('[TransactionsInteractive] getFrequentAccounts failed:', (freqAccs as PromiseRejectedResult).reason);
        if (recentPatterns.status === 'fulfilled') setRecentTransactionPatterns(recentPatterns.value);
        else if (process.env.NODE_ENV === 'development') console.warn('[TransactionsInteractive] getRecentTransactionPatterns failed:', (recentPatterns as PromiseRejectedResult).reason);
        setAIContextLoaded(true);
        if (process.env.NODE_ENV === 'development') {
          console.group('[TransactionsInteractive] AI context loaded on-demand');
          console.log('topCategories:', topCats.status === 'fulfilled' ? topCats.value : 'FAILED');
          console.log('frequentAccounts:', freqAccs.status === 'fulfilled' ? freqAccs.value : 'FAILED');
          console.log('recentTransactionPatterns:', recentPatterns.status === 'fulfilled' ? recentPatterns.value : 'FAILED');
          console.log('chips source:', recentPatterns.status === 'fulfilled' && recentPatterns.value.length > 0 ? `real data (${recentPatterns.value.length} items)` : 'static fallback');
          console.groupEnd();
        }
      } finally {
        setIsAIContextLoading(false);
      }
    } else {
      setAIDraft(undefined);
      setIsAIOpen(true);
    }
  };

  // Called when user clicks "Manual" from inside the AI assistant (carries draft data)
  const handleSwitchToManual = (draft?: Partial<Omit<Transaction, 'id'>>) => {
    if (draft) {
      // Pre-fill the manual modal with AI draft data
      const prefilled: Transaction = {
        id: '',
        description: draft.description || '',
        amount: draft.amount || 0,
        type: draft.type || 'expense',
        category: draft.category || 'Outros',
        account: draft.account || '',
        accountId: draft.accountId,
        destinationAccountId: draft.destinationAccountId,
        creditCardId: draft.creditCardId,
        invoiceMonth: draft.invoiceMonth,
        isInstallment: draft.isInstallment,
        installmentTotal: draft.installmentTotal,
        installmentCurrent: draft.installmentCurrent,
        date: draft.date || new Date().toISOString().split('T')[0],
        notes: draft.notes || '',
        recurring: draft.recurring || false,
        recurringFrequency: draft.recurringFrequency || 'monthly',
      };
      setEditingTransaction(prefilled);
    } else {
      setEditingTransaction(null);
    }
    setIsModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-background">
      <NavigationContainer />

      <main className="max-w-[1200px] mx-auto px-4 py-6 pb-24 md:pb-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="font-heading font-semibold text-2xl text-foreground">Transações</h1>
            <p className="text-sm font-caption text-muted-foreground mt-0.5">
              Gerencie todas as suas movimentações financeiras
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleAddAITransaction}
              className="btn-ghost min-h-[44px]"
              aria-label="Abrir assistente de IA"
            >
              <Icon name="SparklesIcon" size={16} variant="outline" />
              <span className="hidden sm:inline">Assistente IA</span>
            </button>
            <button
              className="btn-ghost min-h-[44px]"
              aria-label="Exportar transações"
            >
              <Icon name="ArrowDownTrayIcon" size={16} variant="outline" />
              <span className="hidden sm:inline">Exportar</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 bg-error/10 border border-error/20 text-error rounded-lg px-4 py-3 mb-4 text-sm font-caption">
            <Icon name="ExclamationCircleIcon" size={16} variant="outline" />
            {error}
          </div>
        )}

        {dataLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="bg-card border border-border rounded-xl p-5 animate-pulse">
                <div className="h-4 bg-muted rounded w-1/4 mb-3" />
                <div className="h-3 bg-muted rounded w-full mb-2" />
                <div className="h-3 bg-muted rounded w-3/4" />
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="mb-5">
              <TransactionSummaryCards transactions={filtered} />
            </div>

            <div className="mb-4">
              <TransactionFilters
                filters={filters}
                onFiltersChange={setFilters}
                resultCount={filtered.length}
                onAddTransaction={handleAddTransaction}
                onAddAITransaction={handleAddAITransaction}
                launchMode={launchMode}
              />
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-[1fr_300px] gap-4">
              <div>
                <TransactionTable
                  transactions={filtered}
                  selectedIds={selectedIds}
                  onSelectId={handleSelectId}
                  onSelectAll={handleSelectAll}
                  onEdit={handleEdit}
                  onDelete={handleDelete}
                  onViewDetail={setDetailTransaction}
                />
              </div>

              <div className="space-y-4">
                <RecurringPanel transactions={transactions} onEdit={handleEdit} />

                <div className="bg-card border border-border rounded-xl p-4 shadow-brand-sm">
                  <h3 className="text-sm font-caption font-medium text-foreground mb-3 flex items-center gap-2">
                    <Icon name="ChartPieIcon" size={15} variant="outline" className="text-primary" />
                    Top Categorias
                  </h3>
                  <div className="space-y-2.5">
                    {(() => {
                      const catMap: Record<string, number> = {};
                      transactions.filter((t) => t.type === 'expense').forEach((t) => {
                        catMap[t.category] = (catMap[t.category] || 0) + Math.abs(t.amount);
                      });
                      const total = Object.values(catMap).reduce((s, v) => s + v, 0);
                      return Object.entries(catMap)
                        .sort((a, b) => b[1] - a[1])
                        .slice(0, 5)
                        .map(([cat, val]) => (
                          <div key={cat}>
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-caption text-muted-foreground truncate">{cat}</span>
                              <span className="text-xs font-data text-foreground ml-2 flex-shrink-0">
                                R$ {val.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                              </span>
                            </div>
                            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                              <div
                                className="h-full bg-primary rounded-full transition-all duration-[500ms]"
                                style={{ width: `${(val / total) * 100}%` }}
                              />
                            </div>
                          </div>
                        ));
                    })()}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      <TransactionModal
        isOpen={isModalOpen}
        transaction={editingTransaction}
        onClose={() => { setIsModalOpen(false); setEditingTransaction(null); }}
        onSave={handleSave}
        userId={user?.id}
      />

      <AITransactionAssistant
        isOpen={isAIOpen}
        onClose={() => setIsAIOpen(false)}
        onSave={handleSave}
        onSwitchToManual={handleSwitchToManual}
        userId={user?.id}
        accounts={accountList}
        categories={categoryList}
        topCategories={topCategories}
        frequentAccounts={frequentAccounts}
        recentTransactions={recentTransactionPatterns}
        isContextLoading={isAIContextLoading}
        creditCards={creditCardList}
      />

      <TransactionDetailModal
        transaction={detailTransaction}
        onClose={() => setDetailTransaction(null)}
        onEdit={handleEdit}
      />

      {showDeleteConfirm && (
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-foreground/40" onClick={() => setShowDeleteConfirm(null)} aria-hidden="true" />
          <div className="relative bg-card rounded-xl shadow-brand-xl border border-border p-6 w-full max-w-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-error/10 flex items-center justify-center flex-shrink-0">
                <Icon name="ExclamationTriangleIcon" size={20} variant="outline" className="text-error" />
              </div>
              <div>
                <h3 className="font-heading font-semibold text-base text-foreground">Excluir Transação</h3>
                <p className="text-sm font-caption text-muted-foreground">Esta ação não pode ser desfeita.</p>
              </div>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="btn-secondary flex-1"
              >
                Cancelar
              </button>
              <button
                onClick={confirmDelete}
                className="btn-danger flex-1"
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}

      {selectedIds.length > 0 && (
        <BulkActionsBar
          selectedCount={selectedIds.length}
          onDelete={handleBulkDelete}
          onClear={() => setSelectedIds([])}
        />
      )}

      <ChatInterfaceOverlay
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        initialMessage=""
      />
    </div>
  );
}