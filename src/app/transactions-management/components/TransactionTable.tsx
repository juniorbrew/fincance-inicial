'use client';

import { useState } from 'react';
import Icon from '@/components/ui/AppIcon';
import { Transaction } from './types';

interface TransactionTableProps {
  transactions: Transaction[];
  selectedIds: string[];
  onSelectId: (id: string) => void;
  onSelectAll: (ids: string[]) => void;
  onEdit: (transaction: Transaction) => void;
  onDelete: (id: string) => void;
  onViewDetail: (transaction: Transaction) => void;
}

type SortKey = 'date' | 'description' | 'category' | 'amount' | 'account';
type SortDir = 'asc' | 'desc';

const typeColors: Record<string, string> = {
  income: 'text-success bg-success/10',
  expense: 'text-error bg-error/10',
  transfer: 'text-primary bg-primary/10',
};

const typeLabels: Record<string, string> = {
  income: 'Receita',
  expense: 'Despesa',
  transfer: 'Transferência',
};

const categoryIcons: Record<string, string> = {
  'Alimentação': 'ShoppingCartIcon',
  'Transporte': 'TruckIcon',
  'Moradia': 'HomeIcon',
  'Saúde': 'HeartIcon',
  'Lazer': 'MusicalNoteIcon',
  'Educação': 'AcademicCapIcon',
  'Vestuário': 'TagIcon',
  'Tecnologia': 'ComputerDesktopIcon',
  'Salário': 'BanknotesIcon',
  'Freelance': 'BriefcaseIcon',
  'Investimentos': 'ChartBarIcon',
  'Outros': 'EllipsisHorizontalCircleIcon',
};

