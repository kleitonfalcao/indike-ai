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
    <Card className="p-3 sm:p-3.5 flex flex-col gap-2.5">
      {/* Mobile: clean compact dropdown instead of 3 stacked rows of pills */}
      <div className="grid grid-cols-2 gap-2 sm:hidden">
        <select
          aria-label="Filtrar contatos por status"
          value={filter}
          onChange={(e) => onFilterChange(e.target.value as NetworkFilter)}
          className={`min-h-[42px] rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-xs font-medium text-[var(--color-text)] ${
            levelSummary.length === 0 ? 'col-span-2' : ''
          }`}
        >
          {NETWORK_FILTER_PILLS.map((pill) => (
            <option key={pill.key} value={pill.key}>
              {pill.label}
              {pill.key === 'cold' && coldCount > 0 ? ` (${coldCount})` : ''}
            </option>
          ))}
        </select>

        {levelSummary.length > 0 && (
          <select
            aria-label="Filtrar por linha"
            value={selectedLevel}
            onChange={(e) => onLevelChange(e.target.value)}
            className="min-h-[42px] rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-xs"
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
            className="col-span-2 min-h-[42px] rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-xs"
          >
            <option value="">Todas as tags</option>
            {availableTags.map((tag) => (
              <option key={tag} value={tag}>
                Tag: {tag}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Desktop: all 8 pills cleanly aligned on a single straight row */}
      <div
        className="hidden sm:flex flex-wrap items-center gap-1.5"
        role="group"
        aria-label="Filtros rápidos da rede"
      >
        {NETWORK_FILTER_PILLS.map((pill) => (
          <button
            key={pill.key}
            type="button"
            onClick={() => onFilterChange(pill.key)}
            className={`min-h-[32px] rounded-[var(--radius-full)] px-3 py-1 text-xs font-medium border cursor-pointer transition-colors ${
              filter === pill.key
                ? 'bg-[var(--color-primary)] text-[var(--color-text-inverse)] border-transparent'
                : 'bg-[var(--color-surface-elevated)] text-[var(--color-text)] border-[var(--color-border)] hover:bg-[var(--color-surface)]'
            }`}
          >
            {pill.label}
            {pill.key === 'cold' && coldCount > 0 ? ` (${coldCount})` : ''}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--color-border)]">
        <div className="flex items-center gap-1.5 sm:gap-2">
          {levelSummary.length > 0 && (
            <select
              aria-label="Filtrar por linha"
              value={selectedLevel}
              onChange={(e) => onLevelChange(e.target.value)}
              className="hidden sm:block min-h-[34px] rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-xs"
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
              className="hidden sm:block min-h-[34px] rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-xs"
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
            aria-label="Imprimir lista filtrada"
            title="Imprimir lista filtrada"
            className="inline-flex h-10 w-10 sm:h-auto sm:w-auto sm:min-h-[34px] items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] sm:px-2.5 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-surface-elevated)] cursor-pointer"
          >
            <Printer className="h-4 w-4 sm:h-3.5 sm:w-3.5 text-[var(--color-primary)]" />
            <span className="hidden sm:inline">Imprimir</span>
          </button>

          <button
            type="button"
            onClick={onOpenArchived}
            aria-label="Ver contatos arquivados"
            title="Ver contatos arquivados"
            className="inline-flex h-10 w-10 sm:h-auto sm:w-auto sm:min-h-[34px] items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] sm:px-2.5 text-xs font-medium text-[var(--color-text-muted)] hover:bg-[var(--color-surface-elevated)] cursor-pointer"
          >
            <ArchiveRestore className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            <span className="hidden sm:inline">Arquivados</span>
          </button>
        </div>

        <div
          className="inline-flex items-center gap-0.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-0.5 shrink-0"
          role="group"
          aria-label="Modo de visualização"
        >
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
              aria-label={`Visualizar em ${label}`}
              title={label}
              className={`inline-flex min-h-[36px] sm:min-h-[30px] items-center gap-1.5 rounded-[var(--radius-sm)] px-2.5 text-xs font-medium cursor-pointer transition-colors ${
                viewMode === mode
                  ? 'bg-[var(--color-secondary)] text-[var(--color-text-inverse)]'
                  : 'text-[var(--color-text)] hover:bg-[var(--color-surface)]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span className="hidden xs:inline sm:inline">{label}</span>
            </button>
          ))}
        </div>
      </div>
    </Card>
  );
}
