'use client';

import { createClient } from '@/lib/supabase/client';
import type { Account, CreditCard, Category, Transaction, Budget, Profile, Notification } from '@/lib/supabase/types';

function isSchemaError(error: any): boolean {
  if (!error) return false;
  if (error.code && typeof error.code === 'string') {
    const errorClass = error.code.substring(0, 2);
    if (errorClass === '42' || errorClass === '08') return true;
    if (errorClass === '23') return false;
  }
  if (error.message) {
    const patterns = [
      /relation.*does not exist/i,
      /column.*does not exist/i,
      /function.*does not exist/i,
      /syntax error/i,
      /type.*does not exist/i,
    ];
    return patterns.some((p) => p.test(error.message));
  }
  return false;
}

// ─── Profile ─────────────────────────────────────────────────────────────────

// Ensures the profile row exists in public.profiles for the current auth user.
// This guards against cases where the handle_new_user trigger didn't fire.
// Session-level cache: avoids a DB round-trip on every create operation
const _profileExistsCache = new Set<string>();

async function ensureProfileExists(userId: string): Promise<void> {
  // Skip DB check if we already confirmed existence this session
  if (_profileExistsCache.has(userId)) return;
  const supabase = createClient();
  // Check if profile already exists
  const { data: existing } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', userId)
    .maybeSingle();
  if (existing) {
    _profileExistsCache.add(userId);
    return;
  }
  // Profile missing — create it from auth user data
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  await supabase
    .from('profiles')
    .upsert({
      id: userId,
      email: user.email ?? '',
      full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || '',
      avatar_url: user.user_metadata?.avatar_url || null,
    }, { onConflict: 'id', ignoreDuplicates: true });
  _profileExistsCache.add(userId);
}

export const profileService = {
  async get(userId: string): Promise<Profile | null> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();
    if (error) {
      if (isSchemaError(error)) throw error;
      return null;
    }
    if (!data) return null;
    const defaultNotifPrefs = { inApp: true, financialAlerts: true, email: false };
    return {
      id: data.id,
      email: data.email,
      fullName: data.full_name,
      avatarUrl: data.avatar_url,
      currency: data.currency,
      locale: data.locale,
      language: data.language || 'pt-BR',
      role: (data.role as 'admin' | 'user') || 'user',
      transactionLaunchMode: (data.transaction_launch_mode as 'ask' | 'manual' | 'ai') || 'ask',
      notificationPreferences: data.notification_preferences
        ? { ...defaultNotifPrefs, ...data.notification_preferences }
        : defaultNotifPrefs,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };
  },

  async update(userId: string, updates: Partial<{ fullName: string; avatarUrl: string; currency: string; language: string; transactionLaunchMode: 'ask' | 'manual' | 'ai'; notificationPreferences: { inApp: boolean; financialAlerts: boolean; email: boolean } }>) {
    const supabase = createClient();
    const payload: Record<string, any> = { updated_at: new Date().toISOString() };
    if (updates.fullName !== undefined) payload.full_name = updates.fullName;
    if (updates.avatarUrl !== undefined) payload.avatar_url = updates.avatarUrl;
    if (updates.currency !== undefined) payload.currency = updates.currency;
    if (updates.language !== undefined) payload.language = updates.language;
    if (updates.transactionLaunchMode !== undefined) payload.transaction_launch_mode = updates.transactionLaunchMode;
    if (updates.notificationPreferences !== undefined) payload.notification_preferences = updates.notificationPreferences;
    const { error } = await supabase
      .from('profiles')
      .update(payload)
      .eq('id', userId);
    if (error) {
      if (isSchemaError(error)) throw error;
      throw error;
    }
  },

  async deleteAccount(userId: string): Promise<void> {
    const supabase = createClient();
    // Delete the auth user — cascade will remove profile and all related data
    const { error } = await supabase.rpc('delete_user_account', { p_user_id: userId });
    if (error) {
      // Fallback: delete profile row (cascade handles the rest)
      const { error: profileError } = await supabase
        .from('profiles')
        .delete()
        .eq('id', userId);
      if (profileError) throw profileError;
    }
  },

  async resetUserData(userId: string): Promise<void> {
    const supabase = createClient();
    // Delete all user data in dependency order (transactions first, then cards/budgets/accounts)
    const steps: Array<{ table: string }> = [
      { table: 'transactions' },
      { table: 'credit_cards' },
      { table: 'budgets' },
      { table: 'accounts' },
    ];
    for (const step of steps) {
      const { error } = await supabase
        .from(step.table)
        .delete()
        .eq('user_id', userId);
      if (error) throw error;
    }
  },
};

// ─── Accounts ────────────────────────────────────────────────────────────────

