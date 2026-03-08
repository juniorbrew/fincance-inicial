'use client';

import Link from 'next/link';
import Icon from '@/components/ui/AppIcon';

interface SummaryData {
  totalCurrentInvoices: number;
  totalNextInvoices: number;
  totalLimit: number;
  totalUsed: number;
  upcomingDueDates: { cardName: string; dueDate: string; amount: number }[];
}

interface CardSummaryPanelProps {
  summary: SummaryData;
  onAddCard?: () => void;
  onOpenAI?: () => void;
}

export default function CardSummaryPanel({ summary, onAddCard, onOpenAI }: CardSummaryPanelProps) {
  const utilizationPct = summary.totalLimit > 0 ? Math.round((summary.totalUsed / summary.totalLimit) * 100) : 0;
  const utilizationColor = utilizationPct > 80 ? 'text-error' : utilizationPct > 50 ? 'text-warning' : 'text-success';
  const availableTotal = summary.totalLimit - summary.totalUsed;

  return (
    <div className="space-y-4">

      {/* ── Resumo Geral — 2x2 grid ── */}
      <div className="bg-card border border-border rounded-2xl shadow-brand-sm overflow-hidden">
        <div className="px-5 pt-4 pb-3 border-b border-border">
          <h2 className="font-heading font-bold text-base text-foreground">Resumo Geral</h2>
        </div>
        <div className="p-4 grid grid-cols-2 gap-3">
          {/* Fatura Atual Total */}
          <div className="bg-primary/[0.06] border border-primary/20 rounded-xl p-3">
            <p className="text-[10px] font-caption text-primary mb-1">Fatura Atual Total</p>
            <p className="font-data text-lg font-extrabold text-primary leading-tight">
              R$ {summary.totalCurrentInvoices.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </div>
          {/* Próxima Fatura Total */}
          <div className="bg-muted/40 border border-border rounded-xl p-3">
            <p className="text-[10px] font-caption text-muted-foreground mb-1">Próxima Fatura Total</p>
            <p className="font-data text-lg font-bold text-foreground leading-tight">
              R$ {summary.totalNextInvoices.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </div>
          {/* Limite Total */}
          <div className="bg-muted/30 border border-border rounded-xl p-3">
            <p className="text-[10px] font-caption text-muted-foreground mb-1">Limite Total</p>
            <p className="font-data text-lg font-bold text-foreground leading-tight">
              R$ {summary.totalLimit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </p>
          </div>
          {/* Utilização */}
          <div className="bg-muted/30 border border-border rounded-xl p-3">
            <p className="text-[10px] font-caption text-muted-foreground mb-1">Utilização</p>
            <p className={`font-data text-lg font-bold leading-tight ${utilizationColor}`}>
              {utilizationPct}%
            </p>
          </div>
        </div>
      </div>

      {/* ── Próximos Vencimentos ── */}
      {summary.upcomingDueDates.length > 0 && (
        <div className="bg-card border border-border rounded-2xl shadow-brand-sm overflow-hidden">
          <div className="px-5 pt-4 pb-3 border-b border-border flex items-center gap-2">
            <Icon name="CalendarDaysIcon" size={14} variant="outline" className="text-warning" />
            <h3 className="font-heading font-bold text-sm text-foreground">Próximos Vencimentos</h3>
          </div>
          <div className="divide-y divide-border">
            {summary.upcomingDueDates.map((item, idx) => (
              <div key={idx} className="flex items-center justify-between px-5 py-3 hover:bg-muted/30 transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                    <Icon name="CreditCardIcon" size={14} variant="outline" className="text-muted-foreground" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-caption font-semibold text-foreground truncate">{item.cardName}</p>
                    <p className="text-xs font-caption text-muted-foreground">{item.dueDate}</p>
                  </div>
                </div>
                <div className="text-right flex-shrink-0 ml-2">
                  <p className={`font-data text-sm font-bold ${
                    item.amount > 0 ? 'text-error' : 'text-success'
                  }`}>
                    {item.amount > 0 ? `R$ ${item.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : 'Quitada'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Ações Rápidas — navigation links ── */}
      <div className="bg-card border border-border rounded-2xl shadow-brand-sm overflow-hidden">
        <div className="px-5 pt-4 pb-3 border-b border-border">
          <h3 className="font-heading font-bold text-sm text-foreground">Ações Rápidas</h3>
        </div>
        <div className="divide-y divide-border">
          <Link
            href="/transactions-management"
            className="flex items-center justify-between px-5 py-3.5 hover:bg-muted/30 transition-colors group"
          >
            <div className="flex items-center gap-3">
              <Icon name="ArrowsRightLeftIcon" size={16} variant="outline" className="text-muted-foreground" />
              <span className="text-sm font-caption font-medium text-foreground">Ver Transações</span>
            </div>
            <Icon name="ChevronRightIcon" size={14} variant="outline" className="text-muted-foreground group-hover:text-foreground transition-colors" />
          </Link>
          <Link
            href="/home-dashboard"
            className="flex items-center justify-between px-5 py-3.5 hover:bg-muted/30 transition-colors group"
          >
            <div className="flex items-center gap-3">
              <Icon name="HomeIcon" size={16} variant="outline" className="text-muted-foreground" />
              <span className="text-sm font-caption font-medium text-foreground">Dashboard</span>
            </div>
            <Icon name="ChevronRightIcon" size={14} variant="outline" className="text-muted-foreground group-hover:text-foreground transition-colors" />
          </Link>
          <button
            onClick={onOpenAI}
            className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-muted/30 transition-colors group text-left"
          >
            <div className="flex items-center gap-3">
              <Icon name="SparklesIcon" size={16} variant="outline" className="text-muted-foreground" />
              <span className="text-sm font-caption font-medium text-foreground">Assistente IA</span>
            </div>
            <Icon name="ChevronRightIcon" size={14} variant="outline" className="text-muted-foreground group-hover:text-foreground transition-colors" />
          </button>
        </div>
      </div>

      {/* ── Atribuição Inteligente — simplified plain text ── */}
      <div className="bg-card border border-border rounded-2xl p-5">
        <div className="flex items-start gap-2 mb-2">
          <Icon name="LightBulbIcon" size={14} variant="outline" className="text-primary flex-shrink-0 mt-0.5" />
          <h3 className="font-heading font-semibold text-sm text-foreground">Atribuição Inteligente</h3>
        </div>
        <p className="text-[11px] font-caption text-primary leading-relaxed">
          Compras realizadas antes do fechamento aparecem na fatura atual. Após o fechamento, vão automaticamente para a próxima fatura.
        </p>
      </div>

    </div>
  );
}