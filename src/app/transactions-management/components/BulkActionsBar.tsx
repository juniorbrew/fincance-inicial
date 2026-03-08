'use client';

import Icon from '@/components/ui/AppIcon';

interface BulkActionsBarProps {
  selectedCount: number;
  onClearSelection: () => void;
  onBulkDelete: () => void;
  onBulkCategorize: () => void;
}

export default function BulkActionsBar({ selectedCount, onClearSelection, onBulkDelete, onBulkCategorize }: BulkActionsBarProps) {
  if (selectedCount === 0) return null;

  return (
    <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[150] bg-foreground text-background rounded-xl shadow-brand-xl px-4 py-3 flex items-center gap-4 min-w-[320px]">
      <span className="text-sm font-caption font-medium flex-1">
        {selectedCount} {selectedCount === 1 ? 'transação selecionada' : 'transações selecionadas'}
      </span>
      <div className="flex items-center gap-2">
        <button
          onClick={onBulkCategorize}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-white/10 hover:bg-white/20 rounded-lg text-xs font-caption transition-all duration-[150ms] min-h-[36px]"
        >
          <Icon name="TagIcon" size={13} variant="outline" />
          Categorizar
        </button>
        <button
          onClick={onBulkDelete}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-error/80 hover:bg-error rounded-lg text-xs font-caption text-white transition-all duration-[150ms] min-h-[36px]"
        >
          <Icon name="TrashIcon" size={13} variant="outline" />
          Excluir
        </button>
        <button
          onClick={onClearSelection}
          className="w-8 h-8 rounded-lg flex items-center justify-center bg-white/10 hover:bg-white/20 transition-all duration-[150ms]"
          aria-label="Limpar seleção"
        >
          <Icon name="XMarkIcon" size={15} variant="outline" />
        </button>
      </div>
    </div>
  );
}