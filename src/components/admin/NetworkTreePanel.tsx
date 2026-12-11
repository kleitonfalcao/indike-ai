'use client';

import { useState } from 'react';
import { Award, ChevronDown, ChevronRight, ShoppingBag } from 'lucide-react';
import { Badge, Card } from '@/components/ui/Primitives';
import type { PersonRecord, SaleRecord } from '@/types/domain';

interface NetworkTreePanelProps {
  rootNodes: PersonRecord[];
  childrenMap: Map<string, PersonRecord[]>;
  levelsMap: Map<string, number>;
  descendantsMap: Map<string, number>;
  levelSummary: Array<{ level: number; count: number }>;
  salesByBuyer: Map<string, SaleRecord[]>;
  matchedIds: Set<string>;
  onOpenPerson: (person: PersonRecord) => void;
}

/** Mobile-first expandable unlimited-depth referral tree view. */
export function NetworkTreePanel({
  rootNodes,
  childrenMap,
  levelsMap,
  descendantsMap,
  levelSummary,
  salesByBuyer,
  matchedIds,
  onOpenPerson,
}: NetworkTreePanelProps) {
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});

  function toggleCollapse(id: string) {
    setCollapsedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function renderBranch(node: PersonRecord, depth: number) {
    const children = childrenMap.get(node.id) ?? [];
    const isCollapsed = Boolean(collapsedIds[node.id]);
    const hasSale = (salesByBuyer.get(node.id)?.length ?? 0) > 0;
    const descCount = descendantsMap.get(node.id) ?? 0;
    const isMatched = matchedIds.has(node.id);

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
                <Badge tone="neutral">Nível {levelsMap.get(node.id) ?? 0}</Badge>
                <span className="text-sm font-semibold text-[var(--color-text)]">
                  {node.full_name}
                </span>
                {node.is_root && <Badge tone="primary">Raiz</Badge>}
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
      <Card className="p-4 flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold text-[var(--color-text-muted)]">
          Resumo por nível:
        </span>
        {levelSummary.length === 0 ? (
          <span className="text-xs text-[var(--color-text-muted)]">
            Apenas o nó raiz cadastrado até o momento.
          </span>
        ) : (
          levelSummary.map((item) => (
            <Badge key={item.level} tone="primary">
              Nível {item.level}: {item.count}
            </Badge>
          ))
        )}
      </Card>

      <div className="space-y-3">{rootNodes.map((root) => renderBranch(root, 0))}</div>
    </div>
  );
}
