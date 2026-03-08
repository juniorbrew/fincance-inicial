'use client';

import { useState, useRef } from 'react';
import Icon from '@/components/ui/AppIcon';
import InvoiceTransactionList from './InvoiceTransactionList';

interface Transaction {
  id: string;
  description: string;
  category: string;
  date: string;
  amount: number;
  installment?: string;
}

export interface CreditCard {
  id: string;
  name: string;
  bank: string;
  lastFour: string;
  network: string;
  color: string;
  limit: number;
  availableLimit: number;
  closingDay: number;
  dueDay: number;
  currentInvoiceMonth?: string;
  currentInvoice: {
    total: number;
    dueDate: string;
    closingDate: string;
    transactions: Transaction[];
  };
  nextInvoice: {
    total: number;
    dueDate: string;
    closingDate: string;
    transactions: Transaction[];
  };
}

interface CreditCardPanelProps {
  card: CreditCard;
  onPayInvoice: (cardId: string) => void;
  onAddTransaction: (cardId: string) => void;
  onEdit?: (cardId: string) => void;
}

const networkIcons: Record<string, string> = {
  visa: 'VISA',
  mastercard: 'MC',
  elo: 'ELO',
  amex: 'AMEX',
  hipercard: 'HIPER',
};

const networkBadgeColors: Record<string, string> = {
  visa: 'bg-blue-700/80 text-white',
  mastercard: 'bg-orange-600/80 text-white',
  elo: 'bg-yellow-500/80 text-black',
  amex: 'bg-green-700/80 text-white',
  hipercard: 'bg-red-700/80 text-white',
};

