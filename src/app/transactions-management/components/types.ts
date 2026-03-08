export interface Transaction {
  id: string;
  description: string;
  amount: number;
  type: 'income' | 'expense' | 'transfer';
  category: string;
  account: string;
  accountId?: string;
  destinationAccountId?: string;
  destinationAccountName?: string;
  creditCardId?: string;
  cardName?: string;
  invoiceMonth?: string;
  date: string;
  notes?: string;
  recurring?: boolean;
  recurringFrequency?: 'monthly' | 'weekly' | 'yearly';
  // Installment fields
  isInstallment?: boolean;
  installmentTotal?: number;
  installmentCurrent?: number;
  installmentGroupId?: string;
}