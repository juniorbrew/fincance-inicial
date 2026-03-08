import React from 'react';
import Icon from '@/components/ui/AppIcon';

interface BalanceWidgetProps {
  availableBalance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  projectedBalance: number;
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

const BalanceWidget: React.FC<BalanceWidgetProps> = ({
  availableBalance,
  monthlyIncome,
  monthlyExpenses,
  projectedBalance,
}) => {
  const isProjectedNegative = projectedBalance < 0;
  const isProjectedWarning = projectedBalance >= 0 && projectedBalance < 500;

  return (
    <div className="bg-card rounded-xl border border-[rgba(0,0,0,0.07)] dark:border-[rgba(255,255,255,0.06)] shadow-[0_1px_3px_rgba(0,0,0,0.05),0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.06)] transition-shadow duration-150 p-5 h-full">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-heading font-semibold text-lg text-foreground">Saldo Disponível</h2>
        <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center">
          <Icon name="WalletIcon" size={18} variant="outline" className="text-primary" />
        </div>
      </div>

      <div className="mb-4">
        <p className="text-3xl font-data font-semibold text-foreground">{formatCurrency(availableBalance)}</p>
        <p className="text-xs font-caption text-muted-foreground mt-1">Saldo atual em todas as contas</p>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-success/10 rounded-lg p-3">
          <div className="flex items-center gap-1.5 mb-1">
            <Icon name="ArrowDownIcon" size={14} variant="outline" className="text-success" />
            <span className="text-xs font-caption text-muted-foreground">Receitas</span>
          </div>
          <p className="text-sm font-data font-semibold text-success">{formatCurrency(monthlyIncome)}</p>
        </div>
        <div className="bg-error/10 rounded-lg p-3">
          <div className="flex items-center gap-1.5 mb-1">
            <Icon name="ArrowUpIcon" size={14} variant="outline" className="text-error" />
            <span className="text-xs font-caption text-muted-foreground">Despesas</span>
          </div>
          <p className="text-sm font-data font-semibold text-error">{formatCurrency(monthlyExpenses)}</p>
        </div>
      </div>

      <div className={`rounded-lg p-3 border ${isProjectedNegative ? 'bg-error/10 border-error/20' : isProjectedWarning ? 'bg-warning/10 border-warning/20' : 'bg-primary/5 border-primary/10'}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-caption text-muted-foreground">Saldo Projetado (fim do mês)</p>
            <p className={`text-base font-data font-semibold mt-0.5 ${isProjectedNegative ? 'text-error' : isProjectedWarning ? 'text-warning' : 'text-primary'}`}>
              {formatCurrency(projectedBalance)}
            </p>
          </div>
          {isProjectedNegative && (
            <Icon name="ExclamationTriangleIcon" size={20} variant="outline" className="text-error" />
          )}
          {isProjectedWarning && (
            <Icon name="ExclamationCircleIcon" size={20} variant="outline" className="text-warning" />
          )}
          {!isProjectedNegative && !isProjectedWarning && (
            <Icon name="CheckCircleIcon" size={20} variant="outline" className="text-primary" />
          )}
        </div>
      </div>
    </div>
  );
};

export default BalanceWidget;