export const accountService = {
  async getAll(userId: string, includeInactive = false): Promise<Account[]> {
    const supabase = createClient();
    let query = supabase
      .from('accounts')
      .select('*')
      .eq('user_id', userId)
      .order('name');
    if (!includeInactive) {
      query = query.eq('is_active', true);
    }
    const { data, error } = await query;
    if (error) {
      if (isSchemaError(error)) throw error;
      return [];
    }
    return (data || []).map((d) => ({
      id: d.id,
      userId: d.user_id,
      name: d.name,
      accountType: d.account_type,
      institution: d.institution || '',
      initialBalance: Number(d.initial_balance ?? 0),
      balance: Number(d.balance),
      color: d.color,
      icon: d.icon,
      isActive: d.is_active,
      createdAt: d.created_at,
      updatedAt: d.updated_at,
    }));
  },

  async create(userId: string, data: {
    name: string;
    accountType: string;
    institution?: string;
    initialBalance?: number;
    balance?: number;
    color?: string;
    icon?: string;
  }) {
    const supabase = createClient();
    await ensureProfileExists(userId);
    const initialBal = data.initialBalance ?? data.balance ?? 0;
    const { data: result, error } = await supabase
      .from('accounts')
      .insert({
        user_id: userId,
        name: data.name,
        account_type: data.accountType,
        institution: data.institution || '',
        initial_balance: initialBal,
        balance: initialBal,
        color: data.color || '#2D5A3D',
        icon: data.icon || 'BanknotesIcon',
      })
      .select()
      .single();
    if (error) {
      if (isSchemaError(error)) throw error;
      throw error;
    }
    return result;
  },

  async update(accountId: string, userId: string, updates: {
    name?: string;
    accountType?: string;
    institution?: string;
    color?: string;
    icon?: string;
  }): Promise<void> {
    const supabase = createClient();
    const payload: Record<string, any> = { updated_at: new Date().toISOString() };
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.accountType !== undefined) payload.account_type = updates.accountType;
    if (updates.institution !== undefined) payload.institution = updates.institution;
    if (updates.color !== undefined) payload.color = updates.color;
    if (updates.icon !== undefined) payload.icon = updates.icon;
    const { error } = await supabase
      .from('accounts')
      .update(payload)
      .eq('id', accountId)
      .eq('user_id', userId);
    if (error) {
      if (isSchemaError(error)) throw error;
      throw error;
    }
  },

  async delete(accountId: string, userId: string): Promise<void> {
    const supabase = createClient();
    // Hard delete: permanently remove the account
    const { error } = await supabase
      .from('accounts')
      .delete()
      .eq('id', accountId)
      .eq('user_id', userId);
    if (error) {
      if (isSchemaError(error)) throw error;
      throw error;
    }
  },

  async getTotalBalance(userId: string): Promise<number> {
    const accounts = await accountService.getAll(userId);
    return accounts.reduce((sum, a) => sum + a.balance, 0);
  },
};

// ─── Credit Cards ─────────────────────────────────────────────────────────────

export const creditCardService = {
  async getAll(userId: string): Promise<CreditCard[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('credit_cards')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('name');
    if (error) {
      if (isSchemaError(error)) throw error;
      return [];
    }
    return (data || []).map((d) => ({
      id: d.id,
      userId: d.user_id,
      name: d.name,
      bank: d.bank,
      lastFour: d.last_four,
      network: d.network,
      color: d.color,
      creditLimit: Number(d.credit_limit),
      availableLimit: Number(d.available_limit),
      closingDay: d.closing_day,
      dueDay: d.due_day,
      isActive: d.is_active,
      createdAt: d.created_at,
      updatedAt: d.updated_at,
    }));
  },

  async create(userId: string, card: {
    name: string; bank: string; lastFour: string; network: string;
    creditLimit: number; closingDay: number; dueDay: number; color?: string;
  }) {
    const supabase = createClient();
    await ensureProfileExists(userId);
    console.log('[creditCardService.create] payload:', { userId, ...card });
    const { data, error } = await supabase
      .from('credit_cards')
      .insert({
        user_id: userId,
        name: card.name,
        bank: card.bank,
        last_four: card.lastFour,
        network: card.network,
        credit_limit: card.creditLimit,
        available_limit: card.creditLimit,
        closing_day: card.closingDay,
        due_day: card.dueDay,
        color: card.color || 'bg-gradient-to-br from-teal-600 to-teal-800',
      })
      .select()
      .single();
    if (error) {
      console.error('[creditCardService.create] Supabase error:', error);
      throw error;
    }
    console.log('[creditCardService.create] success:', data);
    return data;
  },

  async delete(cardId: string) {
    const supabase = createClient();
    const { error } = await supabase
      .from('credit_cards')
      .update({ is_active: false })
      .eq('id', cardId);
    if (error && isSchemaError(error)) throw error;
  },

  async update(cardId: string, updates: {
    name?: string;
    bank?: string;
    lastFour?: string;
    network?: string;
    creditLimit?: number;
    availableLimit?: number;
    closingDay?: number;
    dueDay?: number;
    color?: string;
  }) {
    const supabase = createClient();
    const payload: Record<string, any> = { updated_at: new Date().toISOString() };
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.bank !== undefined) payload.bank = updates.bank;
    if (updates.lastFour !== undefined) payload.last_four = updates.lastFour;
    if (updates.network !== undefined) payload.network = updates.network;
    if (updates.creditLimit !== undefined) payload.credit_limit = updates.creditLimit;
    if (updates.availableLimit !== undefined) payload.available_limit = updates.availableLimit;
    if (updates.closingDay !== undefined) payload.closing_day = updates.closingDay;
    if (updates.dueDay !== undefined) payload.due_day = updates.dueDay;
    if (updates.color !== undefined) payload.color = updates.color;
    const { error } = await supabase
      .from('credit_cards')
      .update(payload)
      .eq('id', cardId);
    if (error) {
      console.error('[creditCardService.update] Supabase error:', error);
      throw error;
    }
  },

  /**
   * Unified invoice data fetcher — single source of truth for both Dashboard and Credit Cards screen.
   * Returns current invoice transactions, next invoice transactions, and totals.
   */
  async getInvoiceData(cardId: string, closingDay: number, dueDay: number): Promise<{
    currentInvoiceMonth: string;
    nextInvoiceMonth: string;
    currentTransactions: Transaction[];
    nextTransactions: Transaction[];
    currentTotal: number;
    nextTotal: number;
    daysUntilDue: number;
    currentDueDate: string;
    nextDueDate: string;
    currentClosingDate: string;
    nextClosingDate: string;
  }> {
    const now = new Date();
    const today = now.getDate();
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    // Current invoice month: if today > closingDay, current invoice is next calendar month
    let curMonth = month;
    let curYear = year;
    if (today > closingDay) {
      curMonth = month + 1;
      if (curMonth > 12) { curMonth = 1; curYear = year + 1; }
    }
    const currentInvoiceMonth = `${String(curMonth).padStart(2, '0')}/${curYear}`;

    // Next invoice month is always one month after current
    let nxtMonth = curMonth + 1;
    let nxtYear = curYear;
    if (nxtMonth > 12) { nxtMonth = 1; nxtYear = curYear + 1; }
    const nextInvoiceMonth = `${String(nxtMonth).padStart(2, '0')}/${nxtYear}`;

    // Due dates
    const currentDueDate = `${String(dueDay).padStart(2, '0')}/${String(curMonth).padStart(2, '0')}/${curYear}`;
    const nextDueDate = `${String(dueDay).padStart(2, '0')}/${String(nxtMonth).padStart(2, '0')}/${nxtYear}`;
    const currentClosingDate = `${String(closingDay).padStart(2, '0')}/${String(curMonth).padStart(2, '0')}/${curYear}`;
    const nextClosingDate = `${String(closingDay).padStart(2, '0')}/${String(nxtMonth).padStart(2, '0')}/${nxtYear}`;

    // Days until due for current invoice
    const daysUntilDue = dueDay >= today ? dueDay - today : 30 - today + dueDay;

    // Fetch both invoice months in parallel
    const [currentTransactions, nextTransactions] = await Promise.all([
      creditCardService.getInvoiceTransactions(cardId, currentInvoiceMonth),
      creditCardService.getInvoiceTransactions(cardId, nextInvoiceMonth),
    ]);

    // Only sum PENDING transactions for the invoice total.
    // Paid transactions are already settled and should not inflate the current invoice amount.
    const currentTotal = currentTransactions
      .filter((t) => !t.transactionStatus || t.transactionStatus === 'pending')
      .reduce((s, t) => s + t.amount, 0);
    const nextTotal = nextTransactions
      .filter((t) => !t.transactionStatus || t.transactionStatus === 'pending')
      .reduce((s, t) => s + t.amount, 0);

    return {
      currentInvoiceMonth,
      nextInvoiceMonth,
      currentTransactions,
      nextTransactions,
      currentTotal,
      nextTotal,
      daysUntilDue,
      currentDueDate,
      nextDueDate,
      currentClosingDate,
      nextClosingDate,
    };
  },

  async getInvoiceTransactions(cardId: string, invoiceMonth: string): Promise<Transaction[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('transactions')
      .select('*, categories(name, icon, color)')
      .eq('credit_card_id', cardId)
      .eq('invoice_month', invoiceMonth)
      .order('transaction_date', { ascending: false });
    if (error) {
      if (isSchemaError(error)) throw error;
      return [];
    }
    return (data || []).map(mapTransaction);
  },

  async payInvoice(
    userId: string,
    cardId: string,
    accountId: string,
    invoiceMonth: string,
    amount: number
  ): Promise<void> {
    const supabase = createClient();
    const { data, error } = await supabase.rpc('pay_invoice', {
      p_user_id: userId,
      p_card_id: cardId,
      p_account_id: accountId,
      p_invoice_month: invoiceMonth,
      p_amount: amount,
    });
    if (error) throw new Error(error.message);
    // The RPC returns an error string on failure, empty string on success
    if (data && data !== '') throw new Error(data as string);
  },
};

