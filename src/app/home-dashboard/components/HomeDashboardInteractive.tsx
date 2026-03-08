'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import NavigationContainer from '@/components/common/NavigationContainer';
import AITransactionAssistant from '@/components/common/AITransactionAssistant';
import BalanceWidget from './BalanceWidget';
import UpcomingInvoicesWidget from './UpcomingInvoicesWidget';
import ExpenseDistributionWidget from './ExpenseDistributionWidget';
import MonthlyEvolutionWidget from './MonthlyEvolutionWidget';
import BudgetOverviewWidget from './BudgetOverviewWidget';
import RecentTransactionsWidget from './RecentTransactionsWidget';
import QuickActionsBar from './QuickActionsBar';
import ChatInputBar from './ChatInputBar';
import TransactionModal from '@/app/transactions-management/components/TransactionModal';
import Icon from '@/components/ui/AppIcon';
import { useAuth } from '@/contexts/AuthContext';
import {
  accountService,
  transactionService,
  budgetService,
  creditCardService,
  categoryService,
  profileService,
} from '@/lib/services/financeService';
import type { Transaction } from '@/app/transactions-management/components/types';
import type { RecentTransactionPattern } from '@/components/common/AITransactionAssistant';
import type { LaunchMode } from '@/components/common/TransactionLaunchButton';

