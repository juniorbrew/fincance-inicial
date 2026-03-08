'use client';

import { useState, useEffect } from 'react';
import Icon from '@/components/ui/AppIcon';
import { Transaction } from './types';
import { categoryService, accountService, creditCardService } from '@/lib/services/financeService';
import type { Category, Account, CreditCard } from '@/lib/supabase/types';

interface TransactionModalProps {
  isOpen: boolean;
  transaction: Transaction | null;
  onClose: () => void;
  onSave: (transaction: Omit<Transaction, 'id'> & { id?: string }) => void;
  userId?: string;
}

const emptyForm = {
  description: '',
  amount: '',
  type: 'expense\' as \'income\' | \'expense\' | \'transfer',
  categoryId: '',
  categoryName: '',
  accountId: '',
  accountName: '',
  destinationAccountId: '',
  destinationAccountName: '',
  creditCardId: '',
  cardName: '',
  paymentMethod: 'account\' as \'account\' | \'credit_card',
  date: new Date().toISOString().split('T')[0],
  notes: '',
  recurring: false,
  recurringFrequency: 'monthly\' as \'monthly\' | \'weekly\' | \'yearly',
  // Installment fields
  isInstallment: false,
  installmentTotal: 2,
};

function validateField(
  field: string,
  value: string | boolean | number,
  form: typeof emptyForm
): string {
  switch (field) {
    case 'description':
      if (!String(value).trim()) return 'Descrição é obrigatória';
      if (String(value).trim().length < 2) return 'Descrição muito curta (mínimo 2 caracteres)';
      return '';
    case 'amount':
      if (!value || String(value) === '') return 'Valor é obrigatório';
      if (isNaN(Number(value))) return 'Valor deve ser um número';
      if (Number(value) <= 0) return 'Valor deve ser maior que zero';
      if (Number(value) > 999999999) return 'Valor muito alto';
      return '';
    case 'date':
      if (!value) return 'Data é obrigatória';
      return '';
    case 'accountId':
      if (form.type === 'transfer' && !value) return 'Selecione a conta de origem';
      return '';
    case 'destinationAccountId':
      if (form.type === 'transfer') {
        if (!value) return 'Selecione a conta de destino';
        if (value && form.accountId && value === form.accountId)
          return 'Conta de destino deve ser diferente da origem';
      }
      return '';
    case 'creditCardId':
      if (form.type === 'expense' && form.paymentMethod === 'credit_card' && !value)
        return 'Selecione o cartão de crédito';
      return '';
    default:
      return '';
  }
}

