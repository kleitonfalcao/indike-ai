'use client';

import { useState } from 'react';
import {
  Award,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  GitFork,
  ShoppingBag,
} from 'lucide-react';
import { Badge, Card } from '@/components/ui/Primitives';
import type { PersonRecord, SaleRecord } from '@/types/domain';

interface NetworkTreePanelProps {
  rootNodes: PersonRecord[];
  scopePeople: PersonRecord[];
  isFocused: boolean;
  focusPersonId: string | null;
  focusGlobalLevel: number;
  childrenMap: Map<string, PersonRecord[]>;
  relativeLevelsMap: Map<string, number>;
  globalLevelsMap: Map<string, number>;
  descendantsMap: Map<string, number>;
  levelSummary: Array<{ level: number; count: number }>;
  salesByBuyer: Map<string, SaleRecord[]>;
  matchedIds: Set<string>;
  onOpenPerson: (person: PersonRecord) => void;
  onFocusLine: (person: PersonRecord) => void;
}

/** Mobile-first expandable unlimited-depth referral tree view with sub-tree focus and expand/collapse all. */
export function NetworkTreePanel({
  rootNodes,
  scopePeople,
  isFocused,
  focusPersonId,
  focusGlobalLevel,
  childrenMap,
  relativeLevelsMap,
  globalLevelsMap,
  descendantsMap,
  levelSummary,
  salesByBuyer,
  matchedIds,
  onOpenPerson,
  onFocusLine,
}: NetworkTreePanelProps) {
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});

  function toggleCollapse(id: string) {
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function handleExpandAll() {
    setCollapsedIds({});
  }

  function handleCollapseAll() {
    const rootSet = new Set(rootNodes.map((r) => r.id));
    const next: Record<string, boolean> = {};
    for (const p of scopePeople) {
      if (!rootSet.has(p.id) && (childrenMap.get(p.id)?.length ?? 0) > 0) {
        next[p.id] = true;
      }
    }
    setCollapsedIds(next);
  }

  function renderBranch(node: PersonRecord, depth: number) {
    const children = childrenMap.get(node.id) ?? [];
    const isCollapsed = Boolean(collapsedIds[node.id]);
    const hasSale = (salesByBuyer.get(node.id)?.length ?? 0) > 0;
    const descCount = descendantsMap.get(node.id) ?? 0;
    const isMatched = matchedIds.has(node.id);
    const rel = relativeLevelsMap.get(node.id) ?? depth;
    const glob = globalLevelsMap.get(node.id) ?? depth;
    const canFocus = descCount > 0 && !node.is_root && node.id !== focusPersonId;

    return (
      <div key={node.id} className="space-y-2">
        <div
          style={{ marginLeft: `${Math.min(depth, 5) * 16}px` }}
          className={`flex items-center gap-2 rounded-[var(--radius-md)] border p-3 ${
            hasSale
              ? 'border-[var(--color-success)] bg-[var(--color-success-soft)]'
              : node.is_promoted_consultant && !node.is_root
                ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]'
                : 'border-[var(--color-border)] bg-[var(--color-surface)]'
          } ${!isMatched ? 'opacity-50' : ''}`}
        >
          {children.length > 0 ? (
            <button
              type="button"
              onClick={() => toggleCollapse(node.id)}
              aria-label={isCollapsed ? 'Expandir ramo' : 'Recolher ramo'}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] hover:bg-[var(--color-surface-elevated)] cursor-pointer"
            >
              {isCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )}
            </button>
          ) : (
            <span className="w-9 shrink-0" />
          )}

          <button
            type="button"
            onClick={() => onOpenPerson(node)}
            className="flex flex-1 flex-wrap items-center justify-between gap-2 text-left cursor-pointer min-h-[44px]"
          >
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge tone="neutral">
                  {isFocused && rel > 0 ? `Linha ${rel} (N${glob})` : `Nível ${glob}`}
                </Badge>
                <span className="text-sm font-semibold text-[var(--color-text)]">
                  {node.full_name}
                </span>
                {node.is_root && <Badge tone="primary">Raiz</Badge>}
                {node.id === focusPersonId && <Badge tone="primary">Foco atual</Badge>}
                {hasSale && (
                  <Badge tone="success">
                    <ShoppingBag className="h-3 w-3" /> Venda
                  </Badge>
                )}
                {node.is_promoted_consultant && !node.is_root && (
                  <Badge tone="primary">
                    <Award className="h-3 w-3" /> Consultor
                  </Badge>
                )}
              </div>
              <p className="text-xs text-[var(--color-text-muted)]">
                {node.role_name} · {node.referral_code}
              </p>
            </div>
            <Badge tone={descCount > 0 ? 'primary' : 'neutral'}>+{descCount} na rede</Badge>
          </button>

          {canFocus && (
            <button
              type="button"
              onClick={() => onFocusLine(node)}
              title={`Ver somente a linha de ${node.full_name}`}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-2.5 text-xs font-medium text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] cursor-pointer"
            >
              <GitFork className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Ver linha</span>
            </button>
          )}
        </div>

        {!isCollapsed && children.length > 0 && (
          <div className="space-y-2 border-l border-[var(--color-border)] ml-4 pl-2">
            {children.map((child) => renderBranch(child, depth + 1))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[var(--color-text-muted)]">
            {isFocused ? 'Resumo das linhas abaixo:' : 'Resumo por nível:'}
          </span>
          {levelSummary.length === 0 ? (
            <span className="text-xs text-[var(--color-text-muted)]">
              Nenhum indicado abaixo deste nó até o momento.
            </span>
          ) : (
            levelSummary.map((item) => (
              <Badge key={item.level} tone="primary">
                {isFocused
                  ? `Linha ${item.level} (N${focusGlobalLevel + item.level}): ${item.count}`
                  : `Nível ${item.level}: ${item.count}`}
              </Badge>
            ))
          )}
        </div>

        {levelSummary.length > 0 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleExpandAll}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-2.5 text-xs font-medium text-[var(--color-text)] cursor-pointer"
            >
              <ChevronsUpDown className="h-3.5 w-3.5" />
              Expandir tudo
            </button>
            <button
              type="button"
              onClick={handleCollapseAll}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-2.5 text-xs font-medium text-[var(--color-text)] cursor-pointer"
            >
              <ChevronsDownUp className="h-3.5 w-3.5" />
              Recolher tudo
            </button>
          </div>
        )}
      </Card>

      <div className="space-y-3">{rootNodes.map((root) => renderBranch(root, 0))}</div>
    </div>
  );
}
