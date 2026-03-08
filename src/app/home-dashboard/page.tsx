import type { Metadata } from 'next';
import HomeDashboardClientLoader from './components/HomeDashboardClientLoader';

export const metadata: Metadata = {
  title: 'Dashboard - FinanceOS',
  description: 'Monitore seu saldo, faturas de cartões, orçamentos e transações recentes em um painel financeiro completo.',
};

export default function HomeDashboardPage() {
  return <HomeDashboardClientLoader />;
}