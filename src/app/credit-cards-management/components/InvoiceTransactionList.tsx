import Icon from '@/components/ui/AppIcon';

interface Transaction {
  id: string;
  description: string;
  category: string;
  date: string;
  amount: number;
  installment?: string;
}

interface InvoiceTransactionListProps {
  transactions: Transaction[];
  emptyMessage: string;
}

const categoryIcons: Record<string, string> = {
  'Alimentação': 'ShoppingCartIcon',
  'Transporte': 'TruckIcon',
  'Saúde': 'HeartIcon',
  'Lazer': 'MusicalNoteIcon',
  'Compras': 'ShoppingBagIcon',
  'Educação': 'AcademicCapIcon',
  'Serviços': 'WrenchScrewdriverIcon',
  'Viagem': 'GlobeAltIcon',
};

export default function InvoiceTransactionList({ transactions, emptyMessage }: InvoiceTransactionListProps) {
  if (transactions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-6 text-center">
        <Icon name="DocumentTextIcon" size={28} variant="outline" className="text-muted-foreground mb-2" />
        <p className="text-sm font-caption text-muted-foreground">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {transactions.map((tx) => {
        const iconName = categoryIcons[tx.category] || 'TagIcon';
        return (
          <div key={tx.id} className="flex items-center gap-3 py-2 px-2 rounded-lg hover:bg-muted transition-colors">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Icon name={iconName as any} size={14} variant="outline" className="text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-caption font-medium text-foreground truncate">{tx.description}</p>
              <p className="text-xs font-caption text-muted-foreground">{tx.date} · {tx.category}{tx.installment ? ` · ${tx.installment}` : ''}</p>
            </div>
            <p className="font-data text-sm font-semibold text-foreground flex-shrink-0">
              R$ {tx.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </div>
        );
      })}
    </div>
  );
}