import React from 'react';
import Link from 'next/link';
import Icon from '@/components/ui/AppIcon';

interface Invoice {
  id: string;
  cardName: string;
  cardBrand: string;
  currentAmount: number;
  nextAmount: number;
  dueDate: string;
  closingDate: string;
  daysUntilDue: number;
  color: string;
}

interface UpcomingInvoicesWidgetProps {
  invoices: Invoice[];
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value);

const UpcomingInvoicesWidget: React.FC<UpcomingInvoicesWidgetProps> = ({ invoices }) => {
  return (
    <div className="bg-card rounded-xl border border-[rgba(0,0,0,0.07)] dark:border-[rgba(255,255,255,0.06)] shadow-[0_1px_3px_rgba(0,0,0,0.05),0_1px_2px_rgba(0,0,0,0.04)] hover:shadow-[0_4px_12px_rgba(0,0,0,0.06)] transition-shadow duration-150 p-5 h-full">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-heading font-semibold text-lg text-foreground">Faturas Próximas</h2>
        <Link
          href="/credit-cards-management"
          className="text-xs font-caption text-primary hover:text-primary/80 transition-colors duration-[250ms] flex items-center gap-1"
        >
          Ver todos
          <Icon name="ChevronRightIcon" size={14} variant="outline" />
        </Link>
      </div>

      <div className="space-y-3">
        {invoices.map((invoice) => {
          const isUrgent = invoice.daysUntilDue <= 3;
          const isWarning = invoice.daysUntilDue <= 7 && invoice.daysUntilDue > 3;

          return (
            <div key={invoice.id} className="border border-border rounded-lg p-3 hover:bg-muted/50 transition-colors duration-[250ms]">
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-md flex items-center justify-center flex-shrink-0" style={{ backgroundColor: invoice.color + '20' }}>
                    <Icon name="CreditCardIcon" size={16} variant="outline" className="text-foreground" style={{ color: invoice.color }} />
                  </div>
                  <div>
                    <p className="text-sm font-caption font-medium text-foreground">{invoice.cardName}</p>
                    <p className="text-xs font-caption text-muted-foreground">{invoice.cardBrand}</p>
                  </div>
                </div>
                <span className={`text-xs font-caption px-2 py-0.5 rounded-full font-medium ${isUrgent ? 'bg-error/10 text-error' : isWarning ? 'bg-warning/10 text-warning' : 'bg-muted text-muted-foreground'}`}>
                  {isUrgent ? `Vence em ${invoice.daysUntilDue}d` : isWarning ? `${invoice.daysUntilDue} dias` : `${invoice.daysUntilDue} dias`}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-xs font-caption text-muted-foreground">Fatura Atual</p>
                  <p className="text-sm font-data font-semibold text-foreground">{formatCurrency(invoice.currentAmount)}</p>
                  <p className="text-[10px] font-caption text-muted-foreground">Vence {invoice.dueDate}</p>
                </div>
                <div>
                  <p className="text-xs font-caption text-muted-foreground">Próxima Fatura</p>
                  <p className="text-sm font-data font-semibold text-muted-foreground">{formatCurrency(invoice.nextAmount)}</p>
                  <p className="text-[10px] font-caption text-muted-foreground">Fecha {invoice.closingDate}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default UpcomingInvoicesWidget;