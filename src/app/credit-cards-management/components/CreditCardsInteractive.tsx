'use client';

import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Icon from '@/components/ui/AppIcon';
import NavigationContainer from '@/components/common/NavigationContainer';
import AITransactionAssistant from '@/components/common/AITransactionAssistant';
import CreditCardPanel, { CreditCard } from './CreditCardPanel';
import CardSummaryPanel from './CardSummaryPanel';
import CardFilterBar from './CardFilterBar';
import AddCardModal from './AddCardModal';
import PayInvoiceModal from './PayInvoiceModal';
import TransactionModal from '@/app/transactions-management/components/TransactionModal';
import { useAuth } from '@/contexts/AuthContext';
import { creditCardService, transactionService, accountService, categoryService } from '@/lib/services/financeService';
import { createClient } from '@/lib/supabase/client';
import type { CreditCard as DBCard } from '@/lib/supabase/types';
import type { Account } from '@/lib/supabase/types';
import type { RecentTransactionPattern } from '@/components/common/AITransactionAssistant';

function mapDBCardToUI(card: DBCard, invoiceData: {
  currentTransactions: any[];
  nextTransactions: any[];
  currentTotal: number;
  nextTotal: number;
  currentDueDate: string;
  nextDueDate: string;
  currentClosingDate: string;
  nextClosingDate: string;
  currentInvoiceMonth?: string;
}): CreditCard {
  return {
    id: card.id,
    name: card.name,
    bank: card.bank,
    lastFour: card.lastFour,
    network: card.network as any,
    color: card.color,
    limit: card.creditLimit,
    availableLimit: card.availableLimit,
    closingDay: card.closingDay,
    dueDay: card.dueDay,
    currentInvoiceMonth: invoiceData.currentInvoiceMonth,
    currentInvoice: {
      total: invoiceData.currentTotal,
      dueDate: invoiceData.currentDueDate,
      closingDate: invoiceData.currentClosingDate,
      transactions: invoiceData.currentTransactions.map((t) => ({
        id: t.id,
        description: t.description,
        category: t.categoryName || 'Outros',
        date: new Date(t.transactionDate + 'T12:00:00').toLocaleDateString('pt-BR'),
        amount: t.amount,
        installmentCurrent: t.installmentCurrent,
        installmentTotal: t.installmentTotal,
      })),
    },
    nextInvoice: {
      total: invoiceData.nextTotal,
      dueDate: invoiceData.nextDueDate,
      closingDate: invoiceData.nextClosingDate,
      transactions: invoiceData.nextTransactions.map((t) => ({
        id: t.id,
        description: t.description,
        category: t.categoryName || 'Outros',
        date: new Date(t.transactionDate + 'T12:00:00').toLocaleDateString('pt-BR'),
        amount: t.amount,
        installmentCurrent: t.installmentCurrent,
        installmentTotal: t.installmentTotal,
      })),
    },
  };
}

