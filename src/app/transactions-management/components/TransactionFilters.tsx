'use client';

import { useState, useEffect, useRef } from 'react';
import Icon from '@/components/ui/AppIcon';
import type { LaunchMode } from '@/components/common/TransactionLaunchButton';

interface FilterState {
  search: string;
  type: 'all' | 'income' | 'expense' | 'transfer';
  category: string;
  account: string;
  dateFrom: string;
  dateTo: string;
}

interface TransactionFiltersProps {
  filters: FilterState;
  onFiltersChange: (filters: FilterState) => void;
  resultCount: number;
  onAddTransaction: () => void;
  onAddAITransaction?: () => void;
  /** Supabase-loaded launch mode preference */
  launchMode?: LaunchMode;
}

const categories = [
  'Todas', 'Alimentação', 'Transporte', 'Moradia', 'Saúde', 'Lazer',
  'Educação', 'Vestuário', 'Tecnologia', 'Salário', 'Freelance', 'Investimentos', 'Outros'
];

const accounts = ['Todas', 'Nubank', 'Itaú', 'Bradesco', 'Inter', 'C6 Bank', 'Carteira'];

export default function TransactionFilters({ filters, onFiltersChange, resultCount, onAddTransaction, onAddAITransaction, launchMode }: TransactionFiltersProps) {
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showLaunchMenu, setShowLaunchMenu] = useState(false);
  const launchMenuRef = useRef<HTMLDivElement>(null);

  // Effective mode: use Supabase preference if available, else 'ask'
  const effectiveMode: LaunchMode = launchMode || 'ask';

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (launchMenuRef.current && !launchMenuRef.current.contains(e.target as Node)) {
        setShowLaunchMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const update = (key: keyof FilterState, value: string) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const clearFilters = () => {
    onFiltersChange({ search: '', type: 'all', category: 'Todas', account: 'Todas', dateFrom: '', dateTo: '' });
  };

  const hasActiveFilters = filters.type !== 'all' || filters.category !== 'Todas' || filters.account !== 'Todas' || filters.dateFrom || filters.dateTo;

  // Main button click respects the saved preference
  const handleMainButtonClick = () => {
    if (effectiveMode === 'ai' && onAddAITransaction) {
      onAddAITransaction();
    } else if (effectiveMode === 'manual') {
      onAddTransaction();
    } else {
      // 'ask' — show dropdown
      setShowLaunchMenu((v) => !v);
    }
  };

  const mainLabel = effectiveMode === 'ai' ? 'Lançar com IA' : 'Nova Transação';
  const mainIcon = effectiveMode === 'ai' ? 'SparklesIcon' : 'PlusIcon';

  return (
    <div className="bg-card border border-border rounded-xl p-4 shadow-brand-sm">
      {/* Top Row */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
        {/* Search */}
        <div className="relative flex-1 min-w-0">
          <Icon name="MagnifyingGlassIcon" size={18} variant="outline" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
          <input
            type="text"
            placeholder="Buscar transações..."
            value={filters.search}
            onChange={e => update('search', e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 bg-muted border border-border rounded-lg text-sm font-body text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all duration-[250ms]"
          />
        </div>

        {/* Type Toggles */}
        <div className="flex gap-1 bg-muted rounded-lg p-1 flex-shrink-0">
          {(['all', 'income', 'expense', 'transfer'] as const).map(type => (
            <button
              key={type}
              onClick={() => update('type', type)}
              className={`px-3 py-1.5 rounded-md text-xs font-caption font-medium transition-all duration-[250ms] min-h-[36px] ${
                filters.type === type
                  ? 'bg-card text-foreground shadow-brand-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {type === 'all' ? 'Todos' : type === 'income' ? 'Receitas' : type === 'expense' ? 'Despesas' : 'Transferências'}
            </button>
          ))}
        </div>

        {/* Advanced Toggle */}
        <button
          onClick={() => setShowAdvanced(p => !p)}
          className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-caption border transition-all duration-[250ms] min-h-[44px] flex-shrink-0 ${
            showAdvanced ? 'bg-primary/10 border-primary/30 text-primary' : 'border-border text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <Icon name="AdjustmentsHorizontalIcon" size={16} variant="outline" />
          <span className="hidden sm:inline">Filtros</span>
          {hasActiveFilters && <span className="w-2 h-2 bg-primary rounded-full" />}
        </button>

        {/* Launch Button — respects saved preference */}
        <div ref={launchMenuRef} className="relative flex items-center flex-shrink-0">
          <button
            onClick={handleMainButtonClick}
            className={`flex items-center gap-2 px-4 py-2.5 bg-primary text-primary-foreground text-sm font-caption font-medium transition-all duration-[250ms] hover:-translate-y-px active:scale-[0.97] min-h-[44px] ${
              onAddAITransaction ? 'rounded-l-lg' : 'rounded-lg'
            }`}
          >
            <Icon name={mainIcon as any} size={16} variant="outline" />
            <span>{mainLabel}</span>
          </button>
          {onAddAITransaction && (
            <>
              <button
                onClick={() => setShowLaunchMenu((v) => !v)}
                className="flex items-center justify-center w-9 min-h-[44px] bg-primary/90 hover:bg-primary text-primary-foreground rounded-r-lg border-l border-primary-foreground/20 transition-all duration-[250ms] active:scale-[0.97]"
                aria-label="Escolher modo de lançamento"
                aria-expanded={showLaunchMenu}
              >
                <Icon name="ChevronDownIcon" size={14} variant="outline" />
              </button>
              {showLaunchMenu && (
                <div className="absolute right-0 top-full mt-1.5 w-52 bg-card border border-border rounded-xl shadow-brand-xl z-[100] overflow-hidden">
                  <div className="px-3 py-2 border-b border-border">
                    <p className="text-[10px] font-caption text-muted-foreground uppercase tracking-wide">Modo de lançamento</p>
                  </div>
                  <button
                    onClick={() => { setShowLaunchMenu(false); onAddTransaction(); }}
                    className="w-full flex items-center gap-3 px-3 py-3 text-sm font-caption text-foreground hover:bg-muted transition-all duration-[200ms] text-left"
                  >
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Icon name="PencilSquareIcon" size={16} variant="outline" className="text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">Lançamento Manual</p>
                      <p className="text-[11px] text-muted-foreground">Formulário completo</p>
                    </div>
                  </button>
                  <button
                    onClick={() => { setShowLaunchMenu(false); onAddAITransaction(); }}
                    className="w-full flex items-center gap-3 px-3 py-3 text-sm font-caption text-foreground hover:bg-muted transition-all duration-[200ms] text-left"
                  >
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Icon name="SparklesIcon" size={16} variant="outline" className="text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">Lançar com IA</p>
                      <p className="text-[11px] text-muted-foreground">Assistente interpreta e preenche</p>
                    </div>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Advanced Filters */}
      {showAdvanced && (
        <div className="mt-4 pt-4 border-t border-border grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-caption text-muted-foreground mb-1.5">Categoria</label>
            <select
              value={filters.category}
              onChange={e => update('category', e.target.value)}
              className="w-full px-3 py-2.5 bg-muted border border-border rounded-lg text-sm font-body text-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all duration-[250ms]"
            >
              {categories.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-caption text-muted-foreground mb-1.5">Conta</label>
            <select
              value={filters.account}
              onChange={e => update('account', e.target.value)}
              className="w-full px-3 py-2.5 bg-muted border border-border rounded-lg text-sm font-body text-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all duration-[250ms]"
            >
              {accounts.map(a => <option key={a}>{a}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-caption text-muted-foreground mb-1.5">Data Início</label>
            <input
              type="date"
              value={filters.dateFrom}
              onChange={e => update('dateFrom', e.target.value)}
              className="w-full px-3 py-2.5 bg-muted border border-border rounded-lg text-sm font-body text-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all duration-[250ms]"
            />
          </div>
          <div>
            <label className="block text-xs font-caption text-muted-foreground mb-1.5">Data Fim</label>
            <input
              type="date"
              value={filters.dateTo}
              onChange={e => update('dateTo', e.target.value)}
              className="w-full px-3 py-2.5 bg-muted border border-border rounded-lg text-sm font-body text-foreground focus:outline-none focus:ring-2 focus:ring-ring transition-all duration-[250ms]"
            />
          </div>
        </div>
      )}

      {/* Results + Clear */}
      <div className="flex items-center justify-between mt-3">
        <p className="text-xs font-caption text-muted-foreground">
          <span className="font-data font-medium text-foreground">{resultCount}</span> transações encontradas
        </p>
        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            className="text-xs font-caption text-primary hover:text-primary/80 transition-colors duration-[250ms] flex items-center gap-1"
          >
            <Icon name="XMarkIcon" size={12} variant="outline" />
            Limpar filtros
          </button>
        )}
      </div>
    </div>
  );
}