const HomeDashboardInteractive: React.FC = () => {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [isAddTransactionOpen, setIsAddTransactionOpen] = useState(false);
  const [isAIOpen, setIsAIOpen] = useState(false);
  const [aiInitialText, setAiInitialText] = useState('');
  const [savingTransaction, setSavingTransaction] = useState(false);
  const [transactionError, setTransactionError] = useState('');
  const [accountList, setAccountList] = useState<Array<{ id: string; name: string }>>([]);
  const [categoryList, setCategoryList] = useState<string[]>([]);
  const [manualDraft, setManualDraft] = useState<Transaction | null>(null);
  const [topCategories, setTopCategories] = useState<string[]>([]);
  const [frequentAccounts, setFrequentAccounts] = useState<Array<{ id: string; name: string }>>([]);
  const [recentTransactionPatterns, setRecentTransactionPatterns] = useState<RecentTransactionPattern[]>([]);
  const [isAIContextLoading, setIsAIContextLoading] = useState(false);
  const [aiContextLoaded, setAIContextLoaded] = useState(false);
  const [launchMode, setLaunchMode] = useState<LaunchMode | undefined>(undefined);
  const [creditCardList, setCreditCardList] = useState<Array<{ id: string; name: string; closingDay?: number }>>([]);

  // Data state
  const [balanceData, setBalanceData] = useState({
    availableBalance: 0,
    monthlyIncome: 0,
    monthlyExpenses: 0,
    projectedBalance: 0,
  });
  const [invoicesData, setInvoicesData] = useState<any[]>([]);
  const [expenseDistributionData, setExpenseDistributionData] = useState<any[]>([]);
  const [monthlyEvolutionData, setMonthlyEvolutionData] = useState<any[]>([]);
  const [budgetsData, setBudgetsData] = useState<any[]>([]);
  const [recentTransactionsData, setRecentTransactionsData] = useState<any[]>([]);
  const [profileName, setProfileName] = useState('Usuário');
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState('');

  // Guard: prevent double-fetch when user reference changes but is the same user
  const loadedForUserRef = useRef<string | null>(null);

  const loadDashboardData = useCallback(async () => {
    if (!user) return;
    setDataLoading(true);
    setError('');

    try {
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth() + 1;

      const [accounts, monthlyTxs, evolution, distribution, budgets, recentTxs, cards, projectedBalance, cats, profile] =
        await Promise.all([
          accountService.getAll(user.id),
          transactionService.getMonthly(user.id, year, month),
          transactionService.getMonthlyEvolution(user.id),
          transactionService.getExpenseDistribution(user.id, year, month),
          budgetService.getAllWithSpent(user.id, year, month),
          transactionService.getRecent(user.id, 5),
          creditCardService.getAll(user.id),
          transactionService.getProjectedBalance(user.id),
          categoryService.getAll(user.id),
          profileService.get(user.id),
        ]);

      // Load launch mode preference from profile
      if (profile?.transactionLaunchMode) {
        setLaunchMode(profile.transactionLaunchMode);
        // Sync to localStorage so TransactionLaunchButton also picks it up
        if (typeof window !== 'undefined') {
          localStorage.setItem('transaction_launch_mode', profile.transactionLaunchMode);
        }
      }

      // Balance
      const totalBalance = accounts.reduce((s, a) => s + a.balance, 0);
      const monthlyIncome = monthlyTxs
        .filter((t) => t.transactionType === 'income')
        .reduce((s, t) => s + t.amount, 0);
      const monthlyExpenses = monthlyTxs
        .filter((t) => t.transactionType === 'expense')
        .reduce((s, t) => s + t.amount, 0);

      setBalanceData({
        availableBalance: totalBalance,
        monthlyIncome,
        monthlyExpenses,
        projectedBalance,
      });

      // Monthly evolution
      setMonthlyEvolutionData(evolution);

      // Expense distribution
      setExpenseDistributionData(distribution);

      // Budgets
      setBudgetsData(
        budgets.slice(0, 4).map((b) => ({
          id: b.id,
          category: b.name,
          icon: b.icon,
          spent: b.spent || 0,
          limit: b.amountLimit,
          color: b.color,
        }))
      );

      // Recent transactions
      setRecentTransactionsData(
        recentTxs.map((t) => ({
          id: t.id,
          description: t.description,
          category: t.categoryName || 'Outros',
          categoryIcon: t.categoryIcon || 'TagIcon',
          amount: t.amount,
          type: t.transactionType,
          date: new Date(t.transactionDate).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
          account: t.accountName || t.cardName || 'Conta',
        }))
      );

      // Invoices from credit cards — parallel fetch (not sequential)
      const invoiceDataList = await Promise.all(
        cards.map((card) =>
          creditCardService.getInvoiceData(card.id, card.closingDay, card.dueDay)
        )
      );
      const invoices = cards.map((card, idx) => {
        const inv = invoiceDataList[idx];
        return {
          id: card.id,
          cardName: card.name,
          cardBrand: card.network,
          currentAmount: inv.currentTotal,
          nextAmount: inv.nextTotal,
          dueDate: `${card.dueDay.toString().padStart(2, '0')}/${String(month).padStart(2, '0')}`,
          closingDate: `${card.closingDay.toString().padStart(2, '0')}/${String(month + 1 > 12 ? 1 : month + 1).padStart(2, '0')}`,
          daysUntilDue: inv.daysUntilDue,
          color: '#8B5CF6',
        };
      });
      setInvoicesData(invoices);

      // Store accounts and categories for AI assistant
      setAccountList(accounts.map((a) => ({ id: a.id, name: a.name })));
      setCategoryList(cats.map((c) => c.name));
      setCreditCardList(cards.map((c) => ({ id: c.id, name: c.name, closingDay: c.closingDay })));

      // Profile name
      const name = user.user_metadata?.full_name || user.email?.split('@')[0] || 'Usuário';
      setProfileName(name.split(' ')[0]);
    } catch (err: any) {
      console.error('Dashboard load error:', err);
      setError('Erro ao carregar dados. Tente novamente.');
    } finally {
      setDataLoading(false);
    }
  }, [user]);

  // Load AI context separately — non-blocking, after main data is shown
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
    });
  }, [user]);

  useEffect(() => {
    if (!user) {
      loadedForUserRef.current = null;
      return;
    }
    // Skip if we already loaded for this exact user id
    if (loadedForUserRef.current === user.id) return;
    loadedForUserRef.current = user.id;
    loadDashboardData();
  }, [user, loadDashboardData]);

  const handleSaveTransaction = async (data: Omit<Transaction, 'id'> & { id?: string }) => {
    if (!user) return;
    setSavingTransaction(true);
    setTransactionError('');
    console.log('[HomeDashboard] handleSaveTransaction CALLED — payload recebido:', JSON.stringify(data, null, 2));
    try {
      const cats = await categoryService.getAll(user.id);
      const cat = cats.find((c) => c.name === data.category);
      console.log('[HomeDashboard] categoria resolvida:', cat ? `id=${cat.id} name=${cat.name}` : 'NÃO ENCONTRADA (categoryId será undefined)');

      if (data.id) {
        console.log('[HomeDashboard] chamando transactionService.update id=', data.id);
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
          invoiceMonth: data.invoiceMonth,
          isInstallment: data.isInstallment || false,
          installmentTotal: data.installmentTotal,
        });
        console.log('[HomeDashboard] transactionService.update concluído com sucesso');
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
          invoiceMonth: data.invoiceMonth,
          isInstallment: data.isInstallment || false,
          installmentTotal: data.installmentTotal,
        };
        console.log('[HomeDashboard] chamando transactionService.create — payload final:', JSON.stringify(createPayload, null, 2));
        const result = await transactionService.create(user.id, createPayload);
        console.log('[HomeDashboard] transactionService.create RESPOSTA:', JSON.stringify(result, null, 2));
      }
      setIsAddTransactionOpen(false);
      setManualDraft(null);
      setAiInitialText('');
      // Reload dashboard to reflect updated balances and transactions
      await loadDashboardData();
      console.log('[HomeDashboard] handleSaveTransaction SUCESSO — dashboard recarregado');
    } catch (err: any) {
      console.error('[HomeDashboard] handleSaveTransaction ERRO BRUTO:', err);
      console.error('[HomeDashboard] err.message:', err?.message);
      console.error('[HomeDashboard] err.details:', err?.details);
      console.error('[HomeDashboard] err.hint:', err?.hint);
      console.error('[HomeDashboard] err.code:', err?.code);
      setTransactionError(err?.message || 'Erro ao salvar transação.');
      // Re-throw so AITransactionAssistant.handleSave can catch it and show error without closing
      throw err;
    } finally {
      setSavingTransaction(false);
    }
  };

  const handleOpenChat = (message?: string) => {
    // Route dashboard chat input to AITransactionAssistant instead of ChatInterfaceOverlay
    setAiInitialText(message || '');
    handleAddAITransaction();
  };

  const handleSwitchToManual = (draft?: Partial<Omit<Transaction, 'id'>>) => {
    if (draft) {
      // Determine paymentMethod: if creditCardId is present on an expense, it's a credit_card payment
      const hasCreditCard = draft.type === 'expense' && !!draft.creditCardId;
      const prefilled: Transaction = {
        id: '',
        description: draft.description || '',
        amount: draft.amount || 0,
        type: draft.type || 'expense',
        category: draft.category || 'Outros',
        account: draft.account || '',
        accountId: hasCreditCard ? undefined : draft.accountId,
        destinationAccountId: draft.destinationAccountId,
        creditCardId: hasCreditCard ? draft.creditCardId : undefined,
        cardName: draft.cardName,
        invoiceMonth: draft.invoiceMonth,
        isInstallment: draft.isInstallment,
        installmentTotal: draft.installmentTotal,
        installmentCurrent: draft.installmentCurrent,
        date: draft.date || new Date().toISOString().split('T')[0],
        notes: draft.notes || '',
        recurring: draft.recurring || false,
        recurringFrequency: draft.recurringFrequency || 'monthly',
      };
      setManualDraft(prefilled);
    } else {
      setManualDraft(null);
    }
    setIsAIOpen(false);
    setAiInitialText('');
    setIsAddTransactionOpen(true);
  };

  const handleAddAITransaction = async () => {
    if (!user) return;
    if (!aiContextLoaded) {
      // Context not yet loaded — load it now, show loading state in modal immediately
      setIsAIContextLoading(true);
      setIsAIOpen(true);
      try {
        const [topCats, freqAccs, recentPatterns] = await Promise.allSettled([
          transactionService.getTopCategories(user.id, 3),
          transactionService.getFrequentAccounts(user.id, 3),
          transactionService.getRecentTransactionPatterns(user.id, 5),
        ]);
        if (topCats.status === 'fulfilled') setTopCategories(topCats.value);
        else if (process.env.NODE_ENV === 'development') console.warn('[HomeDashboard] getTopCategories failed:', (topCats as PromiseRejectedResult).reason);
        if (freqAccs.status === 'fulfilled') setFrequentAccounts(freqAccs.value);
        else if (process.env.NODE_ENV === 'development') console.warn('[HomeDashboard] getFrequentAccounts failed:', (freqAccs as PromiseRejectedResult).reason);
        if (recentPatterns.status === 'fulfilled') setRecentTransactionPatterns(recentPatterns.value);
        else if (process.env.NODE_ENV === 'development') console.warn('[HomeDashboard] getRecentTransactionPatterns failed:', (recentPatterns as PromiseRejectedResult).reason);
        setAIContextLoaded(true);
        if (process.env.NODE_ENV === 'development') {
          console.group('[HomeDashboard] AI context loaded on-demand');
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
      setIsAIOpen(true);
    }
  };

  const totalExpenses = expenseDistributionData.reduce((sum, item) => sum + item.value, 0);

  const today = new Date();
  const dateStr = today.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

  const getGreeting = () => {
    const h = today.getHours();
    if (h < 12) return 'Bom dia';
    if (h < 18) return 'Boa tarde';
    return 'Boa noite';
  };

  return (
    <div className="min-h-screen bg-background">
      <NavigationContainer />

      <main className="max-w-[1280px] mx-auto px-4 pt-6 pb-24 md:pb-10">
        {/* Page Header */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <h1 className="font-heading font-semibold text-2xl text-foreground">
              {getGreeting()}, {profileName}! 👋
            </h1>
            <p className="text-sm font-caption text-muted-foreground mt-0.5">Aqui está seu resumo financeiro de hoje</p>
          </div>
          <div className="hidden sm:flex items-center gap-2 bg-card border border-border rounded-lg px-3 py-2">
            <Icon name="CalendarIcon" size={16} variant="outline" className="text-muted-foreground" />
            <span className="text-xs font-caption text-muted-foreground">{dateStr}</span>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 bg-error/10 border border-error/20 text-error rounded-lg px-4 py-3 mb-4 text-sm font-caption">
            <Icon name="ExclamationCircleIcon" size={16} variant="outline" />
            {error}
            <button onClick={loadDashboardData} className="ml-auto text-xs underline">Tentar novamente</button>
          </div>
        )}

        {transactionError && (
          <div className="flex items-center gap-2 bg-error/10 border border-error/20 text-error rounded-lg px-4 py-3 mb-4 text-sm font-caption">
            <Icon name="ExclamationCircleIcon" size={16} variant="outline" />
            {transactionError}
            <button onClick={() => setTransactionError('')} className="ml-auto">
              <Icon name="XMarkIcon" size={14} variant="outline" />
            </button>
          </div>
        )}

        {/* Quick Actions + Chat — full width strip */}
        <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-3 mb-5 items-start">
          <ChatInputBar onOpenChat={handleOpenChat} />
          <div className="md:self-start">
            <QuickActionsBar
              onOpenChat={() => handleOpenChat()}
              onAddTransaction={() => setIsAddTransactionOpen(true)}
              onAddAITransaction={handleAddAITransaction}
              initialMode={launchMode}
            />
          </div>
        </div>

        {dataLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
            {[...Array(6)].map((_, i) => (
              <div
                key={i}
                className={`bg-card border border-border rounded-2xl p-5 animate-pulse ${
                  i === 0 ? 'lg:col-span-4' :
                  i === 1 ? 'lg:col-span-8' :
                  i === 2 ? 'lg:col-span-7' :
                  i === 3 ? 'lg:col-span-5' :
                  i === 4 ? 'lg:col-span-5': 'lg:col-span-7'
                }`}
              >
                <div className="h-4 bg-muted rounded w-1/3 mb-4" />
                <div className="h-8 bg-muted rounded w-1/2 mb-2" />
                <div className="h-3 bg-muted rounded w-2/3" />
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* ── Bento Grid ── */}
            {/* Row 1: Balance (narrow) + Invoices (wide) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 mb-4">
              <div className="sm:col-span-2 lg:col-span-4">
                <BalanceWidget
                  availableBalance={balanceData.availableBalance}
                  monthlyIncome={balanceData.monthlyIncome}
                  monthlyExpenses={balanceData.monthlyExpenses}
                  projectedBalance={balanceData.projectedBalance}
                  onAddTransaction={() => setIsAddTransactionOpen(true)}
                />
              </div>
              <div className="sm:col-span-2 lg:col-span-8">
                <UpcomingInvoicesWidget invoices={invoicesData} />
              </div>
            </div>

            {/* Row 2: Monthly Evolution (wide) + Expense Distribution (narrow) + Budget (narrow) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4 mb-4">
              <div className="sm:col-span-2 lg:col-span-7">
                <MonthlyEvolutionWidget data={monthlyEvolutionData} />
              </div>
              <div className="sm:col-span-1 lg:col-span-2">
                <ExpenseDistributionWidget
                  data={expenseDistributionData}
                  totalExpenses={totalExpenses}
                />
              </div>
              <div className="sm:col-span-1 lg:col-span-3">
                <BudgetOverviewWidget budgets={budgetsData} />
              </div>
            </div>

            {/* Row 3: Recent Transactions — full width */}
            <div className="grid grid-cols-1">
              <RecentTransactionsWidget
                transactions={recentTransactionsData}
                onAddTransaction={() => setIsAddTransactionOpen(true)}
              />
            </div>
          </>
        )}
      </main>

      {/* Manual Transaction Modal */}
      <TransactionModal
        isOpen={isAddTransactionOpen}
        transaction={manualDraft}
        onClose={() => { setIsAddTransactionOpen(false); setTransactionError(''); setManualDraft(null); }}
        onSave={handleSaveTransaction}
        userId={user?.id}
      />

      {/* AI Transaction Assistant */}
      <AITransactionAssistant
        isOpen={isAIOpen}
        onClose={() => { setIsAIOpen(false); setAiInitialText(''); }}
        onSave={handleSaveTransaction}
        onSwitchToManual={handleSwitchToManual}
        userId={user?.id}
        accounts={accountList}
        categories={categoryList}
        topCategories={topCategories}
        frequentAccounts={frequentAccounts}
        recentTransactions={recentTransactionPatterns}
        isContextLoading={isAIContextLoading}
        creditCards={creditCardList}
        initialText={aiInitialText}
      />
    </div>
  );
};

export default HomeDashboardInteractive;