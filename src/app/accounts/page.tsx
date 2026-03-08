import type { Metadata } from 'next';
import AccountsClientLoader from './components/AccountsClientLoader';

export const metadata: Metadata = {
  title: 'Contas | FinanceOS',
  description: 'Gerencie suas contas bancárias',
};

export default function AccountsPage() {
  return <AccountsClientLoader />;
}
