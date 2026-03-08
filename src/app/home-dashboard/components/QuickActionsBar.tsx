'use client';

import React from 'react';
import Link from 'next/link';
import Icon from '@/components/ui/AppIcon';
import type { LaunchMode } from '@/components/common/TransactionLaunchButton';

interface QuickActionsBarProps {
  onOpenChat: () => void;
  onAddTransaction: () => void;
  onAddAITransaction?: () => void;
  /** Supabase-loaded launch mode preference */
  initialMode?: LaunchMode;
}

const QuickActionsBar: React.FC<QuickActionsBarProps> = ({ onOpenChat, onAddTransaction, onAddAITransaction, initialMode }) => {
  // Effective mode: use Supabase preference if available, else 'ask'
  const effectiveMode: LaunchMode = initialMode || 'ask';

  // Handle the "Nova Transação" quick action respecting the saved preference
  const handleTransactionAction = () => {
    if (effectiveMode === 'ai' && onAddAITransaction) {
      onAddAITransaction();
    } else if (effectiveMode === 'manual') {
      onAddTransaction();
    } else {
      // 'ask' — open manual (user can switch to AI from the split button in filters)
      onAddTransaction();
    }
  };

  // Handle the "Lançar com IA" quick action
  const handleAIAction = () => {
    if (onAddAITransaction) {
      onAddAITransaction();
    } else {
      onOpenChat();
    }
  };

  const transactionLabel = effectiveMode === 'ai' ? 'Lançar com IA' : 'Nova Transação';
  const transactionIcon = effectiveMode === 'ai' ? 'SparklesIcon' : 'PlusCircleIcon';

  return (
    <div className="grid grid-cols-4 gap-3">
      {/* Nova Transação / Lançar com IA — respects saved preference */}
      <button onClick={handleTransactionAction} className="w-full">
        <div className="flex flex-col items-center gap-2 p-3 rounded-xl bg-primary/[0.08] border border-primary/[0.14] dark:border-primary/[0.18] hover:bg-primary/[0.14] hover:border-primary/[0.22] hover:shadow-[0_4px_10px_rgba(99,102,241,0.14)] transition-all duration-[250ms] cursor-pointer active:scale-[0.97] active:bg-primary/[0.18] min-h-[72px] justify-center">
          <Icon name={transactionIcon as any} size={22} variant="outline" className="text-primary" />
          <span className="text-xs font-caption font-medium text-center leading-tight text-primary">{transactionLabel}</span>
        </div>
      </button>

      {/* Ver Cartões */}
      <Link href="/credit-cards-management">
        <div className="flex flex-col items-center gap-2 p-3 rounded-xl bg-secondary/[0.08] border border-secondary/[0.14] dark:border-secondary/[0.18] hover:bg-secondary/[0.14] hover:border-secondary/[0.22] hover:shadow-[0_4px_10px_rgba(139,69,19,0.12)] transition-all duration-[250ms] cursor-pointer active:scale-[0.97] active:bg-secondary/[0.18] min-h-[72px] justify-center">
          <Icon name="CreditCardIcon" size={22} variant="outline" className="text-secondary" />
          <span className="text-xs font-caption font-medium text-center leading-tight text-secondary">Ver Cartões</span>
        </div>
      </Link>

      {/* Transações */}
      <Link href="/transactions-management">
        <div className="flex flex-col items-center gap-2 p-3 rounded-xl bg-accent/[0.15] border border-accent/[0.22] dark:border-accent/[0.18] hover:bg-accent/[0.25] hover:border-accent/[0.35] hover:shadow-[0_4px_10px_rgba(212,165,116,0.18)] transition-all duration-[250ms] cursor-pointer active:scale-[0.97] active:bg-accent/[0.30] min-h-[72px] justify-center">
          <Icon name="ArrowsRightLeftIcon" size={22} variant="outline" className="text-accent-foreground" />
          <span className="text-xs font-caption font-medium text-center leading-tight text-accent-foreground">Transações</span>
        </div>
      </Link>

      {/* Lançar com IA — always available as secondary action */}
      <button onClick={handleAIAction} className="w-full">
        <div className="flex flex-col items-center gap-2 p-3 rounded-xl bg-primary/[0.08] border border-primary/[0.14] dark:border-primary/[0.18] hover:bg-primary/[0.14] hover:border-primary/[0.22] hover:shadow-[0_4px_10px_rgba(99,102,241,0.14)] transition-all duration-[250ms] cursor-pointer active:scale-[0.97] active:bg-primary/[0.18] min-h-[72px] justify-center">
          <Icon name="SparklesIcon" size={22} variant="outline" className="text-primary" />
          <span className="text-xs font-caption font-medium text-center leading-tight text-primary">Lançar com IA</span>
        </div>
      </button>
    </div>
  );
};

export default QuickActionsBar;