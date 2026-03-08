'use client';

import { useState, useRef, useEffect } from 'react';
import Icon from '@/components/ui/AppIcon';
import type { Transaction } from '@/app/transactions-management/components/types';

export interface RecentTransactionPattern {
  description: string;
  category: string;
  type: string;
  accountId?: string;
  accountName?: string;
  amount: number;
}

interface AITransactionAssistantProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Omit<Transaction, 'id'> & { id?: string }) => Promise<void>;
  onSwitchToManual: (draft?: Partial<Omit<Transaction, 'id'>>) => void;
  userId?: string;
  accounts?: Array<{ id: string; name: string }>;
  categories?: string[];
  /** Top 3 categories most used by the user (last 90 days) */
  topCategories?: string[];
  /** Most frequently used accounts */
  frequentAccounts?: Array<{ id: string; name: string }>;
  /** Last 5 distinct transaction patterns */
  recentTransactions?: RecentTransactionPattern[];
  /** True while topCategories/frequentAccounts/recentTransactions are being fetched */
  isContextLoading?: boolean;
  /** Credit cards available for card purchases */
  creditCards?: Array<{ id: string; name: string; closingDay?: number }>;
  /** Pre-filled text from dashboard input — triggers auto-parse on open */
  initialText?: string;
}

type DraftTransaction = Partial<Omit<Transaction, 'id'>> & {
  type: 'income' | 'expense' | 'transfer';
  amount: number;
  description: string;
  date: string;
  _fromHistory?: boolean;
};

// ─── Smart parser ─────────────────────────────────────────────────────────────

