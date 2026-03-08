'use client';

import Icon from '@/components/ui/AppIcon';
import { Transaction } from './types';

interface TransactionSummaryCardsProps {
  transactions: Transaction[];
}

export default function TransactionSummaryCards({ transactions }: TransactionSummaryCardsProps) {
  const income = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + Math.abs(t.amount), 0);
  const balance = income - expense;
  const transfers = transactions.filter(t => t.type === 'transfer').length;

  const cards = [
    {
      label: 'Total Receitas',
      value: income,
      icon: 'ArrowTrendingUpIcon',
      color: 'text-success',
      bg: 'bg-success/10',
      prefix: '+',
    },
    {
      label: 'Total Despesas',
      value: expense,
      icon: 'ArrowTrendingDownIcon',
      color: 'text-error',
      bg: 'bg-error/10',
      prefix: '-',
    },
    {
      label: 'Saldo Período',
      value: Math.abs(balance),
      icon: 'ScaleIcon',
      color: balance >= 0 ? 'text-success' : 'text-error',
      bg: balance >= 0 ? 'bg-success/10' : 'bg-error/10',
      prefix: balance >= 0 ? '+' : '-',
    },
    {
      label: 'Transferências',
      value: transfers,
      icon: 'ArrowsRightLeftIcon',
      color: 'text-primary',
      bg: 'bg-primary/10',
      prefix: '',
      isCount: true,
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {cards.map(card => (
        <div key={card.label} className="bg-card border border-border rounded-xl p-4 shadow-brand-sm">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs font-caption text-muted-foreground">{card.label}</p>
            <div className={`w-8 h-8 rounded-md ${card.bg} flex items-center justify-center`}>
              <Icon name={card.icon as any} size={16} variant="outline" className={card.color} />
            </div>
          </div>
          <p className={`text-xl font-data font-bold ${card.color}`}>
            {card.isCount
              ? `${card.value}`
              : `${card.prefix}R$ ${card.value.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
            }
          </p>
        </div>
      ))}
    </div>
  );
}