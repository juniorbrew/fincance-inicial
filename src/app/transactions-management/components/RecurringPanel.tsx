'use client';

import { useState } from 'react';
import Icon from '@/components/ui/AppIcon';
import { Transaction } from './types';

interface RecurringPanelProps {
  transactions: Transaction[];
  onEdit: (transaction: Transaction) => void;
}

export default function RecurringPanel({ transactions, onEdit }: RecurringPanelProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const recurring = transactions.filter(t => t.recurring);

  return (
    <div className="bg-card border border-border rounded-xl shadow-brand-sm overflow-hidden">
      <button
        onClick={() => setIsExpanded(p => !p)}
        className="w-full flex items-center justify-between px-4 py-3.5 hover:bg-muted/30 transition-colors duration-[150ms]"
        aria-expanded={isExpanded}
      >
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center">
            <Icon name="ArrowPathIcon" size={16} variant="outline" className="text-primary" />
          </div>
          <div className="text-left">
            <p className="text-sm font-caption font-medium text-foreground">Transações Recorrentes</p>
            <p className="text-xs font-caption text-muted-foreground">{recurring.length} agendadas</p>
          </div>
        </div>
        <Icon name={isExpanded ? 'ChevronUpIcon' : 'ChevronDownIcon'} size={16} variant="outline" className="text-muted-foreground" />
      </button>

      {isExpanded && (
        <div className="border-t border-border divide-y divide-border">
          {recurring.length === 0 ? (
            <div className="px-4 py-6 text-center">
              <p className="text-sm font-caption text-muted-foreground">Nenhuma transação recorrente configurada</p>
            </div>
          ) : (
            recurring.map(tx => (
              <div key={tx.id} className="flex items-center gap-3 px-4 py-3">
                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${tx.type === 'income' ? 'bg-success' : tx.type === 'expense' ? 'bg-error' : 'bg-primary'}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-body text-foreground truncate">{tx.description}</p>
                  <p className="text-xs font-caption text-muted-foreground">{tx.category} · Mensal</p>
                </div>
                <span className={`text-sm font-data font-semibold flex-shrink-0 ${tx.type === 'income' ? 'text-success' : 'text-error'}`}>
                  {tx.type === 'income' ? '+' : '-'}R$ {Math.abs(tx.amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </span>
                <button
                  onClick={() => onEdit(tx)}
                  className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all duration-[150ms] flex-shrink-0"
                  aria-label={`Editar ${tx.description}`}
                >
                  <Icon name="PencilSquareIcon" size={14} variant="outline" />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}