export default function TransactionModal({ isOpen, transaction, onClose, onSave, userId }: TransactionModalProps) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [categories, setCategories] = useState<Category[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [creditCards, setCreditCards] = useState<CreditCard[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [submitError, setSubmitError] = useState('');

  useEffect(() => {
    if (isOpen && userId) {
      setLoadingData(true);
      Promise.all([
        categoryService.getAll(userId),
        accountService.getAll(userId),
        creditCardService.getAll(userId),
      ]).then(([cats, accs, cards]) => {
        setCategories(cats);
        setAccounts(accs);
        setCreditCards(cards);
      }).finally(() => setLoadingData(false));
    }
  }, [isOpen, userId]);

  const filteredCategories = categories.filter(
    (c) => !c.transactionType || c.transactionType === form.type
  );

  useEffect(() => {
    if (transaction) {
      const hasCreditCard = !!transaction.creditCardId;
      setForm({
        description: transaction.description,
        amount: String(Math.abs(transaction.amount)),
        type: transaction.type,
        categoryId: '',
        categoryName: transaction.category,
        accountId: '',
        accountName: transaction.account,
        destinationAccountId: transaction.destinationAccountId || '',
        destinationAccountName: transaction.destinationAccountName || '',
        creditCardId: transaction.creditCardId || '',
        cardName: transaction.cardName || '',
        paymentMethod: hasCreditCard ? 'credit_card' : 'account',
        date: transaction.date,
        notes: transaction.notes || '',
        recurring: transaction.recurring || false,
        recurringFrequency: (transaction.recurringFrequency as 'monthly' | 'weekly' | 'yearly') || 'monthly',
        isInstallment: transaction.isInstallment || false,
        installmentTotal: transaction.installmentTotal || 2,
      });
    } else {
      setForm(emptyForm);
    }
    setErrors({});
    setTouched({});
  }, [transaction, isOpen]);

  // Match category by name when editing
  useEffect(() => {
    if (transaction && categories.length > 0) {
      const matchedCat = categories.find((c) => c.name === transaction.category);
      if (matchedCat) setForm((f) => ({ ...f, categoryId: matchedCat.id, categoryName: matchedCat.name }));
    }
  }, [categories, transaction]);

  // Match account by name when editing
  useEffect(() => {
    if (transaction && accounts.length > 0) {
      // Try matching by ID first (AI prefill passes accountId), then fall back to name
      const matchedAcc = accounts.find((a) => a.id === transaction.accountId) ||
        accounts.find((a) => a.name === transaction.account);
      if (matchedAcc) setForm((f) => ({ ...f, accountId: matchedAcc.id, accountName: matchedAcc.name }));
    }
  }, [accounts, transaction]);

  // Match credit card when editing
  useEffect(() => {
    if (transaction?.creditCardId && creditCards.length > 0) {
      const matchedCard = creditCards.find((c) => c.id === transaction.creditCardId);
      if (matchedCard) setForm((f) => ({ ...f, creditCardId: matchedCard.id, cardName: matchedCard.name }));
    }
  }, [creditCards, transaction]);

  // Reset category when type changes
  useEffect(() => {
    if (categories.length > 0) {
      const currentCatStillValid = filteredCategories.find((c) => c.id === form.categoryId);
      if (!currentCatStillValid) {
        const first = filteredCategories[0];
        setForm((f) => ({ ...f, categoryId: first?.id || '', categoryName: first?.name || '' }));
      }
    }
  }, [form.type, categories]);

  // Reset payment method when type changes away from expense
  useEffect(() => {
    if (form.type !== 'expense') {
      setForm((f) => ({ ...f, paymentMethod: 'account', creditCardId: '', cardName: '', isInstallment: false }));
    }
  }, [form.type]);

  // Reset installment when switching away from credit_card
  useEffect(() => {
    if (form.paymentMethod !== 'credit_card') {
      setForm((f) => ({ ...f, isInstallment: false }));
    }
  }, [form.paymentMethod]);

  // Re-validate dependent fields when accountId changes (for transfer same-account check)
  useEffect(() => {
    if (touched.destinationAccountId && form.type === 'transfer') {
      const err = validateField('destinationAccountId', form.destinationAccountId, form);
      setErrors((e) => ({ ...e, destinationAccountId: err }));
    }
  }, [form.accountId]);

  const handleChange = (field: string, value: string | boolean | number) => {
    const newForm = { ...form, [field]: value };
    setForm(newForm as typeof emptyForm);
    if (touched[field]) {
      const err = validateField(field, value, newForm as typeof emptyForm);
      setErrors((e) => ({ ...e, [field]: err }));
    }
  };

  const handleBlur = (field: string, value: string | boolean | number) => {
    setTouched((t) => ({ ...t, [field]: true }));
    const err = validateField(field, value, form);
    setErrors((e) => ({ ...e, [field]: err }));
  };

  const validate = () => {
    const fields = ['description', 'amount', 'date'];
    if (form.type === 'transfer') {
      fields.push('accountId', 'destinationAccountId');
    }
    if (form.type === 'expense' && form.paymentMethod === 'credit_card') {
      fields.push('creditCardId');
    }
    const newErrors: Record<string, string> = {};
    const newTouched: Record<string, boolean> = {};
    fields.forEach((f) => {
      newTouched[f] = true;
      const err = validateField(f, (form as Record<string, string | boolean | number>)[f] as string, form);
      if (err) newErrors[f] = err;
    });
    setTouched((t) => ({ ...t, ...newTouched }));
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    setSubmitError('');
    const selectedCat = categories.find((c) => c.id === form.categoryId);
    const selectedAcc = accounts.find((a) => a.id === form.accountId);
    const selectedDestAcc = accounts.find((a) => a.id === form.destinationAccountId);
    const selectedCard = creditCards.find((c) => c.id === form.creditCardId);

    const isCardExpense = form.type === 'expense' && form.paymentMethod === 'credit_card';

    // Calculate invoice_month for credit card purchases
    let invoiceMonth: string | undefined = undefined;
    if (isCardExpense && selectedCard && form.date) {
      const txDate = new Date(form.date + 'T12:00:00');
      const day = txDate.getDate();
      const closingDay = selectedCard.closingDay || 1;
      let year = txDate.getFullYear();
      let month = txDate.getMonth() + 1;
      if (day > closingDay) {
        month += 1;
        if (month > 12) { month = 1; year += 1; }
      }
      invoiceMonth = String(month).padStart(2, '0') + '/' + year;
    }

    // For installments: amount is the TOTAL value; service will divide per parcel
    const totalAmount = Number(form.amount);
    const parcelAmount = (isCardExpense && form.isInstallment && form.installmentTotal > 1)
      ? Math.round((totalAmount / form.installmentTotal) * 100) / 100
      : totalAmount;

    console.log('[TransactionModal] handleSubmit payload:', {
      type: form.type,
      paymentMethod: form.paymentMethod,
      isCardExpense,
      isInstallment: form.isInstallment,
      installmentTotal: form.installmentTotal,
      parcelAmount,
      totalAmount,
      accountId: isCardExpense ? undefined : (form.accountId || undefined),
      creditCardId: isCardExpense ? (form.creditCardId || undefined) : undefined,
      invoiceMonth,
    });

    try {
      onSave({
        id: transaction?.id,
        description: form.description.trim(),
        amount: totalAmount,
        type: form.type,
        category: selectedCat?.name || form.categoryName || 'Outros',
        account: isCardExpense ? (selectedCard?.name || form.cardName || '') : (selectedAcc?.name || form.accountName || ''),
        accountId: isCardExpense ? undefined : (form.accountId || undefined),
        destinationAccountId: form.type === 'transfer' ? (form.destinationAccountId || undefined) : undefined,
        destinationAccountName: form.type === 'transfer' ? (selectedDestAcc?.name || '') : undefined,
        creditCardId: isCardExpense ? (form.creditCardId || undefined) : undefined,
        cardName: isCardExpense ? (selectedCard?.name || form.cardName || undefined) : undefined,
        invoiceMonth: invoiceMonth,
        date: form.date,
        notes: form.notes.trim(),
        recurring: form.recurring,
        recurringFrequency: form.recurring ? form.recurringFrequency : undefined,
        isInstallment: isCardExpense ? form.isInstallment : false,
        installmentTotal: (isCardExpense && form.isInstallment) ? form.installmentTotal : undefined,
      });
    } catch (err: any) {
      console.error('[TransactionModal] onSave error:', err);
      setSubmitError(err?.message || 'Erro ao salvar transação.');
    }
  };

  if (!isOpen) return null;

  // Computed parcel amount for display
  const totalAmount = Number(form.amount) || 0;
  const parcelAmountDisplay = (form.isInstallment && form.installmentTotal > 1 && totalAmount > 0)
    ? Math.round((totalAmount / form.installmentTotal) * 100) / 100
    : totalAmount;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-foreground/40" onClick={onClose} aria-hidden="true" />
      <div className="relative w-full max-w-lg bg-card rounded-xl shadow-brand-xl border border-border overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <h2 className="font-heading font-semibold text-lg text-foreground">
            {transaction ? 'Editar Transação' : 'Nova Transação'}
          </h2>
          <button
            onClick={onClose}
            className="btn-icon"
            aria-label="Fechar modal"
          >
            <Icon name="XMarkIcon" size={20} variant="outline" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-4 max-h-[70vh] overflow-y-auto">
          {submitError && (
            <div className="flex items-start gap-2 bg-error/10 border border-error/20 text-error rounded-lg px-3 py-2.5 text-xs font-caption">
              <span className="mt-0.5">⚠</span>
              <span>{submitError}</span>
            </div>
          )}
          {/* Type */}
          <div>
            <label className="block text-xs font-caption text-muted-foreground mb-2">Tipo</label>
            <div className="flex gap-2">
              {(['income', 'expense', 'transfer'] as const).map(t => (
                <button
                  key={t}
                  onClick={() => setForm(f => ({ ...f, type: t }))}
                  className={`flex-1 py-2.5 rounded-lg text-sm font-caption font-medium border transition-all duration-[250ms] min-h-[44px] ${
                    form.type === t
                      ? t === 'income' ? 'bg-success/10 border-success/30 text-success'
                        : t === 'expense'? 'bg-error/10 border-error/30 text-error' : 'bg-primary/10 border-primary/30 text-primary' :'border-border text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {t === 'income' ? 'Receita' : t === 'expense' ? 'Despesa' : 'Transferência'}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-caption text-muted-foreground mb-1.5">Descrição *</label>
            <input
              type="text"
              value={form.description}
              onChange={e => handleChange('description', e.target.value)}
              onBlur={e => handleBlur('description', e.target.value)}
              placeholder="Ex: Supermercado Extra"
              className={errors.description ? 'input-field-error' : 'input-field'}
            />
            {errors.description && <p className="text-xs text-error mt-1">{errors.description}</p>}
          </div>

          {/* Amount + Date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-caption text-muted-foreground mb-1.5">Valor (R$) *</label>
              <input
                type="number"
                value={form.amount}
                onChange={e => handleChange('amount', e.target.value)}
                onBlur={e => handleBlur('amount', e.target.value)}
                placeholder="0,00"
                min="0"
                step="0.01"
                className={errors.amount ? 'input-field-error' : 'input-field'}
              />
              {errors.amount && <p className="text-xs text-error mt-1">{errors.amount}</p>}
            </div>
            <div>
              <label className="block text-xs font-caption text-muted-foreground mb-1.5">Data *</label>
              <input
                type="date"
                value={form.date}
                onChange={e => handleChange('date', e.target.value)}
                onBlur={e => handleBlur('date', e.target.value)}
                className={errors.date ? 'input-field-error' : 'input-field'}
              />
              {errors.date && <p className="text-xs text-error mt-1">{errors.date}</p>}
            </div>
          </div>

          {/* Category (not for transfers) */}
          {form.type !== 'transfer' && (
            <div>
              <label className="block text-xs font-caption text-muted-foreground mb-1.5">Categoria</label>
              {loadingData ? (
                <div className="w-full px-3 py-2.5 bg-muted border border-border rounded-lg text-sm text-muted-foreground">Carregando...</div>
              ) : (
                <select
                  value={form.categoryId}
                  onChange={e => {
                    const cat = categories.find((c) => c.id === e.target.value);
                    setForm(f => ({ ...f, categoryId: e.target.value, categoryName: cat?.name || '' }));
                  }}
                  className="input-field"
                >
                  <option value="">Sem categoria</option>
                  {filteredCategories.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Expense: payment method selector (account or credit card) */}
          {form.type === 'expense' && (
            <div>
              <label className="block text-xs font-caption text-muted-foreground mb-1.5">Forma de pagamento</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setForm(f => ({ ...f, paymentMethod: 'account', creditCardId: '', cardName: '' }))}
                  className={`flex-1 py-2 rounded-lg text-sm font-caption border transition-all duration-[250ms] min-h-[40px] ${
                    form.paymentMethod === 'account' ?'bg-primary/10 border-primary/30 text-primary' :'border-border text-muted-foreground hover:bg-muted'
                  }`}
                >
                  Conta
                </button>
                <button
                  type="button"
                  onClick={() => setForm(f => ({ ...f, paymentMethod: 'credit_card', accountId: '', accountName: '' }))}
                  className={`flex-1 py-2 rounded-lg text-sm font-caption border transition-all duration-[250ms] min-h-[40px] ${
                    form.paymentMethod === 'credit_card' ?'bg-primary/10 border-primary/30 text-primary' :'border-border text-muted-foreground hover:bg-muted'
                  }`}
                >
                  Cartão de Crédito
                </button>
              </div>
            </div>
          )}

          {/* Expense via account */}
          {form.type === 'expense' && form.paymentMethod === 'account' && (
            <div>
              <label className="block text-xs font-caption text-muted-foreground mb-1.5">Conta</label>
              {loadingData ? (
                <div className="w-full px-3 py-2.5 bg-muted border border-border rounded-lg text-sm text-muted-foreground">Carregando...</div>
              ) : (
                <select
                  value={form.accountId}
                  onChange={e => {
                    const acc = accounts.find((a) => a.id === e.target.value);
                    setForm(f => ({ ...f, accountId: e.target.value, accountName: acc?.name || '' }));
                  }}
                  className="input-field"
                >
                  <option value="">Sem conta</option>
                  {accounts.map(a => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Expense via credit card */}
          {form.type === 'expense' && form.paymentMethod === 'credit_card' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-caption text-muted-foreground mb-1.5">Cartão de Crédito *</label>
                {loadingData ? (
                  <div className="w-full px-3 py-2.5 bg-muted border border-border rounded-lg text-sm text-muted-foreground">Carregando...</div>
                ) : creditCards.length === 0 ? (
                  <div className="w-full px-3 py-2.5 bg-muted border border-border rounded-lg text-sm text-muted-foreground">
                    Nenhum cartão cadastrado
                  </div>
                ) : (
                  <select
                    value={form.creditCardId}
                    onChange={e => {
                      const card = creditCards.find((c) => c.id === e.target.value);
                      handleChange('creditCardId', e.target.value);
                      setForm(f => ({ ...f, creditCardId: e.target.value, cardName: card?.name || '' }));
                    }}
                    onBlur={e => handleBlur('creditCardId', e.target.value)}
                    className={errors.creditCardId ? 'input-field-error' : 'input-field'}
                  >
                    <option value="">Selecione o cartão</option>
                    {creditCards.map(c => (
                      <option key={c.id} value={c.id}>{c.name} •••• {c.lastFour}</option>
                    ))}
                  </select>
                )}
                {errors.creditCardId && <p className="text-xs text-error mt-1">{errors.creditCardId}</p>}
              </div>

              {/* Installment toggle */}
              <div className="bg-muted/50 border border-border rounded-lg p-3 space-y-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <div className="relative">
                    <input
                      type="checkbox"
                      checked={form.isInstallment}
                      onChange={e => setForm(f => ({ ...f, isInstallment: e.target.checked }))}
                      className="sr-only"
                    />
                    <div className={`toggle-field ${form.isInstallment ? 'bg-primary border-primary/40' : 'bg-muted-foreground/30'}`}>
                      <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-[250ms] ${form.isInstallment ? 'translate-x-5' : 'translate-x-1'}`} />
                    </div>
                  </div>
                  <span className="text-sm font-caption text-foreground">Compra parcelada</span>
                </label>

                {form.isInstallment && (
                  <div className="space-y-2">
                    <div>
                      <label className="block text-xs font-caption text-muted-foreground mb-1.5">Número de parcelas</label>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setForm(f => ({ ...f, installmentTotal: Math.max(2, f.installmentTotal - 1) }))}
                          className="w-8 h-8 rounded-lg border border-border bg-card flex items-center justify-center text-foreground hover:bg-muted transition-colors"
                        >
                          <Icon name="MinusIcon" size={14} variant="outline" />
                        </button>
                        <input
                          type="number"
                          min={2}
                          max={48}
                          value={form.installmentTotal}
                          onChange={e => setForm(f => ({ ...f, installmentTotal: Math.max(2, Math.min(48, parseInt(e.target.value) || 2)) }))}
                          className="w-16 text-center input-field px-2 py-1.5"
                        />
                        <button
                          type="button"
                          onClick={() => setForm(f => ({ ...f, installmentTotal: Math.min(48, f.installmentTotal + 1) }))}
                          className="w-8 h-8 rounded-lg border border-border bg-card flex items-center justify-center text-foreground hover:bg-muted transition-colors"
                        >
                          <Icon name="PlusIcon" size={14} variant="outline" />
                        </button>
                        <span className="text-sm font-caption text-muted-foreground">vezes</span>
                      </div>
                    </div>
                    {totalAmount > 0 && (
                      <div className="grid grid-cols-2 gap-2 pt-1">
                        <div className="bg-card border border-border rounded-lg px-3 py-2">
                          <p className="text-[10px] font-caption text-muted-foreground">Valor total</p>
                          <p className="text-sm font-data font-semibold text-foreground">
                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(totalAmount)}
                          </p>
                        </div>
                        <div className="bg-primary/5 border border-primary/20 rounded-lg px-3 py-2">
                          <p className="text-[10px] font-caption text-muted-foreground">Valor por parcela</p>
                          <p className="text-sm font-data font-semibold text-primary">
                            {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(parcelAmountDisplay)}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Income: account selector */}
          {form.type === 'income' && (
            <div>
              <label className="block text-xs font-caption text-muted-foreground mb-1.5">Conta de destino</label>
              {loadingData ? (
                <div className="w-full px-3 py-2.5 bg-muted border border-border rounded-lg text-sm text-muted-foreground">Carregando...</div>
              ) : (
                <select
                  value={form.accountId}
                  onChange={e => {
                    const acc = accounts.find((a) => a.id === e.target.value);
                    setForm(f => ({ ...f, accountId: e.target.value, accountName: acc?.name || '' }));
                  }}
                  className="input-field"
                >
                  <option value="">Sem conta</option>
                  {accounts.map(a => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              )}
            </div>
          )}

          {/* Transfer: origin + destination accounts */}
          {form.type === 'transfer' && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-caption text-muted-foreground mb-1.5">Conta de origem *</label>
                {loadingData ? (
                  <div className="w-full px-3 py-2.5 bg-muted border border-border rounded-lg text-sm text-muted-foreground">Carregando...</div>
                ) : (
                  <select
                    value={form.accountId}
                    onChange={e => {
                      const acc = accounts.find((a) => a.id === e.target.value);
                      handleChange('accountId', e.target.value);
                      setForm(f => ({ ...f, accountId: e.target.value, accountName: acc?.name || '' }));
                    }}
                    onBlur={e => handleBlur('accountId', e.target.value)}
                    className={errors.accountId ? 'input-field-error' : 'input-field'}
                  >
                    <option value="">Selecione a conta de origem</option>
                    {accounts.map(a => (
                      <option key={a.id} value={a.id}>{a.name}</option>
                    ))}
                  </select>
                )}
                {errors.accountId && <p className="text-xs text-error mt-1">{errors.accountId}</p>}
              </div>
              <div>
                <label className="block text-xs font-caption text-muted-foreground mb-1.5">Conta de destino *</label>
                {loadingData ? (
                  <div className="w-full px-3 py-2.5 bg-muted border border-border rounded-lg text-sm text-muted-foreground">Carregando...</div>
                ) : (
                  <select
                    value={form.destinationAccountId}
                    onChange={e => {
                      const acc = accounts.find((a) => a.id === e.target.value);
                      handleChange('destinationAccountId', e.target.value);
                      setForm(f => ({ ...f, destinationAccountId: e.target.value, destinationAccountName: acc?.name || '' }));
                    }}
                    onBlur={e => handleBlur('destinationAccountId', e.target.value)}
                    className={errors.destinationAccountId ? 'input-field-error' : 'input-field'}
                  >
                    <option value="">Selecione a conta de destino</option>
                    {accounts
                      .filter(a => a.id !== form.accountId)
                      .map(a => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                      ))}
                  </select>
                )}
                {errors.destinationAccountId && <p className="text-xs text-error mt-1">{errors.destinationAccountId}</p>}
              </div>
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="block text-xs font-caption text-muted-foreground mb-1.5">Observações</label>
            <textarea
              value={form.notes}
              onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
              placeholder="Notas adicionais..."
              rows={2}
              className="input-field resize-none"
            />
          </div>

          {/* Recurring */}
          <div className="space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <div className="relative">
                <input
                  type="checkbox"
                  checked={form.recurring}
                  onChange={e => setForm(f => ({ ...f, recurring: e.target.checked }))}
                  className="sr-only"
                />
                <div className={`toggle-field ${form.recurring ? 'bg-primary border-primary/40' : 'bg-muted-foreground/30'}`}>
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform duration-[250ms] ${form.recurring ? 'translate-x-5' : 'translate-x-1'}`} />
                </div>
              </div>
              <span className="text-sm font-caption text-foreground">Transação recorrente</span>
            </label>

            {/* Frequency selector — only shown when recurring is enabled */}
            {form.recurring && (
              <div>
                <label className="block text-xs font-caption text-muted-foreground mb-1.5">Frequência</label>
                <div className="flex gap-2">
                  {(['monthly', 'weekly', 'yearly'] as const).map(freq => (
                    <button
                      key={freq}
                      type="button"
                      onClick={() => setForm(f => ({ ...f, recurringFrequency: freq }))}
                      className={`flex-1 py-2 rounded-lg text-xs font-caption border transition-all duration-[250ms] min-h-[36px] ${
                        form.recurringFrequency === freq
                          ? 'bg-primary/10 border-primary/30 text-primary' :'border-border text-muted-foreground hover:bg-muted'
                      }`}
                    >
                      {freq === 'monthly' ? 'Mensal' : freq === 'weekly' ? 'Semanal' : 'Anual'}
                    </button>
                  ))}
                </div>
                <p className="text-xs font-caption text-muted-foreground mt-1.5">
                  {form.recurringFrequency === 'monthly' ?'Lançamentos gerados automaticamente todo mês na mesma data'
                    : form.recurringFrequency === 'weekly' ?'Lançamentos gerados automaticamente toda semana' :'Lançamentos gerados automaticamente todo ano na mesma data'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex gap-3 px-6 py-4 border-t border-border">
          <button
            onClick={onClose}
            className="btn-secondary flex-1"
          >
            Cancelar
          </button>
          <button
            onClick={handleSubmit}
            className="btn-primary flex-1"
          >
            {transaction ? 'Salvar Alterações' : (form.isInstallment ? `Parcelar em ${form.installmentTotal}x` : 'Adicionar Transação')}
          </button>
        </div>
      </div>
    </div>
  );
}