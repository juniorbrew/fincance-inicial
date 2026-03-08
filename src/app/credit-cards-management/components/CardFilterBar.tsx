'use client';

interface CardFilterBarProps {
  sortBy: string;
  onSortChange: (val: string) => void;
  filterType: string;
  onFilterChange: (val: string) => void;
  searchQuery: string;
  onSearchChange: (val: string) => void;
}

export default function CardFilterBar({
  sortBy,
  onSortChange,
  filterType,
  onFilterChange,
  searchQuery,
  onSearchChange,
}: CardFilterBarProps) {
  return (
    <div className="flex flex-wrap gap-3 items-center bg-card border border-border rounded-xl px-4 py-3 shadow-brand-sm">
      <div className="flex-1 min-w-[180px]">
        <input
          type="text"
          placeholder="Buscar cartão..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          className="w-full bg-muted text-foreground placeholder:text-muted-foreground text-sm font-caption rounded-lg px-3 py-2 border border-border focus:outline-none focus:ring-2 focus:ring-ring transition-all"
        />
      </div>
      <div className="flex items-center gap-2">
        <label className="text-xs font-caption text-muted-foreground whitespace-nowrap">Ordenar por:</label>
        <select
          value={sortBy}
          onChange={(e) => onSortChange(e.target.value)}
          className="bg-muted text-foreground text-sm font-caption rounded-lg px-3 py-2 border border-border focus:outline-none focus:ring-2 focus:ring-ring transition-all"
        >
          <option value="dueDate">Vencimento</option>
          <option value="balance">Saldo</option>
          <option value="name">Nome</option>
          <option value="limit">Limite</option>
        </select>
      </div>
      <div className="flex items-center gap-2">
        <label className="text-xs font-caption text-muted-foreground whitespace-nowrap">Tipo:</label>
        <select
          value={filterType}
          onChange={(e) => onFilterChange(e.target.value)}
          className="bg-muted text-foreground text-sm font-caption rounded-lg px-3 py-2 border border-border focus:outline-none focus:ring-2 focus:ring-ring transition-all"
        >
          <option value="all">Todos</option>
          <option value="visa">Visa</option>
          <option value="mastercard">Mastercard</option>
          <option value="elo">Elo</option>
        </select>
      </div>
    </div>
  );
}