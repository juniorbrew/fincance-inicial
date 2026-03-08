'use client';

import { useState, useEffect } from 'react';
import Icon from '@/components/ui/AppIcon';
import { CreditCard } from './CreditCardPanel';
import type { Account } from '@/lib/supabase/types';

interface PayInvoiceModalProps {
  isOpen: boolean;
  card: CreditCard | null;
  accounts: Account[];
  invoiceMonth?: string;
  onClose: () => void;
  onConfirm: (cardId: string, amount: number, accountId: string) => Promise<void>;
}

export default function PayInvoiceModal({
  isOpen,
  card,
  accounts,
  invoiceMonth,
  onClose,
  onConfirm,
}: PayInvoiceModalProps) {
  const [paymentType, setPaymentType] = useState<'full' | 'minimum' | 'custom'>('full');
  const [customAmount, setCustomAmount] = useState('');
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  // Pre-select first account when modal opens
  useEffect(() => {
    if (isOpen && accounts.length > 0 && !selectedAccountId) {
      setSelectedAccountId(accounts[0].id);
    }
  }, [isOpen, accounts, selectedAccountId]);

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setPaymentType('full');
      setCustomAmount('');
      setSelectedAccountId('');
      setError('');
      setSuccess(false);
    }
  }, [isOpen]);

  if (!isOpen || !card) return null;

  const minimumPayment = Math.max(card.currentInvoice.total * 0.15, 0);
  const today = new Date().toLocaleDateString('pt-BR');

  const getAmount = () => {
    if (paymentType === 'full') return card.currentInvoice.total;
    if (paymentType === 'minimum') return minimumPayment;
    return Number(customAmount) || 0;
  };

  const selectedAccount = accounts.find((a) => a.id === selectedAccountId);
  const amount = getAmount();
  const hasInsufficientBalance = selectedAccount ? selectedAccount.balance < amount : false;
  const hasNoInvoice = card.currentInvoice.total <= 0;

  const handleConfirm = async () => {
    setError('');
    if (hasNoInvoice) {
      setError('Não há fatura pendente para este cartão.');
      return;
    }
    if (amount <= 0) {
      setError('Informe um valor válido.');
      return;
    }
    if (!selectedAccountId) {
      setError('Selecione uma conta para pagamento.');
      return;
    }
    if (hasInsufficientBalance) {
      setError('Saldo insuficiente na conta selecionada.');
      return;
    }
    setLoading(true);
    try {
      await onConfirm(card.id, amount, selectedAccountId);
      setSuccess(true);
      setTimeout(() => {
        onClose();
      }, 1800);
    } catch (err: any) {
      setError(err?.message || 'Erro ao registrar pagamento.');
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (loading) return;
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Pagar fatura"
    >
      <div className="absolute inset-0 bg-foreground/40" onClick={handleClose} aria-hidden="true" />
      <div className="relative bg-card rounded-xl shadow-brand-xl border border-border w-full max-w-sm overflow-hidden">
        {success ? (
          <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
            <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mb-4">
              <Icon name="CheckCircleIcon" size={36} variant="outline" className="text-success" />
            </div>
            <h3 className="font-heading font-semibold text-xl text-foreground mb-2">Pagamento Registrado!</h3>
            <p className="text-sm font-caption text-muted-foreground">
              R$ {getAmount().toLocaleString('pt-BR', { minimumFractionDigits: 2 })} debitado de{' '}
              {selectedAccount?.name || 'conta selecionada'}
            </p>
            <p className="text-xs font-caption text-muted-foreground mt-1">
              Fatura {invoiceMonth || card.currentInvoice.dueDate} liquidada com sucesso
            </p>
          </div>
        ) : (
          <>
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-border">
              <h2 className="font-heading font-semibold text-lg text-foreground">Pagar Fatura</h2>
              <button
                onClick={handleClose}
                disabled={loading}
                className="btn-icon disabled:opacity-50"
                aria-label="Fechar"
              >
                <Icon name="XMarkIcon" size={20} variant="outline" />
              </button>
            </div>

            <div className="px-6 py-5 space-y-4">
              {/* Card + Invoice summary */}
              <div className="bg-muted rounded-lg p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-caption text-muted-foreground font-medium">{card.name}</p>
                  {invoiceMonth && (
                    <span className="text-xs font-caption text-muted-foreground bg-background px-2 py-0.5 rounded-full border border-border">
                      Fatura {invoiceMonth}
                    </span>
                  )}
                </div>
                <p className="font-data text-2xl font-bold text-foreground">
                  R$ {card.currentInvoice.total.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </p>
                <div className="flex items-center gap-4 text-xs font-caption text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Icon name="CalendarIcon" size={12} variant="outline" />
                    Vence {card.currentInvoice.dueDate}
                  </span>
                  <span className="flex items-center gap-1">
                    <Icon name="ClockIcon" size={12} variant="outline" />
                    Pagamento: {today}
                  </span>
                </div>
                {hasNoInvoice && (
                  <p className="text-xs font-caption text-success flex items-center gap-1">
                    <Icon name="CheckCircleIcon" size={12} variant="outline" />
                    Fatura já liquidada ou sem lançamentos pendentes
                  </p>
                )}
              </div>

              {/* Payment type selector */}
              {!hasNoInvoice && (
                <div className="space-y-2">
                  {([
                    { value: 'full', label: 'Pagamento total', amount: card.currentInvoice.total },
                    { value: 'minimum', label: 'Pagamento mínimo (15%)', amount: minimumPayment },
                    { value: 'custom', label: 'Outro valor', amount: null },
                  ] as const).map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setPaymentType(opt.value)}
                      className={`w-full flex items-center justify-between px-4 py-3 rounded-lg border transition-all text-left ${
                        paymentType === opt.value
                          ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                            paymentType === opt.value ? 'border-primary' : 'border-muted-foreground'
                          }`}
                        >
                          {paymentType === opt.value && (
                            <div className="w-2 h-2 rounded-full bg-primary" />
                          )}
                        </div>
                        <span className="text-sm font-caption text-foreground">{opt.label}</span>
                      </div>
                      {opt.amount !== null && (
                        <span className="font-data text-sm font-semibold text-foreground">
                          R$ {opt.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}

              {/* Custom amount input */}
              {paymentType === 'custom' && !hasNoInvoice && (
                <div>
                  <label className="block text-xs font-caption font-medium text-foreground mb-1">
                    Valor (R$)
                  </label>
                  <input
                    type="number"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    placeholder="0,00"
                    className="w-full bg-muted text-foreground placeholder:text-muted-foreground text-sm font-data rounded-lg px-3 py-2.5 border border-border focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                  />
                </div>
              )}

              {/* Account selector */}
              <div>
                <label className="block text-xs font-caption font-medium text-foreground mb-1">
                  Conta de pagamento
                </label>
                {accounts.length === 0 ? (
                  <p className="text-xs text-error font-caption">
                    Nenhuma conta disponível. Cadastre uma conta primeiro.
                  </p>
                ) : (
                  <select
                    value={selectedAccountId}
                    onChange={(e) => setSelectedAccountId(e.target.value)}
                    className="w-full bg-muted text-foreground text-sm font-caption rounded-lg px-3 py-2.5 border border-border focus:outline-none focus:ring-2 focus:ring-ring transition-all"
                  >
                    {accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} — R${' '}
                        {acc.balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </option>
                    ))}
                  </select>
                )}
                {selectedAccount && (
                  <p
                    className={`text-xs font-caption mt-1 ${
                      hasInsufficientBalance ? 'text-error' : 'text-muted-foreground'
                    }`}
                  >
                    {hasInsufficientBalance
                      ? `Saldo insuficiente (R$ ${
                          selectedAccount.balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })
                        } disponível)`
                      : `Saldo disponível: R$ ${
                          selectedAccount.balance.toLocaleString('pt-BR', { minimumFractionDigits: 2 })
                        }`}
                  </p>
                )}
              </div>

              {/* Error message */}
              {error && (
                <div className="flex items-center gap-2 bg-error/10 border border-error/20 text-error rounded-lg px-3 py-2 text-xs font-caption">
                  <Icon name="ExclamationCircleIcon" size={14} variant="outline" />
                  {error}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3 pt-1">
                <button
                  onClick={handleClose}
                  disabled={loading}
                  className="btn-secondary flex-1 disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleConfirm}
                  disabled={
                    loading ||
                    hasNoInvoice ||
                    accounts.length === 0 ||
                    !selectedAccountId ||
                    hasInsufficientBalance ||
                    (paymentType === 'custom' && (!customAmount || Number(customAmount) <= 0))
                  }
                  className="btn-primary flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading && (
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  )}
                  {loading ? 'Processando...' : hasNoInvoice ? 'Sem fatura pendente' : 'Confirmar Pagamento'}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}