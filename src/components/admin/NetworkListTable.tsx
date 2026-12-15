'use client';

import { GitFork } from 'lucide-react';
import { Badge, Card } from '@/components/ui/Primitives';
import { FUNNEL_STAGE_LABELS } from '@/lib/constants';
import { formatPhone } from '@/lib/masks';
import type { PersonRecord, SaleRecord } from '@/types/domain';

interface NetworkListTableProps {
  people: PersonRecord[];
  isFocused: boolean;
  focusPersonId: string | null;
  relativeLevelsMap: Map<string, number>;
  globalLevelsMap: Map<string, number>;
  descendantsMap: Map<string, number>;
  salesByBuyer: Map<string, SaleRecord[]>;
  onOpenPerson: (person: PersonRecord) => void;
  onFocusLine: (person: PersonRecord) => void;
}

/** Paginated table view for the Network tab with "Ver linha" sub-tree trigger. */
export function NetworkListTable({
  people,
  isFocused,
  focusPersonId,
  relativeLevelsMap,
  globalLevelsMap,
  descendantsMap,
  salesByBuyer,
  onOpenPerson,
  onFocusLine,
}: NetworkListTableProps) {
  return (
    <Card className="overflow-hidden">
      {/* Mobile: lista limpa sem rolagem horizontal */}
      <div className="sm:hidden divide-y divide-[var(--color-border)]">
        {people.map((person) => {
          const personSales = salesByBuyer.get(person.id) ?? [];
          const desc = descendantsMap.get(person.id) ?? 0;
          const rel = relativeLevelsMap.get(person.id) ?? 0;
          const glob = globalLevelsMap.get(person.id) ?? 0;
          const canFocus = desc > 0 && !person.is_root && person.id !== focusPersonId;

          return (
            <div
              key={person.id}
              onClick={() => onOpenPerson(person)}
              className="p-3.5 space-y-2 hover:bg-[var(--color-surface-elevated)] cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Badge tone="neutral">
                      {isFocused && rel > 0 ? `L${rel} (N${glob})` : `N${glob}`}
                    </Badge>
                    <p className="font-semibold text-sm text-[var(--color-text)] truncate">
                      {person.full_name}
                    </p>
                  </div>
                  <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                    {person.is_root ? 'Raiz' : formatPhone(person.phone)} ·{' '}
                    <span className="font-mono">{person.referral_code}</span>
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Badge tone={desc > 0 ? 'primary' : 'neutral'}>+{desc}</Badge>
                  {canFocus && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onFocusLine(person);
                      }}
                      aria-label={`Ver linha de ${person.full_name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-primary)] cursor-pointer"
                    >
                      <GitFork className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
              <div className="flex flex-wrap gap-1">
                {person.intent === 'buyer' && <Badge tone="primary">Quer Comprar</Badge>}
                {personSales.length > 0 && (
                  <Badge tone="success">{personSales.length} venda(s)</Badge>
                )}
                {person.is_promoted_consultant && !person.is_root && (
                  <Badge tone="primary">Consultor</Badge>
                )}
                <Badge tone={person.funnel_stage === 'cold' ? 'warning' : 'neutral'}>
                  {FUNNEL_STAGE_LABELS[person.funnel_stage]}
                </Badge>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop: tabela completa */}
      <div className="hidden sm:block overflow-x-auto">
        <table className="w-full text-left text-sm border-collapse">
          <thead>
            <tr className="border-b border-[var(--color-border)] text-xs text-[var(--color-text-muted)]">
              <th className="px-4 py-3 font-medium">Linha / Papel</th>
              <th className="px-4 py-3 font-medium">Nome</th>
              <th className="px-4 py-3 font-medium">WhatsApp</th>
              <th className="px-4 py-3 font-medium">Rede</th>
              <th className="px-4 py-3 font-medium">Status &amp; Tags</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--color-border)]">
            {people.map((person) => {
              const personSales = salesByBuyer.get(person.id) ?? [];
              const desc = descendantsMap.get(person.id) ?? 0;
              const rel = relativeLevelsMap.get(person.id) ?? 0;
              const glob = globalLevelsMap.get(person.id) ?? 0;
              const canFocus = desc > 0 && !person.is_root && person.id !== focusPersonId;

              return (
                <tr
                  key={person.id}
                  onClick={() => onOpenPerson(person)}
                  className="hover:bg-[var(--color-surface-elevated)] cursor-pointer"
                >
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <Badge tone="neutral">
                        {isFocused && rel > 0 ? `L${rel} (N${glob})` : `N${glob}`}
                      </Badge>
                      <span className="text-xs text-[var(--color-text-muted)]">
                        {person.role_name}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[var(--color-text)]">{person.full_name}</p>
                    <p className="text-xs font-mono text-[var(--color-text-muted)]">
                      {person.referral_code}
                      {person.loss_reason ? ` · ${person.loss_reason}` : ''}
                    </p>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-xs">
                    {person.is_root ? 'Raiz' : formatPhone(person.phone)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-1.5">
                      <Badge tone={desc > 0 ? 'primary' : 'neutral'}>+{desc}</Badge>
                      {canFocus && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onFocusLine(person);
                          }}
                          className="inline-flex min-h-[32px] items-center gap-1 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-2 text-[11px] font-medium text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] cursor-pointer"
                        >
                          <GitFork className="h-3 w-3" />
                          Ver linha
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {person.intent === 'buyer' && <Badge tone="primary">Quer Comprar</Badge>}
                      {personSales.length > 0 && (
                        <Badge tone="success">{personSales.length} venda(s)</Badge>
                      )}
                      {person.is_promoted_consultant && !person.is_root && (
                        <Badge tone="primary">Consultor</Badge>
                      )}
                      <Badge tone={person.funnel_stage === 'cold' ? 'warning' : 'neutral'}>
                        {FUNNEL_STAGE_LABELS[person.funnel_stage]}
                      </Badge>
                      {(person.tags ?? []).slice(0, 2).map((tag) => (
                        <Badge key={tag} tone="neutral">
                          #{tag}
                        </Badge>
                      ))}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
