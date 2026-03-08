import type { Metadata } from 'next';
import TransactionsClientLoader from './components/TransactionsClientLoader';

export const metadata: Metadata = {
  title: 'Transações - FinanceOS',
  description: 'Gerencie todas as suas transações financeiras com filtros avançados, categorização e operações em lote.',
};

export default function TransactionsManagementPage() {
  return <TransactionsClientLoader />;
}