export default function CreditCardsInteractive() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [cards, setCards] = useState<CreditCard[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [sortBy, setSortBy] = useState('dueDate');
  const [filterType, setFilterType] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [payingCard, setPayingCard] = useState<CreditCard | null>(null);
  const [editingCard, setEditingCard] = useState<CreditCard | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [isAIOpen, setIsAIOpen] = useState(false);
  const [accountList, setAccountList] = useState<Array<{ id: string; name: string }>>([]);
  const [categoryList, setCategoryList] = useState<string[]>([]);
  const [creditCardList, setCreditCardList] = useState<Array<{ id: string; name: string; closingDay?: number }>>([]);
  const [topCategories, setTopCategories] = useState<string[]>([]);
  const [frequentAccounts, setFrequentAccounts] = useState<Array<{ id: string; name: string }>>([]);
  const [recentTransactionPatterns, setRecentTransactionPatterns] = useState<RecentTransactionPattern[]>([]);
  const [isAIContextLoading, setIsAIContextLoading] = useState(false);
  const [aiContextLoaded, setAIContextLoaded] = useState(false);
  const [addTxCardId, setAddTxCardId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'info' } | null>(null);
  const [dataLoading, setDataLoading] = useState(true);
  const [error, setError] = useState('');
  // Mobile card selector state
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  // Realtime: refs to hold active channels so we never open duplicates
  const txChannelRef = useRef<ReturnType<ReturnType<typeof createClient>['channel']> | null>(null);
  const cardChannelRef = useRef<ReturnType<ReturnType<typeof createClient>['channel']> | null>(null);
  // Debounce timer ref to avoid cascading reloads
  const reloadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Guard: prevent double-fetch when user reference changes but is the same user
  const loadedForUserRef = useRef<string | null>(null);

  const showToast = (message: string, type: 'success' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const loadCards = useCallback(async () => {
    if (!user) return;
    setDataLoading(true);
    setError('');
    try {
      const [dbCards, dbAccounts] = await Promise.all([
        creditCardService.getAll(user.id),
        accountService.getAll(user.id),
      ]);
      setAccounts(dbAccounts);
      setAccountList(dbAccounts.map((a) => ({ id: a.id, name: a.name })));
      setCreditCardList(dbCards.map((c) => ({ id: c.id, name: c.name, closingDay: c.closingDay })));

      // Use unified getInvoiceData() — same source of truth as Dashboard
      const cardsWithTxs = await Promise.all(
        dbCards.map(async (card) => {
          const invoiceData = await creditCardService.getInvoiceData(
            card.id,
            card.closingDay,
            card.dueDay
          );
          return mapDBCardToUI(card, invoiceData);
        })
      );
      setCards(cardsWithTxs);
    } catch (err: any) {
      setError('Erro ao carregar cartões.');
    } finally {
      setDataLoading(false);
    }
  }, [user]);

  // Debounced reload — collapses multiple rapid events into a single fetch
  const scheduleReload = useCallback(() => {
    if (reloadTimerRef.current) clearTimeout(reloadTimerRef.current);
    reloadTimerRef.current = setTimeout(() => {
      loadCards();
    }, 300);
  }, [loadCards]);

  useEffect(() => {
    if (!user) {
      loadedForUserRef.current = null;
      return;
    }
    // Skip if we already loaded for this exact user id
    if (loadedForUserRef.current === user.id) return;
    loadedForUserRef.current = user.id;
    loadCards();
  }, [user, loadCards]);

  // Supabase Realtime — two channels, both filtered by user_id, opened once per mount
  useEffect(() => {
    if (!user) return;

    // Guard: do not open channels if already active
    if (txChannelRef.current || cardChannelRef.current) return;

    const supabase = createClient();

    // Channel 1: card transactions (purchases, installments, invoice payments)
    // Filtered by user_id to avoid receiving other users' events
    const txChannel = supabase
      .channel(`cards-transactions-realtime-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'transactions',
          filter: `user_id=eq.${user.id}`,
        },
        (_payload) => {
          scheduleReload();
        }
      )
      .subscribe();

    // Channel 2: credit_cards table (limit changes, card edits, new cards)
    const cardChannel = supabase
      .channel(`credit-cards-realtime-${user.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'credit_cards',
          filter: `user_id=eq.${user.id}`,
        },
        (_payload) => {
          scheduleReload();
        }
      )
      .subscribe();

    txChannelRef.current = txChannel;
    cardChannelRef.current = cardChannel;

    return () => {
      // Cleanup: unsubscribe both channels and clear debounce timer on unmount
      if (reloadTimerRef.current) clearTimeout(reloadTimerRef.current);
      supabase.removeChannel(txChannel);
      supabase.removeChannel(cardChannel);
      txChannelRef.current = null;
      cardChannelRef.current = null;
    };
  }, [user, scheduleReload]);

  const filteredAndSorted = useMemo(() => {
    let result = [...cards];
    if (filterType !== 'all') result = result.filter((c) => c.network === filterType);
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter((c) => c.name.toLowerCase().includes(q) || c.bank.toLowerCase().includes(q));
    }
    result.sort((a, b) => {
      if (sortBy === 'dueDate') return a.dueDay - b.dueDay;
      if (sortBy === 'balance') return b.currentInvoice.total - a.currentInvoice.total;
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'limit') return b.limit - a.limit;
      return 0;
    });
    return result;
  }, [cards, sortBy, filterType, searchQuery]);

  const summary = useMemo(() => ({
    totalCurrentInvoices: cards.reduce((s, c) => s + c.currentInvoice.total, 0),
    totalNextInvoices: cards.reduce((s, c) => s + c.nextInvoice.total, 0),
    totalLimit: cards.reduce((s, c) => s + c.limit, 0),
    totalUsed: cards.reduce((s, c) => s + (c.limit - c.availableLimit), 0),
    upcomingDueDates: cards
      .sort((a, b) => a.dueDay - b.dueDay)
      .map((c) => ({ cardName: c.name, dueDate: c.currentInvoice.dueDate, amount: c.currentInvoice.total })),
  }), [cards]);

  const handleAddCard = async (newCard: {
    name: string; bank: string; lastFour: string; network: string;
    limit: number; closingDay: number; dueDay: number;
  }) => {
    if (!user) return;
    setError('');
    try {
      const colors = [
        'bg-gradient-to-br from-teal-600 to-teal-800',
        'bg-gradient-to-br from-indigo-600 to-indigo-800',
        'bg-gradient-to-br from-emerald-600 to-emerald-800',
      ];
      await creditCardService.create(user.id, {
        name: newCard.name,
        bank: newCard.bank,
        lastFour: newCard.lastFour,
        network: newCard.network,
        creditLimit: newCard.limit,
        closingDay: newCard.closingDay,
        dueDay: newCard.dueDay,
        color: colors[cards.length % colors.length],
      });
      await loadCards();
      showToast(`Cartão ${newCard.name} adicionado com sucesso!`);
    } catch (err: any) {
      console.error('[handleAddCard] error:', err);
      const msg = err?.message || err?.details || 'Erro desconhecido';
      setError(`Erro ao adicionar cartão: ${msg}`);
    }
  };

  const handleEditCard = (cardId: string) => {
    const card = cards.find((c) => c.id === cardId);
    if (card) setEditingCard(card);
  };

  const handleSaveEdit = async (id: string, data: {
    name: string;
    bank: string;
    lastFour: string;
    network: string;
    creditLimit: number;
    availableLimit: number;
    closingDay: number;
    dueDay: number;
  }) => {
    try {
      await creditCardService.update(id, data);
      await loadCards();
      showToast('Cartão atualizado com sucesso!');
    } catch (err: any) {
      setError('Erro ao atualizar cartão.');
    } finally {
      setEditingCard(null);
    }
  };

  const handlePayInvoice = (cardId: string) => {
    const card = cards.find((c) => c.id === cardId);
    if (card) setPayingCard(card);
  };

  const handleConfirmPayment = async (cardId: string, amount: number, accountId: string) => {
    if (!user) return;
    setError('');
    try {
      // Find the card to get its closingDay and dueDay for invoice month calculation
      const card = cards.find((c) => c.id === cardId);
      if (!card) throw new Error('Cartão não encontrado.');

      // Use the same invoice month calculation as getInvoiceData — single source of truth
      const now = new Date();
      const today = now.getDate();
      let month = now.getMonth() + 1;
      let year = now.getFullYear();

      // Current invoice: if today <= closingDay → current calendar month; else → next month
      let curMonth = month;
      let curYear = year;
      if (today > card.closingDay) {
        curMonth = month + 1;
        if (curMonth > 12) { curMonth = 1; curYear = year + 1; }
      }
      let invoiceMonth = `${String(curMonth).padStart(2, '0')}/${curYear}`;

      await creditCardService.payInvoice(user.id, cardId, accountId, invoiceMonth, amount);
      await loadCards();
      showToast(
        `Pagamento de R$ ${amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} registrado!`
      );
    } catch (err: any) {
      const msg = err?.message || 'Erro ao registrar pagamento.';
      setError(msg);
      throw err; // Re-throw so PayInvoiceModal can catch and display the error
    }
  };

  const handleAddTransaction = (cardId: string) => {
    setAddTxCardId(cardId);
  };

  const handleOpenAI = async () => {
    if (!user) return;
    if (!aiContextLoaded) {
      setIsAIContextLoading(true);
      setIsAIOpen(true);
      try {
        const [topCats, freqAccs, recentPatterns] = await Promise.allSettled([
          transactionService.getTopCategories(user.id, 3),
          transactionService.getFrequentAccounts(user.id, 3),
          transactionService.getRecentTransactionPatterns(user.id, 5),
        ]);
        if (topCats.status === 'fulfilled') setTopCategories(topCats.value);
        if (freqAccs.status === 'fulfilled') setFrequentAccounts(freqAccs.value);
        if (recentPatterns.status === 'fulfilled') setRecentTransactionPatterns(recentPatterns.value);
        setAIContextLoaded(true);
      } finally {
        setIsAIContextLoading(false);
      }
    } else {
      setIsAIOpen(true);
    }
  };

  const handleSaveAITransaction = async (tx: any) => {
    if (!user) return;
    try {
      let invoiceMonth: string | undefined;
      if (tx.creditCardId) {
        const card = cards.find((c) => c.id === tx.creditCardId);
        if (card) {
          const txDate = tx.date ? new Date(tx.date + 'T12:00:00') : new Date();
          const day = txDate.getDate();
          let month = txDate.getMonth() + 1;
          let year = txDate.getFullYear();
          if (day > card.closingDay) {
            month += 1;
            if (month > 12) { month = 1; year += 1; }
          }
          invoiceMonth = `${String(month).padStart(2, '0')}/${year}`;
        }
      }
      const cats = await categoryService.getAll(user.id);
      const cat = cats.find((c) => c.name === tx.category);
      await transactionService.create(user.id, {
        description: tx.description,
        amount: Math.abs(tx.amount),
        transactionType: tx.type,
        transactionDate: tx.date,
        categoryId: cat?.id,
        accountId: tx.accountId || undefined,
        destinationAccountId: tx.destinationAccountId || undefined,
        creditCardId: tx.creditCardId || undefined,
        notes: tx.notes,
        isRecurring: tx.recurring || false,
        recurringFrequency: tx.recurringFrequency || 'monthly',
        invoiceMonth: tx.invoiceMonth || invoiceMonth,
        isInstallment: tx.isInstallment || false,
        installmentTotal: tx.installmentTotal,
      });
      setIsAIOpen(false);
      await loadCards();
      showToast('Lançamento adicionado com sucesso!');
    } catch (err: any) {
      console.error('[handleSaveAITransaction] error:', err);
      setError('Erro ao salvar lançamento.');
      throw err;
    }
  };

  const handleSwitchToManual = () => {
    setIsAIOpen(false);
  };

  const handleSaveTransaction = async (tx: any) => {
    if (!user) return;
    try {
      const card = cards.find((c) => c.id === (tx.creditCardId || addTxCardId));
      let invoiceMonth: string | undefined;
      if (card && tx.creditCardId) {
        const txDate = tx.date ? new Date(tx.date + 'T12:00:00') : new Date();
        const day = txDate.getDate();
        let month = txDate.getMonth() + 1;
        let year = txDate.getFullYear();
        if (day > card.closingDay) {
          month += 1;
          if (month > 12) { month = 1; year += 1; }
        }
        invoiceMonth = `${String(month).padStart(2, '0')}/${year}`;
      }
      await transactionService.create(user.id, {
        description: tx.description,
        amount: Math.abs(tx.amount),
        transactionType: tx.type,
        transactionDate: tx.date,
        categoryId: tx.categoryId || tx.category_id,
        accountId: tx.accountId || undefined,
        destinationAccountId: tx.destinationAccountId || undefined,
        creditCardId: tx.creditCardId || undefined,
        notes: tx.notes,
        isRecurring: tx.recurring || false,
        invoiceMonth,
        // Installment fields
        isInstallment: tx.isInstallment || false,
        installmentTotal: tx.installmentTotal,
      });
      setAddTxCardId(null);
      await loadCards();
      showToast('Lançamento adicionado com sucesso!');
    } catch (err: any) {
      console.error('[handleSaveTransaction] error:', err);
      setError('Erro ao salvar lançamento.');
    }
  };

  // Scroll to card when activeCardId changes (mobile selector)
  const handleSelectCard = (cardId: string) => {
    setActiveCardId(cardId);
    const el = cardRefs.current[cardId];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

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

      <main className="max-w-[1200px] mx-auto px-4 py-6 pb-24 md:pb-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Link href="/home-dashboard" className="text-muted-foreground hover:text-foreground transition-colors">
                <Icon name="HomeIcon" size={16} variant="outline" />
              </Link>
              <Icon name="ChevronRightIcon" size={14} variant="outline" className="text-muted-foreground" />
              <span className="text-sm font-caption text-foreground">Cartões de Crédito</span>
            </div>
            <h1 className="font-heading font-bold text-2xl text-foreground">Cartões de Crédito</h1>
            <p className="text-sm font-caption text-muted-foreground mt-0.5">
              Gerencie suas faturas e acompanhe os ciclos de cobrança
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleOpenAI}
              className="btn-ghost min-h-[44px]"
            >
              <Icon name="SparklesIcon" size={16} variant="outline" className="text-primary" />
              Assistente IA
            </button>
            <button
              onClick={() => setShowAddModal(true)}
              className="btn-primary min-h-[44px]"
            >
              <Icon name="PlusIcon" size={16} variant="outline" />
              Novo Cartão
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 bg-error/10 border border-error/20 text-error rounded-lg px-4 py-3 mb-4 text-sm font-caption">
            <Icon name="ExclamationCircleIcon" size={16} variant="outline" />
            {error}
          </div>
        )}

        <div className="mb-6">
          <CardFilterBar
            sortBy={sortBy}
            onSortChange={setSortBy}
            filterType={filterType}
            onFilterChange={setFilterType}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />
        </div>

        {/* ── Mobile sticky card selector (below lg) ── */}
        {!dataLoading && filteredAndSorted.length > 1 && (
          <div className="lg:hidden sticky top-0 z-30 bg-background/95 backdrop-blur-sm border-b border-border -mx-4 px-4 py-2 mb-4">
            <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-0.5">
              {filteredAndSorted.map((card) => (
                <button
                  key={card.id}
                  onClick={() => handleSelectCard(card.id)}
                  className={`flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-caption font-medium transition-all whitespace-nowrap border ${
                    activeCardId === card.id
                      ? 'bg-primary/15 text-primary border-primary/30' :'btn-ghost'
                  }`}
                >
                  <span className="max-w-[100px] truncate block">{card.name}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {dataLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
            <div className="space-y-4">
              {[...Array(2)].map((_, i) => (
                <div key={i} className="bg-card border border-border rounded-xl p-5 animate-pulse">
                  <div className="h-32 bg-muted rounded-lg mb-4" />
                  <div className="h-4 bg-muted rounded w-1/2 mb-2" />
                  <div className="h-3 bg-muted rounded w-3/4" />
                </div>
              ))}
            </div>
            <div className="bg-card border border-border rounded-xl p-5 animate-pulse h-48" />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-6">
            <div className="space-y-4">
              {filteredAndSorted.length === 0 ? (
                <div className="bg-card border border-border rounded-xl p-10 text-center">
                  <Icon name="CreditCardIcon" size={40} variant="outline" className="text-muted-foreground mx-auto mb-3" />
                  <p className="font-heading font-semibold text-foreground mb-1">Nenhum cartão encontrado</p>
                  <p className="text-sm font-caption text-muted-foreground">Adicione seu primeiro cartão de crédito.</p>
                </div>
              ) : (
                filteredAndSorted.map((card) => (
                  <div
                    key={card.id}
                    ref={(el) => { cardRefs.current[card.id] = el; }}
                  >
                    <CreditCardPanel
                      card={card}
                      onPayInvoice={handlePayInvoice}
                      onAddTransaction={handleAddTransaction}
                      onEdit={handleEditCard}
                    />
                  </div>
                ))
              )}
            </div>
            <div className="space-y-4">
              <CardSummaryPanel summary={summary} onAddCard={() => setShowAddModal(true)} onOpenAI={handleOpenAI} />
            </div>
          </div>
        )}
      </main>

      {toast && (
        <div className={`fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-[400] px-4 py-3 rounded-xl shadow-brand-xl text-sm font-caption font-medium flex items-center gap-2 transition-all ${
          toast.type === 'success' ? 'bg-success text-white' : 'bg-primary text-primary-foreground'
        }`}>
          <Icon name={toast.type === 'success' ? 'CheckCircleIcon' : 'InformationCircleIcon'} size={16} variant="outline" />
          {toast.message}
        </div>
      )}

      <AddCardModal
        isOpen={showAddModal || !!editingCard}
        onClose={() => { setShowAddModal(false); setEditingCard(null); }}
        onAdd={handleAddCard}
        onEdit={handleSaveEdit}
        editCard={editingCard ? {
          id: editingCard.id,
          name: editingCard.name,
          bank: editingCard.bank,
          lastFour: editingCard.lastFour,
          network: editingCard.network,
          limit: editingCard.limit,
          availableLimit: editingCard.availableLimit,
          closingDay: editingCard.closingDay,
          dueDay: editingCard.dueDay,
        } : null}
      />

      {payingCard && (
        <PayInvoiceModal
          isOpen={!!payingCard}
          card={payingCard}
          accounts={accounts}
          invoiceMonth={payingCard.currentInvoiceMonth}
          onClose={() => setPayingCard(null)}
          onConfirm={handleConfirmPayment}
        />
      )}

      {addTxCardId && (
        <TransactionModal
          isOpen={true}
          transaction={{
            id: '',
            description: '',
            amount: 0,
            type: 'expense',
            category: '',
            account: '',
            date: new Date().toISOString().split('T')[0],
            creditCardId: addTxCardId,
            cardName: cards.find(c => c.id === addTxCardId)?.name || '',
            notes: '',
            recurring: false,
          }}
          onClose={() => setAddTxCardId(null)}
          onSave={handleSaveTransaction}
          userId={user?.id}
        />
      )}

      <AITransactionAssistant
        isOpen={isAIOpen}
        onClose={() => setIsAIOpen(false)}
        onSave={handleSaveAITransaction}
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
    </div>
  );
}