function parseTransactionFromText(
  text: string,
  topCategories: string[] = [],
  recentPatterns: RecentTransactionPattern[] = []
): DraftTransaction {
  const lower = text.toLowerCase();
  const today = new Date().toISOString().split('T')[0];

  // ── Detect type ──
  let type: 'income' | 'expense' | 'transfer' = 'expense';
  if (
    lower.includes('recebi') ||
    lower.includes('receita') ||
    lower.includes('salário') ||
    lower.includes('salario') ||
    lower.includes('entrada') ||
    lower.includes('ganho') ||
    lower.includes('pagamento recebido')
  ) {
    type = 'income';
  } else if (
    lower.includes('transferi') ||
    lower.includes('transferência') ||
    lower.includes('transferencia')
  ) {
    type = 'transfer';
  }

  // ── Extract amount ──
  let amount = 0;
  const amountMatch = text.match(/R\$\s?([\d.,]+)|([\d]+[.,][\d]{2})|([\d]+)\s*reais/i);
  if (amountMatch) {
    const raw = (amountMatch[1] || amountMatch[2] || amountMatch[3] || '0')
      .replace(/\./g, '')
      .replace(',', '.');
    amount = parseFloat(raw) || 0;
  }

  // ── Clean description ──
  let description = text.trim()
    .replace(/R\$\s?[\d.,]+/gi, '')
    .replace(/[\d]+[.,][\d]{2}/g, '')
    .replace(/[\d]+\s*reais/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!description) description = text.trim();
  description = description.charAt(0).toUpperCase() + description.slice(1);

  // ── Category inference — priority order ──
  let category = '';
  let _fromHistory = false;

  const inputWords = lower.split(/\s+/).filter((w) => w.length > 3);
  for (const pattern of recentPatterns) {
    const patternLower = pattern.description.toLowerCase();
    const overlap = inputWords.filter((w) => patternLower.includes(w)).length;
    if (overlap >= 1 && inputWords.length > 0) {
      category = pattern.category;
      _fromHistory = true;
      break;
    }
  }

  if (!category) {
    const keywordMap: Record<string, string[]> = {
      Alimentação: ['mercado', 'supermercado', 'restaurante', 'lanche', 'comida', 'ifood', 'delivery', 'padaria', 'açougue'],
      Transporte: ['uber', 'ônibus', 'onibus', 'gasolina', 'combustível', 'combustivel', 'transporte', 'metrô', 'metro', '99', 'taxi', 'estacionamento'],
      Moradia: ['aluguel', 'condomínio', 'condominio', 'luz', 'água', 'agua', 'internet', 'moradia', 'iptu', 'gás', 'gas'],
      Saúde: ['farmácia', 'farmacia', 'médico', 'medico', 'saúde', 'saude', 'hospital', 'remédio', 'remedio', 'plano de saúde', 'dentista'],
      Lazer: ['netflix', 'cinema', 'lazer', 'show', 'jogo', 'spotify', 'disney', 'amazon prime', 'teatro', 'viagem'],
      Educação: ['escola', 'faculdade', 'curso', 'livro', 'educação', 'educacao', 'mensalidade', 'material escolar'],
      Vestuário: ['roupa', 'calçado', 'calcado', 'vestuário', 'vestuario', 'loja', 'shopping'],
      Tecnologia: ['celular', 'computador', 'notebook', 'tecnologia', 'software', 'aplicativo', 'assinatura'],
      Salário: ['salário', 'salario', 'pagamento'],
      Freelance: ['freelance', 'serviço', 'servico', 'projeto', 'consultoria'],
      Investimentos: ['investimento', 'ação', 'acao', 'fundo', 'tesouro', 'cdb', 'dividendo'],
    };

    const orderedCategories = [
      ...topCategories,
      ...Object.keys(keywordMap).filter((k) => !topCategories.includes(k)),
    ];

    for (const cat of orderedCategories) {
      const keywords = keywordMap[cat];
      if (!keywords) continue;
      if (keywords.some((kw) => lower.includes(kw))) {
        category = cat;
        break;
      }
    }
  }

  if (!category) {
    if (type === 'income') {
      category = topCategories.find((c) => ['Salário', 'Freelance', 'Receita'].includes(c)) || 'Salário';
    } else {
      category = topCategories[0] || 'Outros';
    }
  }

  return { type, amount, description, date: today, category, notes: '', recurring: false, _fromHistory };
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function AITransactionAssistant({
  isOpen,
  onClose,
  onSave: _onSave,
  onSwitchToManual,
  accounts = [],
  categories: _categories = [],
  topCategories = [],
  frequentAccounts = [],
  recentTransactions = [],
  isContextLoading = false,
  creditCards: _creditCards = [],
  initialText,
}: AITransactionAssistantProps) {
  const [inputText, setInputText] = useState('');
  const [parsing, setParsing] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (isOpen) {
      if (initialText && initialText.trim()) {
        // Pre-fill from dashboard input and auto-parse immediately
        const text = initialText.trim();
        setInputText(text);
        setParsing(true);
        setTimeout(() => {
          const parsed = parseTransactionFromText(text, topCategories, recentTransactions);
          const defaultAccountId =
            frequentAccounts.length > 0 ? frequentAccounts[0].id : accounts[0]?.id;
          const finalDraft: DraftTransaction = { ...parsed, accountId: defaultAccountId };
          setParsing(false);
          if (process.env.NODE_ENV === 'development') {
            console.group('[AITransactionAssistant] auto-parsed from dashboard initialText');
            console.log('initialText:', text);
            console.log('parsed draft:', finalDraft);
            console.groupEnd();
          }
          // Hand off to TransactionModal immediately
          onSwitchToManual(finalDraft);
        }, 400);
      } else {
        // Normal open — reset to input step
        setInputText('');
        setTimeout(() => textareaRef.current?.focus(), 100);
      }
    }
  }, [isOpen, initialText]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleParse = () => {
    if (!inputText.trim()) return;
    setParsing(true);
    setTimeout(() => {
      const parsed = parseTransactionFromText(inputText, topCategories, recentTransactions);
      const defaultAccountId =
        frequentAccounts.length > 0 ? frequentAccounts[0].id : accounts[0]?.id;
      const finalDraft: DraftTransaction = { ...parsed, accountId: defaultAccountId };
      setParsing(false);

      if (process.env.NODE_ENV === 'development') {
        console.group('[AITransactionAssistant] draft initialized from text input');
        console.log('inputText:', inputText);
        console.log('topCategories used in parse:', topCategories);
        console.log('recentPatterns used in parse:', recentTransactions);
        console.log('parsed draft:', finalDraft);
        console.log('accountId pre-filled:', defaultAccountId);
        console.groupEnd();
      }

      // Hand off to TransactionModal — it handles all review/edit/save logic
      onSwitchToManual(finalDraft);
    }, 600);
  };

  const handleChipClick = (pattern: RecentTransactionPattern) => {
    const today = new Date().toISOString().split('T')[0];
    const defaultAccountId =
      pattern.accountId ||
      (frequentAccounts.length > 0 ? frequentAccounts[0].id : accounts[0]?.id);

    const draft: DraftTransaction = {
      type: pattern.type as 'income' | 'expense' | 'transfer',
      amount: pattern.amount,
      description: pattern.description,
      date: today,
      category: pattern.category,
      notes: '',
      recurring: false,
      accountId: defaultAccountId,
      _fromHistory: true,
    };

    // Hand off to TransactionModal immediately
    onSwitchToManual(draft);
  };

  const chipPatterns: RecentTransactionPattern[] =
    recentTransactions.length > 0
      ? recentTransactions
      : [
          { description: 'Mercado', category: 'Alimentação', type: 'expense', amount: 85 },
          { description: 'Salário', category: 'Salário', type: 'income', amount: 3500 },
          { description: 'Uber', category: 'Transporte', type: 'expense', amount: 22.5 },
          { description: 'Aluguel', category: 'Moradia', type: 'expense', amount: 1200 },
        ];

  if (!isOpen) return null;

  // If auto-parsing from initialText, show a brief loading overlay
  if (initialText && initialText.trim() && parsing) {
    return (
      <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-foreground/40" aria-hidden="true" />
        <div className="relative bg-card rounded-2xl shadow-brand-xl border border-border w-full max-w-md p-8 flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center">
            <Icon name="SparklesIcon" size={24} variant="outline" className="text-primary" />
          </div>
          <div className="text-center">
            <p className="font-heading font-semibold text-base text-foreground">Analisando com IA...</p>
            <p className="text-xs font-caption text-muted-foreground mt-1">Preparando o formulário com os dados detectados</p>
          </div>
          <svg className="animate-spin h-5 w-5 text-primary" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-foreground/40" onClick={onClose} aria-hidden="true" />
      <div className="relative bg-card rounded-2xl shadow-brand-xl border border-border w-full max-w-md flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center gap-3 px-5 py-4 border-b border-border">
          <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
            <Icon name="SparklesIcon" size={18} variant="outline" className="text-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <h2 className="font-heading font-semibold text-base text-foreground leading-tight">Lançar com IA</h2>
            <p className="text-xs font-caption text-muted-foreground">
              Descreva a transação em linguagem natural
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-all"
            aria-label="Fechar"
          >
            <Icon name="XMarkIcon" size={18} variant="outline" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-4 overflow-y-auto max-h-[60vh]">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-caption font-medium text-foreground">
              Descreva a transação
            </label>
            <textarea
              ref={textareaRef}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleParse();
                }
              }}
              placeholder={`Ex: Paguei R$ 45,90 no mercado hoje\nEx: Recebi salário de R$ 3.500\nEx: Uber R$ 18 para o trabalho`}
              rows={4}
              className="w-full resize-none bg-muted text-foreground placeholder:text-muted-foreground text-sm font-body rounded-xl px-4 py-3 border border-border focus:outline-none focus:ring-2 focus:ring-ring transition-all"
            />
            <p className="text-xs font-caption text-muted-foreground">Pressione Enter para analisar · Shift+Enter para nova linha</p>
          </div>

          {/* Chips — real recent transactions or static fallback */}
          <div className="flex flex-col gap-2">
            {isContextLoading ? (
              <div className="flex items-center gap-2 py-2">
                <svg className="animate-spin h-3.5 w-3.5 text-primary flex-shrink-0" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                <p className="text-xs font-caption text-muted-foreground">Carregando sugestões personalizadas...</p>
              </div>
            ) : (
              <>
                <p className="text-xs font-caption text-muted-foreground">
                  {recentTransactions.length > 0 ? 'Suas transações recentes:' : 'Exemplos:'}
                </p>
                {recentTransactions.length === 0 && (
                  <p className="text-xs font-caption text-muted-foreground/70 italic">
                    Ainda não há transações suficientes para sugestões personalizadas.
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  {chipPatterns.map((pattern, idx) => {
                    const isReal = recentTransactions.length > 0;
                    const typeColor =
                      pattern.type === 'income' ? 'text-success bg-success/10 hover:bg-success/20'
                        : pattern.type === 'transfer' ? 'text-primary bg-primary/10 hover:bg-primary/20' : 'text-error bg-error/10 hover:bg-error/20';
                    const amountStr = pattern.amount > 0
                      ? ` R$ ${pattern.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                      : '';
                    const rawLabel = `${pattern.description}${amountStr}`;
                    const label = rawLabel.length > 30 ? rawLabel.slice(0, 30) + '\u2026' : rawLabel;
                    return (
                      <button
                        key={idx}
                        onClick={() => handleChipClick(pattern)}
                        title={`${pattern.description} \u2014 R$ ${pattern.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} (${pattern.category})${isReal ? ' \u2014 do seu hist\u00f3rico' : ''}`}
                        className={`text-xs font-caption px-3 py-1.5 rounded-full transition-all ${typeColor}`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Top categories hint */}
          {topCategories.length > 0 && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-muted/60 border border-border">
              <Icon name="ChartPieIcon" size={13} variant="outline" className="text-muted-foreground flex-shrink-0" />
              <p className="text-xs font-caption text-muted-foreground">
                Suas categorias mais usadas: <span className="text-foreground font-medium">{topCategories.join(', ')}</span>
              </p>
            </div>
          )}

          {/* Info: AI will open the standard form */}
          <div className="flex items-start gap-2 p-3 rounded-xl bg-primary/5 border border-primary/20">
            <Icon name="InformationCircleIcon" size={14} variant="outline" className="text-primary flex-shrink-0 mt-0.5" />
            <p className="text-xs font-caption text-muted-foreground">
              A IA vai interpretar sua mensagem e abrir o formulário padrão com os dados preenchidos para você revisar e confirmar.
            </p>
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-5 py-4 border-t border-border flex items-center gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 border border-border rounded-lg text-sm font-caption text-muted-foreground hover:bg-muted transition-all min-h-[44px]"
          >
            Cancelar
          </button>
          <button
            onClick={handleParse}
            disabled={!inputText.trim() || parsing}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 bg-primary text-primary-foreground rounded-lg text-sm font-caption font-medium transition-all hover:-translate-y-px active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px]"
          >
            {parsing ? (
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <Icon name="SparklesIcon" size={16} variant="outline" />
            )}
            {parsing ? 'Analisando...' : 'Analisar com IA'}
          </button>
        </div>
      </div>
    </div>
  );
}
