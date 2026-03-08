import React from 'react';
import Link from 'next/link';
import Icon from '@/components/ui/AppIcon';

interface Transaction {
  id: string;
  description: string;
  category: string;
  categoryIcon: string;
  amount: number;
  type: 'income' | 'expense' | 'transfer';
  date: string;
  account: string;
}

interface RecentTransactionsWidgetProps {
  transactions: Transaction[];
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

const RecentTransactionsWidget: React.FC<RecentTransactionsWidgetProps> = ({ transactions }) => {
  return (
    <div className="bg-card rounded-xl border border-[rgba(0,0,0,0.07)] dark:border-[rgba(255,255,255,0.06)] shadow-[0_1px_3px_rgba(0,0,0,0.05),0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.06)] transition-shadow duration-150 p-5 h-full">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-heading font-semibold text-lg text-foreground">Transações Recentes</h2>
        <Link
          href="/transactions-management"
          className="text-xs font-caption text-primary hover:text-primary/80 transition-colors duration-[250ms] flex items-center gap-1"
        >
          Ver todas
          <Icon name="ChevronRightIcon" size={14} variant="outline" />
        </Link>
      </div>

      <div className="space-y-2">
        {transactions.map((tx) => (
          <div key={tx.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors duration-[250ms]">
            <div className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 ${tx.type === 'income' ? 'bg-success/10' : tx.type === 'transfer' ? 'bg-primary/10' : 'bg-error/10'}`}>
              <Icon
                name={tx.categoryIcon as any}
                size={16}
                variant="outline"
                className={tx.type === 'income' ? 'text-success' : tx.type === 'transfer' ? 'text-primary' : 'text-error'}
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-caption font-medium text-foreground truncate">{tx.description}</p>
              <p className="text-xs font-caption text-muted-foreground">{tx.category} · {tx.date}</p>
            </div>
            <div className="text-right flex-shrink-0">
              <p className={`text-sm font-data font-semibold ${tx.type === 'income' ? 'text-success' : tx.type === 'transfer' ? 'text-primary' : 'text-error'}`}>
                {tx.type === 'income' ? '+' : tx.type === 'transfer' ? '' : '-'}{formatCurrency(tx.amount)}
              </p>
              <p className="text-[10px] font-caption text-muted-foreground">{tx.account}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RecentTransactionsWidget;