// ─── Categories ───────────────────────────────────────────────────────────────

// Session-level cache: tracks which users have already had categories seeded this session
const _categorySeedCache = new Set<string>();

export const categoryService = {
  async getAll(userId: string): Promise<Category[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .or(`user_id.eq.${userId},is_system.eq.true`)
      .order('name');
    if (error) {
      if (isSchemaError(error)) throw error;
      // Fallback: try fetching only user categories if .or() fails
      const { data: fallback } = await supabase
        .from('categories')
        .select('*')
        .eq('user_id', userId)
        .order('name');
      return (fallback || []).map((d) => ({
        id: d.id,
        userId: d.user_id,
        name: d.name,
        icon: d.icon,
        color: d.color,
        transactionType: d.transaction_type,
        isSystem: d.is_system,
        createdAt: d.created_at,
      }));
    }
    return (data || []).map((d) => ({
      id: d.id,
      userId: d.user_id,
      name: d.name,
      icon: d.icon,
      color: d.color,
      transactionType: d.transaction_type,
      isSystem: d.is_system,
      createdAt: d.created_at,
    }));
  },

  async create(userId: string, category: {
    name: string;
    icon?: string;
    color?: string;
    transactionType?: string;
  }): Promise<Category | null> {
    const supabase = createClient();
    // Ensure profile exists before inserting (guards against missing profile row)
    await ensureProfileExists(userId);
    const { data, error } = await supabase
      .from('categories')
      .insert({
        user_id: userId,
        name: category.name,
        icon: category.icon || 'TagIcon',
        color: category.color || '#6B7280',
        transaction_type: category.transactionType || null,
        is_system: false,
      })
      .select()
      .single();
    if (error) {
      console.error('[categoryService.create] Supabase error:', error);
      throw error;
    }
    return {
      id: data.id,
      userId: data.user_id,
      name: data.name,
      icon: data.icon,
      color: data.color,
      transactionType: data.transaction_type,
      isSystem: data.is_system,
      createdAt: data.created_at,
    };
  },

  async update(categoryId: string, userId: string, updates: {
    name?: string;
    icon?: string;
    color?: string;
    transactionType?: string;
  }): Promise<void> {
    const supabase = createClient();
    const payload: Record<string, any> = {};
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.icon !== undefined) payload.icon = updates.icon;
    if (updates.color !== undefined) payload.color = updates.color;
    if (updates.transactionType !== undefined) payload.transaction_type = updates.transactionType || null;
    const { error } = await supabase
      .from('categories')
      .update(payload)
      .eq('id', categoryId)
      .eq('user_id', userId)
      .eq('is_system', false);
    if (error) {
      console.error('[categoryService.update] Supabase error:', error);
      throw error;
    }
  },

  async deactivate(categoryId: string, userId: string): Promise<void> {
    const supabase = createClient();
    // Soft-delete: set is_active = false if column exists, otherwise hard delete
    // Since categories table has no is_active, we delete the row (only user-owned)
    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('id', categoryId)
      .eq('user_id', userId)
      .eq('is_system', false);
    if (error) {
      console.error('[categoryService.deactivate] Supabase error:', error);
      throw error;
    }
  },

  async ensureUserHasCategories(userId: string): Promise<void> {
    // Skip if already seeded this session
    if (_categorySeedCache.has(userId)) return;
    // Ensure profile exists before any category operation
    await ensureProfileExists(userId);
    const supabase = createClient();
    // Always call the RPC — it now uses ON CONFLICT (user_id, name) DO NOTHING
    // so re-runs are safe and will never create duplicates
    await supabase.rpc('seed_user_categories', { p_user_id: userId });
    // Mark as seeded for this session
    _categorySeedCache.add(userId);
  },
};