export default function CreditCardPanel({ card, onPayInvoice, onAddTransaction, onEdit }: CreditCardPanelProps) {
  const [expandedSection, setExpandedSection] = useState<'current' | 'next' | null>(null);
  const usedPct = card.limit > 0 ? Math.round(((card.limit - card.availableLimit) / card.limit) * 100) : 0;
  const usedAmount = card.limit - card.availableLimit;

  // Swipe state refs for current invoice row
  const currentTouchStartX = useRef<number>(0);
  const currentTouchDeltaX = useRef<number>(0);
  const nextTouchStartX = useRef<number>(0);
  const nextTouchDeltaX = useRef<number>(0);

  const toggleSection = (section: 'current' | 'next') => {
    setExpandedSection(prev => prev === section ? null : section);
  };

  const utilizationColor = usedPct > 80 ? 'bg-error' : usedPct > 50 ? 'bg-warning' : 'bg-success';
  const utilizationTextColor = usedPct > 80 ? 'text-error' : usedPct > 50 ? 'text-warning' : 'text-success';

  // Swipe handlers for current invoice row
  const handleCurrentTouchStart = (e: React.TouchEvent) => {
    currentTouchStartX.current = e.touches[0].clientX;
    currentTouchDeltaX.current = 0;
  };
  const handleCurrentTouchMove = (e: React.TouchEvent) => {
    currentTouchDeltaX.current = e.touches[0].clientX - currentTouchStartX.current;
  };
  const handleCurrentTouchEnd = () => {
    if (currentTouchDeltaX.current < -50) {
      toggleSection('current');
    }
    currentTouchDeltaX.current = 0;
  };

  // Swipe handlers for next invoice row
  const handleNextTouchStart = (e: React.TouchEvent) => {
    nextTouchStartX.current = e.touches[0].clientX;
    nextTouchDeltaX.current = 0;
  };
  const handleNextTouchMove = (e: React.TouchEvent) => {
    nextTouchDeltaX.current = e.touches[0].clientX - nextTouchStartX.current;
  };
  const handleNextTouchEnd = () => {
    if (nextTouchDeltaX.current < -50) {
      toggleSection('next');
    }
    nextTouchDeltaX.current = 0;
  };

  return (
    <div className="bg-card border border-border rounded-2xl shadow-brand-sm overflow-hidden hover:shadow-brand-md transition-shadow duration-[250ms]">

      {/* ── Card Visual Header ── */}
      <div className={`${card.color} relative overflow-hidden`}>
        {/* Decorative circles */}
        <div className="absolute top-0 right-0 w-48 h-48 rounded-full bg-white/10 -translate-y-16 translate-x-16" aria-hidden="true" />
        <div className="absolute bottom-0 left-0 w-32 h-32 rounded-full bg-white/5 translate-y-12 -translate-x-12" aria-hidden="true" />
        <div className="absolute top-1/2 right-1/4 w-20 h-20 rounded-full bg-white/5" aria-hidden="true" />

        <div className="relative z-10 p-5 pb-4">
          {/* Top row: bank + network badge */}
          <div className="flex items-start justify-between mb-3">
            <div>
              <p className="text-white/60 text-[10px] font-caption uppercase tracking-widest mb-0.5">{card.bank}</p>
              <h3 className="text-white font-heading font-bold text-xl leading-tight">{card.name}</h3>
            </div>
            <span className={`text-[11px] font-caption font-extrabold uppercase px-2.5 py-1 rounded-md tracking-wider ${networkBadgeColors[card.network] || 'bg-white/20 text-white'}`}>
              {networkIcons[card.network] || card.network}
            </span>
          </div>

          {/* Card number */}
          <p className="text-white/75 font-data text-base tracking-[0.25em] mb-4">•••• •••• •••• {card.lastFour}</p>

          {/* Closing / Due row — wraps on very small screens */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <div className="flex items-center gap-1.5">
              <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center">
                <Icon name="CalendarIcon" size={11} variant="outline" className="text-white" />
              </div>
              <span className="text-white/70 text-xs font-caption">Fecha dia <span className="text-white font-semibold">{card.closingDay}</span></span>
            </div>
            <div className="hidden xs:block w-px h-3 bg-white/20" />
            <div className="flex items-center gap-1.5">
              <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center">
                <Icon name="BellAlertIcon" size={11} variant="outline" className="text-white" />
              </div>
              <span className="text-white/70 text-xs font-caption">Vence dia <span className="text-white font-semibold">{card.dueDay}</span></span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Limit Strip — below header, on card background ── */}
      <div className="px-5 py-3 border-b border-border bg-card">
        <div className="flex items-center justify-between mb-1.5">
          <span className="text-muted-foreground text-[11px] font-caption">Limite utilizado</span>
          <span className={`text-[11px] font-data font-bold ${utilizationTextColor}`}>{usedPct}%</span>
        </div>
        <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-700 ${utilizationColor}`}
            style={{ width: `${Math.min(usedPct, 100)}%` }}
          />
        </div>
        {/* Values: grid-cols-3 on all sizes to prevent cramping on 320px */}
        <div className="grid grid-cols-3 mt-2">
          <div>
            <p className="text-muted-foreground text-[10px] font-caption">Usado</p>
            <p className="text-foreground font-data text-[11px] sm:text-xs font-bold">R$ {usedAmount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
          </div>
          <div className="text-center">
            <p className="text-muted-foreground text-[10px] font-caption">Limite Total</p>
            <p className="text-muted-foreground font-data text-[11px] sm:text-xs">R$ {card.limit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
          </div>
          <div className="text-right">
            <p className="text-success text-[10px] font-caption">Disponível</p>
            <p className="text-success font-data text-[11px] sm:text-xs font-bold">R$ {card.availableLimit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>
          </div>
        </div>
      </div>

      {/* ── Invoice Sections ── */}
      <div className="divide-y divide-border">

        {/* Current Invoice — prominent */}
        <div className="bg-primary/[0.04]">
          <button
            onClick={() => toggleSection('current')}
            onTouchStart={handleCurrentTouchStart}
            onTouchMove={handleCurrentTouchMove}
            onTouchEnd={handleCurrentTouchEnd}
            className="w-full flex items-center justify-between px-5 py-4 hover:bg-primary/[0.08] transition-colors text-left group"
            aria-expanded={expandedSection === 'current'}
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-primary/15 flex items-center justify-center flex-shrink-0">
                <Icon name="DocumentTextIcon" size={16} variant="outline" className="text-primary" />
              </div>
              <div>
                <p className="text-sm font-caption font-bold text-foreground">Fatura Atual</p>
                <p className="text-[11px] font-caption text-muted-foreground">
                  {card.currentInvoice.transactions.length} lançamentos · Vence {card.currentInvoice.dueDate}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="font-data text-2xl font-extrabold text-primary leading-none">
                  R$ {card.currentInvoice.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
                <p className="text-[10px] font-caption text-muted-foreground mt-0.5">fecha {card.currentInvoice.closingDate}</p>
              </div>
              {/* Chevron — min 44px tap area */}
              <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors hover:bg-muted/60 ${
                expandedSection === 'current' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground group-hover:bg-primary/15 group-hover:text-primary'
              }`}>
                <Icon
                  name={expandedSection === 'current' ? 'ChevronUpIcon' : 'ChevronDownIcon'}
                  size={14}
                  variant="outline"
                />
              </div>
            </div>
          </button>
          {/* Swipe hint dots — mobile only */}
          <div className="flex sm:hidden justify-center gap-1 pb-1 -mt-1">
            <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
            <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
            <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
          </div>
          {expandedSection === 'current' && (
            <div className="px-5 pb-4">
              <div className="bg-primary/10 border border-primary/20 rounded-xl p-3 mb-3 flex items-start gap-2">
                <Icon name="InformationCircleIcon" size={14} variant="outline" className="text-primary flex-shrink-0 mt-0.5" />
                <p className="text-xs font-caption text-muted-foreground leading-relaxed">
                  Compras até <span className="font-semibold text-foreground">{card.currentInvoice.closingDate}</span> entram nesta fatura. Após o fechamento, vão para a próxima.
                </p>
              </div>
              <InvoiceTransactionList
                transactions={card.currentInvoice.transactions}
                emptyMessage="Nenhuma transação na fatura atual"
              />
            </div>
          )}
        </div>

        {/* Next Invoice — stronger visual weight */}
        <div className="bg-muted/20">
          <button
            onClick={() => toggleSection('next')}
            onTouchStart={handleNextTouchStart}
            onTouchMove={handleNextTouchMove}
            onTouchEnd={handleNextTouchEnd}
            className="w-full flex items-center justify-between px-5 py-3.5 hover:bg-muted/40 transition-colors text-left group"
            aria-expanded={expandedSection === 'next'}
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-xl bg-muted flex items-center justify-center flex-shrink-0">
                <Icon name="ClockIcon" size={16} variant="outline" className="text-muted-foreground" />
              </div>
              <div>
                <p className="text-sm font-caption font-semibold text-foreground">Próxima Fatura</p>
                <p className="text-[11px] font-caption text-muted-foreground">
                  {card.nextInvoice.transactions.length} lançamentos · Vence {card.nextInvoice.dueDate}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="font-data text-xl font-bold text-foreground leading-none">
                  R$ {card.nextInvoice.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
                <p className="text-[10px] font-caption text-muted-foreground mt-0.5">fecha {card.nextInvoice.closingDate}</p>
              </div>
              {/* Chevron — min 44px tap area */}
              <div className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors hover:bg-muted/60 ${
                expandedSection === 'next' ? 'bg-muted-foreground/20 text-foreground' : 'bg-muted text-muted-foreground group-hover:bg-muted/80'
              }`}>
                <Icon
                  name={expandedSection === 'next' ? 'ChevronUpIcon' : 'ChevronDownIcon'}
                  size={14}
                  variant="outline"
                />
              </div>
            </div>
          </button>
          {/* Swipe hint dots — mobile only */}
          <div className="flex sm:hidden justify-center gap-1 pb-1 -mt-1">
            <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
            <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
            <span className="w-1 h-1 rounded-full bg-muted-foreground/30" />
          </div>
          {expandedSection === 'next' && (
            <div className="px-5 pb-4">
              <div className="bg-muted/50 border border-border rounded-xl p-3 mb-3 flex items-start gap-2">
                <Icon name="SparklesIcon" size={14} variant="outline" className="text-muted-foreground flex-shrink-0 mt-0.5" />
                <p className="text-xs font-caption text-muted-foreground leading-relaxed">
                  Compras realizadas após <span className="font-semibold text-foreground">{card.currentInvoice.closingDate}</span> aparecem aqui.
                </p>
              </div>
              <InvoiceTransactionList
                transactions={card.nextInvoice.transactions}
                emptyMessage="Nenhuma transação na próxima fatura"
              />
            </div>
          )}
        </div>
      </div>

      {/* ── Smart Assignment Block — simplified plain text ── */}
      <div className="mx-4 my-3 rounded-xl border border-border bg-muted/30 px-4 py-3">
        <div className="flex items-start gap-2">
          <Icon name="LightBulbIcon" size={14} variant="outline" className="text-primary flex-shrink-0 mt-0.5" />
          <p className="text-[11px] font-caption text-muted-foreground leading-relaxed">
            Compras realizadas antes do fechamento aparecem na <span className="font-semibold text-primary">fatura atual</span>. Após o fechamento, vão automaticamente para a <span className="font-semibold text-foreground">próxima fatura</span>.
          </p>
        </div>
      </div>

      {/* ── Actions — flex-wrap so buttons wrap on mobile ── */}
      <div className="px-4 pb-4 flex flex-wrap gap-2">
        <button
          onClick={() => onPayInvoice(card.id)}
          className="w-full sm:flex-1 flex items-center justify-center gap-2 bg-primary text-primary-foreground text-sm font-caption font-semibold rounded-xl px-4 py-2.5 hover:bg-primary/90 transition-all active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring min-h-[44px] shadow-sm"
        >
          <Icon name="BanknotesIcon" size={16} variant="outline" />
          Pagar Fatura
        </button>
        <button
          onClick={() => onAddTransaction(card.id)}
          className="flex-1 flex items-center justify-center gap-2 bg-muted text-foreground text-sm font-caption font-medium rounded-xl px-4 py-2.5 hover:bg-muted/80 transition-all active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring min-h-[44px] border border-border"
        >
          <Icon name="PlusIcon" size={16} variant="outline" />
          Lançamento
        </button>
        {onEdit && (
          <button
            onClick={() => onEdit(card.id)}
            className="flex items-center justify-center gap-2 bg-muted text-foreground text-sm font-caption font-medium rounded-xl px-3 py-2.5 hover:bg-muted/80 transition-all active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-ring min-h-[44px] border border-border"
            aria-label="Editar cartão"
          >
            <Icon name="PencilSquareIcon" size={16} variant="outline" />
          </button>
        )}
      </div>
    </div>
  );
}