export default function TransactionTable({
  transactions, selectedIds, onSelectId, onSelectAll, onEdit, onDelete, onViewDetail
}: TransactionTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const handleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('desc'); }
  };

  const sorted = [...transactions].sort((a, b) => {
    let av: string | number = a[sortKey] as string | number;
    let bv: string | number = b[sortKey] as string | number;
    if (sortKey === 'amount') { av = Math.abs(a.amount); bv = Math.abs(b.amount); }
    if (sortKey === 'date') { av = a.date; bv = b.date; }
    if (av < bv) return sortDir === 'asc' ? -1 : 1;
    if (av > bv) return sortDir === 'asc' ? 1 : -1;
    return 0;
  });

  const allSelected = transactions.length > 0 && transactions.every(t => selectedIds.includes(t.id));

  const SortIcon = ({ col }: { col: SortKey }) => (
    <span className="ml-1 inline-flex flex-col gap-0">
      <Icon
        name="ChevronUpIcon"
        size={10}
        variant="outline"
        className={sortKey === col && sortDir === 'asc' ? 'text-primary' : 'text-muted-foreground/40'}
      />
      <Icon
        name="ChevronDownIcon"
        size={10}
        variant="outline"
        className={sortKey === col && sortDir === 'desc' ? 'text-primary' : 'text-muted-foreground/40'}
      />
    </span>
  );

  return (
    <div className="bg-card border border-border rounded-xl shadow-brand-sm overflow-hidden">
      {/* Desktop Table */}
      <div className="hidden lg:block overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="w-10 px-4 py-3">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={() => onSelectAll(allSelected ? [] : transactions.map(t => t.id))}
                  className="checkbox-field"
                  aria-label="Selecionar todas as transações"
                />
              </th>
              {([
                { key: 'date', label: 'Data' },
                { key: 'description', label: 'Descrição' },
                { key: 'category', label: 'Categoria' },
                { key: 'account', label: 'Conta' },
                { key: 'amount', label: 'Valor' },
              ] as { key: SortKey; label: string }[]).map(col => (
                <th
                  key={col.key}
                  onClick={() => handleSort(col.key)}
                  className="px-4 py-3 text-left text-xs font-caption font-medium text-muted-foreground uppercase tracking-wide cursor-pointer hover:text-foreground transition-colors duration-[250ms] select-none"
                >
                  <span className="flex items-center gap-1">
                    {col.label}
                    <SortIcon col={col.key} />
                  </span>
                </th>
              ))}
              <th className="px-4 py-3 text-right text-xs font-caption font-medium text-muted-foreground uppercase tracking-wide">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {sorted.map(tx => (
              <tr
                key={tx.id}
                className={`group hover:bg-muted/30 transition-colors duration-[150ms] ${selectedIds.includes(tx.id) ? 'bg-primary/5' : ''}`}
              >
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(tx.id)}
                    onChange={() => onSelectId(tx.id)}
                    className="checkbox-field"
                    aria-label={`Selecionar transação ${tx.description}`}
                  />
                </td>
                <td className="px-4 py-3">
                  <span className="text-sm font-data text-muted-foreground">{tx.date}</span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-col">
                    <button
                      onClick={() => onViewDetail(tx)}
                      className="text-sm font-body font-medium text-foreground hover:text-primary transition-colors duration-[150ms] text-left truncate max-w-[200px]"
                    >
                      {tx.description}
                    </button>
                    {tx.notes && (
                      <span className="text-xs font-caption text-muted-foreground truncate max-w-[200px]">{tx.notes}</span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className="flex items-center gap-1.5">
                    <Icon
                      name={(categoryIcons[tx.category] || 'TagIcon') as any}
                      size={14}
                      variant="outline"
                      className="text-muted-foreground flex-shrink-0"
                    />
                    <span className="text-sm font-caption text-muted-foreground">{tx.category}</span>
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className="text-sm font-caption text-muted-foreground">{tx.account}</span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-col items-start gap-1">
                    <span className={`text-sm font-data font-semibold ${tx.type === 'income' ? 'text-success' : tx.type === 'expense' ? 'text-error' : 'text-primary'}`}>
                      {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}
                      R$ {Math.abs(tx.amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                    <span className={`text-[10px] font-caption px-1.5 py-0.5 rounded-full ${typeColors[tx.type]}`}>
                      {typeLabels[tx.type]}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-[150ms]">
                    <button
                      onClick={() => onViewDetail(tx)}
                      className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all duration-[150ms]"
                      aria-label="Ver detalhes"
                    >
                      <Icon name="EyeIcon" size={15} variant="outline" />
                    </button>
                    <button
                      onClick={() => onEdit(tx)}
                      className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-primary hover:bg-primary/10 transition-all duration-[150ms]"
                      aria-label="Editar transação"
                    >
                      <Icon name="PencilSquareIcon" size={15} variant="outline" />
                    </button>
                    <button
                      onClick={() => onDelete(tx.id)}
                      className="w-8 h-8 rounded-md flex items-center justify-center text-muted-foreground hover:text-error hover:bg-error/10 transition-all duration-[150ms]"
                      aria-label="Excluir transação"
                    >
                      <Icon name="TrashIcon" size={15} variant="outline" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {sorted.length === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Icon name="DocumentMagnifyingGlassIcon" size={40} variant="outline" className="text-muted-foreground mb-3" />
            <p className="text-base font-heading text-foreground mb-1">Nenhuma transação encontrada</p>
            <p className="text-sm font-caption text-muted-foreground">Tente ajustar os filtros ou adicione uma nova transação</p>
          </div>
        )}
      </div>

      {/* Mobile Card List */}
      <div className="lg:hidden divide-y divide-border">
        {sorted.map(tx => (
          <div key={tx.id} className={`p-4 ${selectedIds.includes(tx.id) ? 'bg-primary/5' : ''}`}>
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={selectedIds.includes(tx.id)}
                onChange={() => onSelectId(tx.id)}
                className="checkbox-field mt-1 flex-shrink-0"
                aria-label={`Selecionar ${tx.description}`}
              />
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-body font-medium text-foreground truncate">{tx.description}</p>
                    <p className="text-xs font-caption text-muted-foreground mt-0.5">{tx.category} · {tx.account}</p>
                    <p className="text-xs font-data text-muted-foreground mt-0.5">{tx.date}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 flex-shrink-0">
                    <span className={`text-sm font-data font-semibold ${tx.type === 'income' ? 'text-success' : tx.type === 'expense' ? 'text-error' : 'text-primary'}`}>
                      {tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : ''}
                      R$ {Math.abs(tx.amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                    <span className={`text-[10px] font-caption px-1.5 py-0.5 rounded-full ${typeColors[tx.type]}`}>
                      {typeLabels[tx.type]}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <button onClick={() => onViewDetail(tx)} className="text-xs font-caption text-primary hover:text-primary/80 transition-colors duration-[150ms] flex items-center gap-1">
                    <Icon name="EyeIcon" size={12} variant="outline" /> Ver
                  </button>
                  <button onClick={() => onEdit(tx)} className="text-xs font-caption text-muted-foreground hover:text-foreground transition-colors duration-[150ms] flex items-center gap-1">
                    <Icon name="PencilSquareIcon" size={12} variant="outline" /> Editar
                  </button>
                  <button onClick={() => onDelete(tx.id)} className="text-xs font-caption text-error hover:text-error/80 transition-colors duration-[150ms] flex items-center gap-1">
                    <Icon name="TrashIcon" size={12} variant="outline" /> Excluir
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
        {sorted.length === 0 && (
          <div className="flex flex-col items-center justify-center py-12 text-center px-4">
            <Icon name="DocumentMagnifyingGlassIcon" size={36} variant="outline" className="text-muted-foreground mb-3" />
            <p className="text-base font-heading text-foreground mb-1">Nenhuma transação encontrada</p>
            <p className="text-sm font-caption text-muted-foreground">Tente ajustar os filtros</p>
          </div>
        )}
      </div>
    </div>
  );
}