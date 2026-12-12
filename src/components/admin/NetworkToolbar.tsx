'use client';

import { ArchiveRestore, GitFork, LayoutGrid, List, Printer } from 'lucide-react';
import { Card } from '@/components/ui/Primitives';

export type NetworkFilter =
  | 'active'
  | 'cold'
  | 'all'
  | 'no_contact'
  | 'buyer'
  | 'sold'
  | 'bonus_pending'
  | 'promoted';

export type NetworkViewMode = 'list' | 'details' | 'tree';

export const NETWORK_FILTER_PILLS: Array<{ key: NetworkFilter; label: string }> = [
  { key: 'active', label: 'Ativos' },
  { key: 'cold', label: 'Geladeira (Frios)' },
  { key: 'all', label: 'Todos' },
  { key: 'no_contact', label: 'Sem Contato' },
  { key: 'buyer', label: 'Quer Comprar' },
  { key: 'sold', label: 'Venda Realizada' },
  { key: 'bonus_pending', label: 'Bônus a Pagar' },
  { key: 'promoted', label: 'Viraram Consultores' },
];

interface NetworkToolbarProps {
  filter: NetworkFilter;
  coldCount: number;
  selectedLevel: string;
  selectedTag: string;
  viewMode: NetworkViewMode;
  isFocused: boolean;
  focusGlobalLevel: number;
  levelSummary: Array<{ level: number; count: number }>;
  availableTags: string[];
  onFilterChange: (next: NetworkFilter) => void;
  onLevelChange: (next: string) => void;
  onTagChange: (next: string) => void;
  onViewModeChange: (next: NetworkViewMode) => void;
  onPrint: () => void;
  onOpenArchived: () => void;
}

/** Filter pills, line/level & tag selectors, print, archive, and view-mode switcher for Network tab. */
export function NetworkToolbar({
  filter,
  coldCount,
  selectedLevel,
  selectedTag,
  viewMode,
  isFocused,
  focusGlobalLevel,
  levelSummary,
  availableTags,
  onFilterChange,
  onLevelChange,
  onTagChange,
  onViewModeChange,
  onPrint,
  onOpenArchived,
}: NetworkToolbarProps) {
  return (
    <Card className="p-4 flex flex-col gap-3">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtros rápidos da rede">
          {NETWORK_FILTER_PILLS.map((pill) => (
            <button
              key={pill.key}
              type="button"
              onClick={() => onFilterChange(pill.key)}
              className={`min-h-[44px] rounded-[var(--radius-full)] px-3.5 text-xs font-medium border cursor-pointer ${
                filter === pill.key
                  ? 'bg-[var(--color-primary)] text-[var(--color-text-inverse)] border-transparent'
                  : 'bg-[var(--color-surface-elevated)] text-[var(--color-text)] border-[var(--color-border)]'
              }`}
            >
              {pill.label}
              {pill.key === 'cold' && coldCount > 0 ? ` (${coldCount})` : ''}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {levelSummary.length > 0 && (
            <select
              aria-label="Filtrar por linha"
              value={selectedLevel}
              onChange={(e) => onLevelChange(e.target.value)}
              className="min-h-[44px] rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs"
            >
              <option value="">Todas as linhas</option>
              {levelSummary.map((item) => (
                <option key={item.level} value={String(item.level)}>
                  {isFocused
                    ? `Linha ${item.level} (N${focusGlobalLevel + item.level} · ${item.count})`
                    : `Linha ${item.level} (${item.count})`}
                </option>
              ))}
            </select>
          )}

          {availableTags.length > 0 && (
            <select
              aria-label="Filtrar por etiqueta"
              value={selectedTag}
              onChange={(e) => onTagChange(e.target.value)}
              className="min-h-[44px] rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs"
            >
              <option value="">Todas as tags</option>
              {availableTags.map((tag) => (
                <option key={tag} value={tag}>
                  Tag: {tag}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={onPrint}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-surface-elevated)] cursor-pointer"
          >
            <Printer className="h-4 w-4 text-[var(--color-primary)]" />
            Imprimir
          </button>

          <button
            type="button"
            onClick={onOpenArchived}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs font-medium text-[var(--color-text-muted)] hover:bg-[var(--color-surface-elevated)] cursor-pointer"
          >
            <ArchiveRestore className="h-4 w-4" />
            Arquivados
          </button>

          <div className="flex gap-1.5" role="group" aria-label="Modo de visualização">
            {(
              [
                ['list', 'Lista', List],
                ['details', 'Detalhes', LayoutGrid],
                ['tree', 'Árvore', GitFork],
              ] as const
            ).map(([mode, label, Icon]) => (
              <button
                key={mode}
                type="button"
                onClick={() => onViewModeChange(mode)}
                className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-md)] px-3 text-xs font-medium border cursor-pointer ${
                  viewMode === mode
                    ? 'bg-[var(--color-secondary)] text-[var(--color-text-inverse)] border-transparent'
                    : 'bg-[var(--color-surface)] text-[var(--color-text)] border-[var(--color-border)]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}
