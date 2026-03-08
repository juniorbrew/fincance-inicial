import React from 'react';
import Link from 'next/link';
import Icon from '@/components/ui/AppIcon';

interface BudgetItem {
  id: string;
  category: string;
  icon: string;
  spent: number;
  limit: number;
  color: string;
}

interface BudgetOverviewWidgetProps {
  budgets: BudgetItem[];
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

const BudgetOverviewWidget: React.FC<BudgetOverviewWidgetProps> = ({ budgets }) => {
  return (
    <div className="bg-card rounded-xl border border-[rgba(0,0,0,0.07)] dark:border-[rgba(255,255,255,0.06)] shadow-[0_1px_3px_rgba(0,0,0,0.05),0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.06)] transition-shadow duration-150 p-5 h-full">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-heading font-semibold text-lg text-foreground">Orçamentos</h2>
        <Link
          href="/budgets"
          className="text-xs font-caption text-primary hover:text-primary/80 transition-colors duration-[250ms] flex items-center gap-1"
        >
          Gerenciar
          <Icon name="ChevronRightIcon" size={14} variant="outline" />
        </Link>
      </div>

      <div className="space-y-3">
        {budgets.map((budget) => {
          const percentage = Math.min((budget.spent / budget.limit) * 100, 110);
          const isOver = percentage >= 100;
          const isWarning = percentage >= 80 && percentage < 100;
          const barColor = isOver ? '#DC2626' : isWarning ? '#F59E0B' : budget.color;

          return (
            <div key={budget.id}>
              <div className="flex items-center justify-between mb-1">
                <div className="flex items-center gap-2">
                  <Icon name={budget.icon as any} size={14} variant="outline" className="text-muted-foreground" />
                  <span className="text-sm font-caption text-foreground">{budget.category}</span>
                  {isOver && (
                    <span className="text-[10px] font-caption bg-error/10 text-error px-1.5 py-0.5 rounded-full">Excedido</span>
                  )}
                  {isWarning && (
                    <span className="text-[10px] font-caption bg-warning/10 text-warning px-1.5 py-0.5 rounded-full">Atenção</span>
                  )}
                </div>
                <span className="text-xs font-data text-muted-foreground">
                  {formatCurrency(budget.spent)} / {formatCurrency(budget.limit)}
                </span>
              </div>
              <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(percentage, 100)}%`, backgroundColor: barColor }}
                />
              </div>
              <p className="text-[10px] font-caption text-muted-foreground mt-0.5 text-right">{percentage.toFixed(0)}%</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default BudgetOverviewWidget;