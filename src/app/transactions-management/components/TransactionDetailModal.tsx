'use client';

import Icon from '@/components/ui/AppIcon';
import { Transaction } from './types';

interface TransactionDetailModalProps {
  transaction: Transaction | null;
  onClose: () => void;
  onEdit: (transaction: Transaction) => void;
}

const typeColors: Record<string, string> = {
  income: 'text-success bg-success/10',
  expense: 'text-error bg-error/10',
  transfer: 'text-primary bg-primary/10',
};

const typeLabels: Record<string, string> = {
  income: 'Receita',
  expense: 'Despesa',
  transfer: 'Transferência',
};

export default function TransactionDetailModal({ transaction, onClose, onEdit }: TransactionDetailModalProps) {
  if (!transaction) return null;

  const rows = [
    { label: 'Data', value: transaction.date, icon: 'CalendarDaysIcon' },
    { label: 'Categoria', value: transaction.category, icon: 'TagIcon' },
    { label: 'Conta', value: transaction.account, icon: 'BuildingLibraryIcon' },
    { label: 'Tipo', value: typeLabels[transaction.type], icon: 'ArrowsRightLeftIcon' },
    ...(transaction.recurring ? [{ label: 'Recorrência', value: 'Sim — Mensal', icon: 'ArrowPathIcon' }] : []),
    ...(transaction.notes ? [{ label: 'Observações', value: transaction.notes, icon: 'ChatBubbleLeftEllipsisIcon' }] : []),
  ];

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-foreground/40" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-md bg-card rounded-xl shadow-brand-xl border border-border overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="font-heading font-semibold text-lg text-foreground">Detalhes da Transação</h2>
          <button
            onClick={onClose}
            className="btn-icon"
            aria-label="Fechar"
          >
            <Icon name="XMarkIcon" size={20} variant="outline" />
          </button>
        </div>

        {/* Amount Hero */}
        <div className="px-6 py-6 text-center border-b border-border bg-muted/30">
          <p className="text-xs font-caption text-muted-foreground mb-1">{transaction.description}</p>
          <p className={`text-3xl font-data font-bold ${transaction.type === 'income' ? 'text-success' : transaction.type === 'expense' ? 'text-error' : 'text-primary'}`}>
            {transaction.type === 'income' ? '+' : transaction.type === 'expense' ? '-' : ''}
            R$ {Math.abs(transaction.amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </p>
          <span className={`inline-block mt-2 text-xs font-caption px-2.5 py-1 rounded-full ${typeColors[transaction.type]}`}>
            {typeLabels[transaction.type]}
          </span>
        </div>

        {/* Details */}
        <div className="px-6 py-4 space-y-3">
          {rows.map(row => (
            <div key={row.label} className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-md bg-muted flex items-center justify-center flex-shrink-0">
                <Icon name={row.icon as any} size={15} variant="outline" className="text-muted-foreground" />
              </div>
              <div>
                <p className="text-xs font-caption text-muted-foreground">{row.label}</p>
                <p className="text-sm font-body text-foreground">{row.value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="flex gap-3 px-6 py-4 border-t border-border">
          <button
            onClick={onClose}
            className="btn-secondary"
          >
            Fechar
          </button>
          <button
            onClick={() => { onEdit(transaction); onClose(); }}
            className="btn-primary"
          >
            <Icon name="PencilSquareIcon" size={15} variant="outline" />
            Editar
          </button>
        </div>
      </div>
    </div>
  );
}