// ─── Transactions ─────────────────────────────────────────────────────────────

function mapTransaction(d: any): Transaction {
  return {
    id: d.id,
    userId: d.user_id,
    accountId: d.account_id,
    destinationAccountId: d.destination_account_id,
    creditCardId: d.credit_card_id,
    categoryId: d.category_id,
    description: d.description,
    amount: Number(d.amount),
    transactionType: d.transaction_type,
    transactionDate: d.transaction_date,
    invoiceMonth: d.invoice_month,
    notes: d.notes,
    isRecurring: d.is_recurring,
    recurringFrequency: d.recurring_frequency || 'monthly',
    installmentTotal: d.installment_total,
    installmentCurrent: d.installment_current,
    installmentGroupId: d.installment_group_id,
    transactionStatus: d.transaction_status || 'pending',
    createdAt: d.created_at,
    updatedAt: d.updated_at,
    categoryName: d.categories?.name,
    categoryIcon: d.categories?.icon,
    categoryColor: d.categories?.color,
    accountName: d.origin_account?.name ?? d.accounts?.name,
    destinationAccountName: d.destination_account?.name ?? d.destination_accounts?.name,
    cardName: d.credit_cards?.name,
  };
}

export const transactionService = {
  async getAll(userId: string, filters?: {
    type?: string;
    categoryId?: string;
    accountId?: string;
    dateFrom?: string;
    dateTo?: string;
    search?: string;
    limit?: number;
  }): Promise<Transaction[]> {
    const supabase = createClient();
    let query = supabase
      .from('transactions')
      .select('*, categories(name, icon, color), origin_account:accounts!account_id(name), destination_account:accounts!destination_account_id(name), credit_cards(name)')
      .eq('user_id', userId)
      .order('transaction_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (filters?.type && filters.type !== 'all') {
      query = query.eq('transaction_type', filters.type);
    }
    if (filters?.categoryId) {
      query = query.eq('category_id', filters.categoryId);
    }
    if (filters?.accountId) {
      query = query.eq('account_id', filters.accountId);
    }
    if (filters?.dateFrom) {
      query = query.gte('transaction_date', filters.dateFrom);
    }
    if (filters?.dateTo) {
      query = query.lte('transaction_date', filters.dateTo);
    }
    if (filters?.limit) {
      query = query.limit(filters.limit);
    }

    const { data, error } = await query;
    if (error) {
      if (isSchemaError(error)) throw error;
      return [];
    }
    return (data || []).map(mapTransaction);
  },

  /**
   * Returns the top N categories most used by the user in the last 90 days.
   * Used by AITransactionAssistant to personalise category suggestions.
   */
  async getTopCategories(userId: string, limit = 3): Promise<string[]> {
    const supabase = createClient();
    const since = new Date();
    since.setDate(since.getDate() - 90);
    const sinceStr = since.toISOString().split('T')[0];

    const { data, error } = await supabase
      .from('transactions')
      .select('categories(name)')
      .eq('user_id', userId)
      .eq('transaction_type', 'expense')
      .gte('transaction_date', sinceStr)
      .not('category_id', 'is', null);

    if (error || !data) {
      if (process.env.NODE_ENV === 'development') {
        console.warn('[AIAssistant] getTopCategories error:', error);
      }
      return [];
    }

    const freq: Record<string, number> = {};
    (data as any[]).forEach((row) => {
      const name = row.categories?.name;
      if (name) freq[name] = (freq[name] || 0) + 1;
    });

    const result = Object.entries(freq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([name]) => name);

    if (process.env.NODE_ENV === 'development') {
      console.log('[AIAssistant] topCategories loaded:', result);
    }

    return result;
  },

  /**
   * Returns the N accounts most frequently used in transactions.
   * Used by AITransactionAssistant to pre-select the default account.
   */
  async getFrequentAccounts(userId: string, limit = 3): Promise<Array<{ id: string; name: string }>> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('transactions')
      .select('account_id, accounts(id, name)')
      .eq('user_id', userId)
      .not('account_id', 'is', null)
      .order('created_at', { ascending: false })
      .limit(200);

    if (error || !data) {
      if (process.env.NODE_ENV === 'development') {
        console.warn('[AIAssistant] getFrequentAccounts error:', error);
      }
      return [];
    }

    const freq: Record<string, { id: string; name: string; count: number }> = {};
    (data as any[]).forEach((row) => {
      const acc = row.accounts;
      if (acc?.id && acc?.name) {
        if (!freq[acc.id]) freq[acc.id] = { id: acc.id, name: acc.name, count: 0 };
        freq[acc.id].count += 1;
      }
    });

    const result = Object.values(freq)
      .sort((a, b) => b.count - a.count)
      .slice(0, limit)
      .map(({ id, name }) => ({ id, name }));

    if (process.env.NODE_ENV === 'development') {
      console.log('[AIAssistant] frequentAccounts loaded:', result);
    }

    return result;
  },

  /**
   * Returns the last N distinct transaction patterns for the user.
   * Chips in AITransactionAssistant are built from this data.
   * Falls back to [] if no transactions exist — caller shows static fallback.
   */
  async getRecentTransactionPatterns(
    userId: string,
    limit = 5
  ): Promise<Array<{ description: string; category: string; type: string; accountId?: string; accountName?: string; amount: number }>> {
    const supabase = createClient();
    // Fetch recent transactions for ALL types (account + credit card)
    // No credit_card_id filter — we want the full picture of recent activity
    const { data, error } = await supabase
      .from('transactions')
      .select('description, transaction_type, amount, account_id, categories(name), accounts(id, name)')
      .eq('user_id', userId)
      .order('transaction_date', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(50);

    if (error || !data) {
      if (process.env.NODE_ENV === 'development') {
        console.warn('[AIAssistant] getRecentTransactionPatterns error:', error);
      }
      return [];
    }

    // Deduplicate by description (keep most recent occurrence)
    const seen = new Set<string>();
    const results: Array<{ description: string; category: string; type: string; accountId?: string; accountName?: string; amount: number }> = [];

    for (const row of data as any[]) {
      const key = row.description?.toLowerCase().trim();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      results.push({
        description: row.description,
        category: row.categories?.name || 'Outros',
        type: row.transaction_type,
        accountId: row.accounts?.id,
        accountName: row.accounts?.name,
        amount: Number(row.amount),
      });
      if (results.length >= limit) break;
    }

    if (process.env.NODE_ENV === 'development') {
      console.log('[AIAssistant] recentTransactionPatterns loaded:', results);
    }

    return results;
  },

  async getMonthly(userId: string, year: number, month: number): Promise<Transaction[]> {
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDate = new Date(year, month, 0).toISOString().split('T')[0];
    return transactionService.getAll(userId, { dateFrom: startDate, dateTo: endDate });
  },

  async getRecent(userId: string, limit = 5): Promise<Transaction[]> {
    return transactionService.getAll(userId, { limit });
  },

  async create(userId: string, tx: {
    description: string;
    amount: number;
    transactionType: string;
    transactionDate: string;
    categoryId?: string;
    accountId?: string;
    destinationAccountId?: string;
    creditCardId?: string;
    notes?: string;
    isRecurring?: boolean;
    recurringFrequency?: string;
    invoiceMonth?: string;
    // Installment fields
    isInstallment?: boolean;
    installmentTotal?: number;
  }): Promise<Transaction | null> {
    const supabase = createClient();

    // If installment purchase: generate all parcels
    if (tx.isInstallment && tx.installmentTotal && tx.installmentTotal > 1 && tx.creditCardId) {
      return transactionService.createInstallments(userId, tx);
    }

    const insertPayload = {
      user_id: userId,
      description: tx.description,
      amount: tx.amount,
      transaction_type: tx.transactionType,
      transaction_date: tx.transactionDate,
      category_id: tx.categoryId || null,
      account_id: tx.accountId || null,
      destination_account_id: tx.destinationAccountId || null,
      credit_card_id: tx.creditCardId || null,
      notes: tx.notes || '',
      is_recurring: tx.isRecurring || false,
      recurring_frequency: tx.isRecurring ? (tx.recurringFrequency || 'monthly') : null,
      invoice_month: tx.invoiceMonth || null,
    };
    console.log('[transactionService.create] payload:', insertPayload);
    const { data, error } = await supabase
      .from('transactions')
      .insert(insertPayload)
      .select('*, categories(name, icon, color), origin_account:accounts!account_id(name), destination_account:accounts!destination_account_id(name), credit_cards(name)')
      .single();
    if (error) {
      console.error('[transactionService.create] Supabase error:', error);
      if (isSchemaError(error)) throw error;
      throw error;
    }
    // Update credit card available_limit when a card purchase is made
    if (tx.creditCardId && tx.transactionType === 'expense') {
      const { data: card } = await supabase
        .from('credit_cards')
        .select('available_limit')
        .eq('id', tx.creditCardId)
        .single();
      if (card) {
        await supabase
          .from('credit_cards')
          .update({ available_limit: Math.max(0, Number(card.available_limit) - tx.amount) })
          .eq('id', tx.creditCardId);
      }
    }
    // If recurring, generate next occurrences automatically (up to 12 months ahead)
    if (tx.isRecurring && data) {
      await transactionService.generateRecurringOccurrences(userId, mapTransaction(data));
    }
    return mapTransaction(data);
  },

  /**
   * Creates all installment parcels for a credit card purchase.
   * Each parcel goes to the correct invoice_month based on the card's closing day.
   * All parcels share the same installment_group_id for traceability.
   */
  async createInstallments(userId: string, tx: {
    description: string;
    amount: number;
    transactionType: string;
    transactionDate: string;
    categoryId?: string;
    creditCardId?: string;
    notes?: string;
    invoiceMonth?: string;
    installmentTotal?: number;
  }): Promise<Transaction | null> {
    const supabase = createClient();
    const totalParcels = tx.installmentTotal || 1;
    const parcelAmount = Math.round((tx.amount / totalParcels) * 100) / 100;
    const groupId = crypto.randomUUID();

    // Determine the starting invoice month from the first parcel
    // invoiceMonth is already calculated by the caller
    const firstInvoiceMonth = tx.invoiceMonth;
    if (!firstInvoiceMonth) throw new Error('invoiceMonth is required for installment purchases');

    // Parse starting month/year from invoiceMonth string (MM/YYYY)
    const [mmStr, yyyyStr] = firstInvoiceMonth.split('/');
    let startMonth = parseInt(mmStr, 10);
    let startYear = parseInt(yyyyStr, 10);

    // Build all parcel inserts
    const inserts: any[] = [];
    for (let i = 1; i <= totalParcels; i++) {
      let parcelMonth = startMonth + (i - 1);
      let parcelYear = startYear;
      while (parcelMonth > 12) { parcelMonth -= 12; parcelYear += 1; }
      const parcelInvoiceMonth = `${String(parcelMonth).padStart(2, '0')}/${parcelYear}`;

      // Parcel date: use original transaction_date for parcel 1, advance month for subsequent
      const baseDate = new Date(tx.transactionDate + 'T12:00:00');
      baseDate.setMonth(baseDate.getMonth() + (i - 1));
      const parcelDate = baseDate.toISOString().split('T')[0];

      inserts.push({
        user_id: userId,
        description: `${tx.description} (${i}/${totalParcels})`,
        amount: parcelAmount,
        transaction_type: tx.transactionType,
        transaction_date: parcelDate,
        category_id: tx.categoryId || null,
        account_id: null,
        destination_account_id: null,
        credit_card_id: tx.creditCardId || null,
        notes: tx.notes || '',
        is_recurring: false,
        recurring_frequency: null,
        invoice_month: parcelInvoiceMonth,
        installment_total: totalParcels,
        installment_current: i,
        installment_group_id: groupId,
      });
    }

    const { data, error } = await supabase
      .from('transactions')
      .insert(inserts)
      .select('*, categories(name, icon, color), credit_cards(name)')
      .order('installment_current', { ascending: true });

    if (error) {
      console.error('[createInstallments] Supabase error:', error);
      throw error;
    }

    // Reduce card available_limit by the FULL purchase amount (not per parcel)
    if (tx.creditCardId) {
      const { data: card } = await supabase
        .from('credit_cards')
        .select('available_limit')
        .eq('id', tx.creditCardId)
        .single();
      if (card) {
        await supabase
          .from('credit_cards')
          .update({ available_limit: Math.max(0, Number(card.available_limit) - tx.amount) })
          .eq('id', tx.creditCardId);
      }
    }

    // Return the first parcel as the primary transaction
    return data && data.length > 0 ? mapTransaction(data[0]) : null;
  },

  async update(txId: string, userId: string, updates: Partial<{
    description: string;
    amount: number;
    transactionType: string;
    transactionDate: string;
    categoryId: string;
    accountId: string;
    destinationAccountId: string;
    creditCardId: string;
    notes: string;
    isRecurring: boolean;
    recurringFrequency: string;
  }>): Promise<Transaction | null> {
    const supabase = createClient();
    // Fetch old transaction to handle credit card limit reversal
    const { data: oldTx } = await supabase
      .from('transactions')
      .select('credit_card_id, amount, transaction_type')
      .eq('id', txId)
      .eq('user_id', userId)
      .single();

    const dbUpdates: any = { updated_at: new Date().toISOString() };
    if (updates.description !== undefined) dbUpdates.description = updates.description;
    if (updates.amount !== undefined) dbUpdates.amount = updates.amount;
    if (updates.transactionType !== undefined) dbUpdates.transaction_type = updates.transactionType;
    if (updates.transactionDate !== undefined) dbUpdates.transaction_date = updates.transactionDate;
    if (updates.categoryId !== undefined) dbUpdates.category_id = updates.categoryId || null;
    if (updates.accountId !== undefined) dbUpdates.account_id = updates.accountId || null;
    if (updates.destinationAccountId !== undefined) dbUpdates.destination_account_id = updates.destinationAccountId || null;
    if (updates.creditCardId !== undefined) dbUpdates.credit_card_id = updates.creditCardId || null;
    if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
    if (updates.isRecurring !== undefined) dbUpdates.is_recurring = updates.isRecurring;
    if (updates.recurringFrequency !== undefined) dbUpdates.recurring_frequency = updates.isRecurring ? (updates.recurringFrequency || 'monthly') : null;

    const { data, error } = await supabase
      .from('transactions')
      .update(dbUpdates)
      .eq('id', txId)
      .eq('user_id', userId)
      .select('*, categories(name, icon, color), origin_account:accounts!account_id(name), destination_account:accounts!destination_account_id(name), credit_cards(name)')
      .single();
    if (error) {
      if (isSchemaError(error)) throw error;
      return null;
    }

    // Adjust credit card available_limit: reverse old, apply new
    const oldCardId = oldTx?.credit_card_id;
    const oldAmount = oldTx ? Number(oldTx.amount) : 0;
    const oldType = oldTx?.transaction_type;
    const newCardId = updates.creditCardId !== undefined ? (updates.creditCardId || null) : oldCardId;
    const newAmount = updates.amount !== undefined ? updates.amount : oldAmount;
    const newType = updates.transactionType !== undefined ? updates.transactionType : oldType;

    // Restore old card limit if old tx was a card expense
    if (oldCardId && oldType === 'expense') {
      const { data: oldCard } = await supabase.from('credit_cards').select('available_limit').eq('id', oldCardId).single();
      if (oldCard) {
        await supabase.from('credit_cards').update({ available_limit: Number(oldCard.available_limit) + oldAmount }).eq('id', oldCardId);
      }
    }
    // Apply new card limit if new tx is a card expense
    if (newCardId && newType === 'expense') {
      const { data: newCard } = await supabase.from('credit_cards').select('available_limit').eq('id', newCardId).single();
      if (newCard) {
        await supabase.from('credit_cards').update({ available_limit: Math.max(0, Number(newCard.available_limit) - newAmount) }).eq('id', newCardId);
      }
    }

    return mapTransaction(data);
  },

  async delete(txId: string, userId: string) {
    const supabase = createClient();
    // Fetch transaction before deleting to restore credit card limit
    const { data: tx } = await supabase
      .from('transactions')
      .select('credit_card_id, amount, transaction_type')
      .eq('id', txId)
      .eq('user_id', userId)
      .single();

    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', txId)
      .eq('user_id', userId);
    if (error && isSchemaError(error)) throw error;

    // Restore credit card available_limit if it was a card expense
    if (tx?.credit_card_id && tx.transaction_type === 'expense') {
      const { data: card } = await supabase.from('credit_cards').select('available_limit').eq('id', tx.credit_card_id).single();
      if (card) {
        await supabase.from('credit_cards').update({ available_limit: Number(card.available_limit) + Number(tx.amount) }).eq('id', tx.credit_card_id);
      }
    }
  },

  async getMonthlyEvolution(userId: string): Promise<Array<{ month: string; receitas: number; despesas: number }>> {
    const supabase = createClient();
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
    const startDate = sixMonthsAgo.toISOString().split('T')[0];

    const { data, error } = await supabase
      .from('transactions')
      .select('amount, transaction_type, transaction_date')
      .eq('user_id', userId)
      .gte('transaction_date', startDate)
      .in('transaction_type', ['income', 'expense']);

    if (error || !data) return [];

    const monthMap: Record<string, { receitas: number; despesas: number }> = {};
    const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

    data.forEach((tx) => {
      const d = new Date(tx.transaction_date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = monthNames[d.getMonth()];
      if (!monthMap[key]) monthMap[key] = { receitas: 0, despesas: 0 };
      if (tx.transaction_type === 'income') monthMap[key].receitas += Number(tx.amount);
      else monthMap[key].despesas += Number(tx.amount);
      (monthMap[key] as any).label = label;
    });

    return Object.entries(monthMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => ({ month: (v as any).label, receitas: v.receitas, despesas: v.despesas }));
  },

  async getExpenseDistribution(userId: string, year: number, month: number): Promise<Array<{ name: string; value: number; color: string }>> {
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDate = new Date(year, month, 0).toISOString().split('T')[0];

    const supabase = createClient();
    const { data, error } = await supabase
      .from('transactions')
      .select('amount, categories(name, color)')
      .eq('user_id', userId)
      .eq('transaction_type', 'expense')
      .gte('transaction_date', startDate)
      .lte('transaction_date', endDate);

    if (error || !data) return [];

    const catMap: Record<string, { value: number; color: string }> = {};
    data.forEach((tx: any) => {
      const name = tx.categories?.name || 'Outros';
      const color = tx.categories?.color || '#6B7280';
      if (!catMap[name]) catMap[name] = { value: 0, color };
      catMap[name].value += Number(tx.amount);
    });

    return Object.entries(catMap)
      .sort(([, a], [, b]) => b.value - a.value)
      .map(([name, v]) => ({ name, value: v.value, color: v.color }));
  },

  /**
   * Generates future occurrences for a recurring transaction.
   * Called automatically after creating a recurring transaction.
   * Creates entries for the next 12 periods (months/weeks/years) that don't already exist.
   */
  async generateRecurringOccurrences(userId: string, template: Transaction): Promise<void> {
    if (!template.isRecurring) return;
    const supabase = createClient();
    const frequency = template.recurringFrequency || 'monthly';
    const baseDate = new Date(template.transactionDate + 'T12:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Determine how many periods ahead to generate (up to 12)
    const periodsAhead = 12;
    const occurrenceDates: string[] = [];

    for (let i = 1; i <= periodsAhead; i++) {
      const nextDate = new Date(baseDate);
      if (frequency === 'monthly') {
        nextDate.setMonth(nextDate.getMonth() + i);
      } else if (frequency === 'weekly') {
        nextDate.setDate(nextDate.getDate() + i * 7);
      } else if (frequency === 'yearly') {
        nextDate.setFullYear(nextDate.getFullYear() + i);
      }
      // Only generate future dates (from today onwards)
      if (nextDate >= today) {
        occurrenceDates.push(nextDate.toISOString().split('T')[0]);
      }
    }

    if (occurrenceDates.length === 0) return;

    // Check which dates already have an occurrence with the same description+type
    const { data: existing } = await supabase
      .from('transactions')
      .select('transaction_date')
      .eq('user_id', userId)
      .eq('description', template.description)
      .eq('transaction_type', template.transactionType)
      .eq('is_recurring', true)
      .in('transaction_date', occurrenceDates);

    const existingDates = new Set((existing || []).map((r: any) => r.transaction_date));
    const datesToCreate = occurrenceDates.filter(d => !existingDates.has(d));

    if (datesToCreate.length === 0) return;

    // Batch insert all missing occurrences
    const inserts = datesToCreate.map(date => ({
      user_id: userId,
      description: template.description,
      amount: template.amount,
      transaction_type: template.transactionType,
      transaction_date: date,
      category_id: template.categoryId || null,
      account_id: template.accountId || null,
      destination_account_id: template.destinationAccountId || null,
      credit_card_id: template.creditCardId || null,
      notes: template.notes || '',
      is_recurring: true,
      recurring_frequency: frequency,
      invoice_month: null, // will be recalculated per date if needed
    }));

    const { error } = await supabase.from('transactions').insert(inserts);
    if (error) {
      console.error('[generateRecurringOccurrences] error:', error);
    }
  },

  /**
   * Returns projected balance for the current month including:
   * - Current real account balances
   * - Future recurring transactions not yet posted this month
   */
  async getProjectedBalance(userId: string): Promise<number> {
    const supabase = createClient();
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const todayStr = now.toISOString().split('T')[0];
    const endOfMonth = new Date(year, month, 0).toISOString().split('T')[0];

    // Get current total account balance
    const accounts = await accountService.getAll(userId);
    const currentBalance = accounts.reduce((sum, a) => sum + a.balance, 0);

    // Get all remaining transactions this month (from today+1 to end of month)
    // These are already-scheduled future entries (recurring occurrences already created)
    const { data: futureTxs } = await supabase
      .from('transactions')
      .select('amount, transaction_type, account_id')
      .eq('user_id', userId)
      .gt('transaction_date', todayStr)
      .lte('transaction_date', endOfMonth)
      .in('transaction_type', ['income', 'expense'])
      .is('credit_card_id', null); // only account-based transactions affect balance

    let projectionDelta = 0;
    (futureTxs || []).forEach((tx: any) => {
      if (tx.transaction_type === 'income') projectionDelta += Number(tx.amount);
      else if (tx.transaction_type === 'expense') projectionDelta -= Number(tx.amount);
    });

    return currentBalance + projectionDelta;
  },
};
// ─── Budgets ──────────────────────────────────────────────────────────────────

export const budgetService = {
  async getAll(userId: string): Promise<Budget[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('budgets')
      .select('*, categories(name, icon, color)')
      .eq('user_id', userId)
      .eq('is_active', true)
      .order('name');
    if (error) {
      if (isSchemaError(error)) throw error;
      return [];
    }
    return (data || []).map((d) => ({
      id: d.id,
      userId: d.user_id,
      categoryId: d.category_id,
      name: d.name,
      amountLimit: Number(d.amount_limit),
      period: d.period,
      startDate: d.start_date,
      endDate: d.end_date,
      color: d.color,
      icon: d.icon,
      isActive: d.is_active,
      createdAt: d.created_at,
      updatedAt: d.updated_at,
      categoryName: d.categories?.name,
    }));
  },

  async getAllWithSpent(userId: string, year: number, month: number): Promise<Budget[]> {
    const budgets = await budgetService.getAll(userId);
    const startDate = `${year}-${String(month).padStart(2, '0')}-01`;
    const endDate = new Date(year, month, 0).toISOString().split('T')[0];

    const supabase = createClient();
    const { data: txData } = await supabase
      .from('transactions')
      .select('amount, category_id')
      .eq('user_id', userId)
      .eq('transaction_type', 'expense')
      .gte('transaction_date', startDate)
      .lte('transaction_date', endDate);

    const spentByCategory: Record<string, number> = {};
    (txData || []).forEach((tx: any) => {
      if (tx.category_id) {
        spentByCategory[tx.category_id] = (spentByCategory[tx.category_id] || 0) + Number(tx.amount);
      }
    });

    return budgets.map((b) => ({
      ...b,
      spent: b.categoryId ? (spentByCategory[b.categoryId] || 0) : 0,
    }));
  },

  async create(userId: string, budget: {
    name: string; categoryId?: string; amountLimit: number;
    period?: string; color?: string; icon?: string;
  }) {
    const supabase = createClient();
    await ensureProfileExists(userId);
    const { data, error } = await supabase
      .from('budgets')
      .insert({
        user_id: userId,
        name: budget.name,
        category_id: budget.categoryId || null,
        amount_limit: budget.amountLimit,
        period: budget.period || 'monthly',
        start_date: new Date().toISOString().split('T')[0],
        color: budget.color || '#2D5A3D',
        icon: budget.icon || 'ChartPieIcon',
      })
      .select()
      .single();
    if (error) {
      if (isSchemaError(error)) throw error;
      throw error;
    }
    return data;
  },

  async delete(budgetId: string) {
    const supabase = createClient();
    const { error } = await supabase
      .from('budgets')
      .update({ is_active: false })
      .eq('id', budgetId);
    if (error && isSchemaError(error)) throw error;
  },

  async update(budgetId: string, updates: { name?: string; amountLimit?: number; color?: string; icon?: string; categoryId?: string }) {
    const supabase = createClient();
    const payload: Record<string, any> = { updated_at: new Date().toISOString() };
    if (updates.name !== undefined) payload.name = updates.name;
    if (updates.amountLimit !== undefined) payload.amount_limit = updates.amountLimit;
    if (updates.color !== undefined) payload.color = updates.color;
    if (updates.icon !== undefined) payload.icon = updates.icon;
    if (updates.categoryId !== undefined) payload.category_id = updates.categoryId || null;
    const { error } = await supabase.from('budgets').update(payload).eq('id', budgetId);
    if (error && isSchemaError(error)) throw error;
  },
};

// ─── Notifications ────────────────────────────────────────────────────────────

export const notificationService = {
  async getAll(userId: string): Promise<Notification[]> {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);
    if (error) {
      if (isSchemaError(error)) throw error;
      return [];
    }
    return (data || []).map((d) => ({
      id: d.id,
      userId: d.user_id,
      notificationType: d.notification_type,
      title: d.title,
      message: d.message,
      isRead: d.is_read,
      metadata: d.metadata,
      createdAt: d.created_at,
    }));
  },

  async markRead(notificationId: string) {
    const supabase = createClient();
    await supabase.from('notifications').update({ is_read: true }).eq('id', notificationId);
  },

  async markAllRead(userId: string) {
    const supabase = createClient();
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', userId);
  },

  async getUnreadCount(userId: string): Promise<number> {
    const supabase = createClient();
    const { count } = await supabase
      .from('notifications')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('is_read', false);
    return count || 0;
  },
};
