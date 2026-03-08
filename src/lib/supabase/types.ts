export type TransactionType = 'income' | 'expense' | 'transfer';
export type AccountType = 'checking' | 'savings' | 'investment' | 'wallet' | 'other';
export type CardNetwork = 'visa' | 'mastercard' | 'elo' | 'amex' | 'hipercard' | 'other';
export type BudgetPeriod = 'monthly' | 'weekly' | 'yearly';
export type NotificationType = 'budget_alert' | 'invoice_due' | 'transaction' | 'system';
export type LaunchMode = 'ask' | 'manual' | 'ai';

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  currency: string;
  locale: string;
  language?: string;
  role?: 'admin' | 'user';
  transactionLaunchMode: LaunchMode;
  notificationPreferences: {
    inApp: boolean;
    financialAlerts: boolean;
    email: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export interface Account {
  id: string;
  userId: string;
  name: string;
  accountType: AccountType;
  institution?: string;
  initialBalance?: number;
  balance: number;
  color: string;
  icon: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreditCard {
  id: string;
  userId: string;
  name: string;
  bank: string;
  lastFour: string;
  network: CardNetwork;
  color: string;
  creditLimit: number;
  availableLimit: number;
  closingDay: number;
  dueDay: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  userId?: string;
  name: string;
  icon: string;
  color: string;
  transactionType?: TransactionType;
  isSystem: boolean;
  createdAt: string;
}

export interface Transaction {
  id: string;
  userId: string;
  accountId?: string;
  destinationAccountId?: string;
  creditCardId?: string;
  categoryId?: string;
  description: string;
  amount: number;
  transactionType: TransactionType;
  transactionDate: string;
  invoiceMonth?: string;
  notes?: string;
  isRecurring: boolean;
  recurringFrequency?: 'monthly' | 'weekly' | 'yearly';
  installmentTotal?: number;
  installmentCurrent?: number;
  installmentGroupId?: string;
  transactionStatus?: 'pending' | 'paid';
  createdAt: string;
  updatedAt: string;
  // Joined fields
  categoryName?: string;
  categoryIcon?: string;
  categoryColor?: string;
  accountName?: string;
  destinationAccountName?: string;
  cardName?: string;
}

export interface Budget {
  id: string;
  userId: string;
  categoryId?: string;
  name: string;
  amountLimit: number;
  period: BudgetPeriod;
  startDate: string;
  endDate?: string;
  color: string;
  icon: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  // Computed
  spent?: number;
  categoryName?: string;
}

export interface Notification {
  id: string;
  userId: string;
  notificationType: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  metadata: Record<string, any>;
  createdAt: string;
}

export interface FeatureFlag {
  id: string;
  key: string;
  description: string;
  enabledDev: boolean;
  enabledStaging: boolean;
  enabledProd: boolean;
  createdAt: string;
  updatedAt: string;
}
