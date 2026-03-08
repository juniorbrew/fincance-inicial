import type { Metadata } from 'next';
import CreditCardsClientLoader from './components/CreditCardsClientLoader';

export const metadata: Metadata = {
  title: 'Cartões de Crédito - FinanceOS',
  description: 'Gerencie seus cartões de crédito, acompanhe faturas atuais e próximas com atribuição inteligente por ciclo de cobrança.',
};

export default function CreditCardsManagementPage() {
  return <CreditCardsClientLoader />;
}