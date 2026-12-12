'use client';

import { GitFork } from 'lucide-react';
import { Badge, Card } from '@/components/ui/Primitives';
import { formatCurrency, formatDateBr, formatDateTimeBr } from '@/lib/masks';
import type {
  BonusInstallmentRecord,
  PersonRecord,
  SaleRecord,
} from '@/types/domain';

interface NetworkDetailsGridProps {
  people: PersonRecord[];
  isFocused: boolean;
  focusPersonId: string | null;
  relativeLevelsMap: Map<string, number>;
  globalLevelsMap: Map<string, number>;
  descendantsMap: Map<string, number>;
  personById: Map<string, PersonRecord>;
  salesByBuyer: Map<string, SaleRecord[]>;
  installmentsBySale: Map<string, BonusInstallmentRecord[]>;
  onOpenPerson: (person: PersonRecord) => void;
  onFocusLine: (person: PersonRecord) => void;
}

/** Detailed card grid view for paginated network participants. */
export function NetworkDetailsGrid({
  people,
  isFocused,
  focusPersonId,
  relativeLevelsMap,
  globalLevelsMap,
  descendantsMap,
  personById,
  salesByBuyer,
  installmentsBySale,
  onOpenPerson,
  onFocusLine,
}: NetworkDetailsGridProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {people.map((person) => {
        const parent = person.parent_id ? personById.get(person.parent_id) : null;
        const personSales = salesByBuyer.get(person.id) ?? [];
        const totalCredit = personSales.reduce((acc, s) => acc + Number(s.credit_value), 0);
        const totalBonus = personSales.reduce((acc, s) => acc + Number(s.bonus_total), 0);
        const allInst = personSales.flatMap((s) => installmentsBySale.get(s.id) ?? []);
        const paidInst = allInst.filter((i) => i.is_paid).length;
        const desc = descendantsMap.get(person.id) ?? 0;
        const rel = relativeLevelsMap.get(person.id) ?? 0;
        const glob = globalLevelsMap.get(person.id) ?? 0;
        const canFocus = desc > 0 && !person.is_root && person.id !== focusPersonId;

        return (
          <Card key={person.id} className="p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone="neutral">
                    {isFocused && rel > 0 ? `Linha ${rel} (N${glob})` : `Nível ${glob}`}
                  </Badge>
                  <Badge tone="neutral">{person.role_name}</Badge>
                  {desc > 0 && <Badge tone="primary">+{desc} na rede</Badge>}
                  {person.funnel_stage === 'cold' && <Badge tone="warning">Geladeira</Badge>}
                  {person.is_promoted_consultant && !person.is_root && (
                    <Badge tone="primary">Consultor Oficial</Badge>
                  )}
                </div>
                <h3 className="mt-2 text-base font-semibold text-[var(--color-text)]">
                  {person.full_name}
                </h3>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Origem: {parent ? parent.full_name : 'Raiz'} · Cadastro:{' '}
                  {formatDateTimeBr(person.created_at)}
                </p>
                {(person.loss_reason || person.next_followup_at) && (
                  <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                    {person.loss_reason ? `Motivo: ${person.loss_reason}` : ''}
                    {person.loss_reason && person.next_followup_at ? ' · ' : ''}
                    {person.next_followup_at
                      ? `Retorno: ${formatDateBr(person.next_followup_at)}`
                      : ''}
                  </p>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {canFocus && (
                  <button
                    type="button"
                    onClick={() => onFocusLine(person)}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-primary)] bg-[var(--color-primary-soft)] px-3 text-xs font-medium text-[var(--color-primary)] cursor-pointer"
                  >
                    <GitFork className="h-3.5 w-3.5" />
                    Ver linha
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenPerson(person)}
                  className="min-h-[44px] rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3 text-xs font-medium cursor-pointer"
                >
                  Editar
                </button>
              </div>
            </div>

            {(person.tags ?? []).length > 0 && (
              <div className="flex flex-wrap gap-1">
                {person.tags.map((tag) => (
                  <Badge key={tag} tone="neutral">
                    #{tag}
                  </Badge>
                ))}
              </div>
            )}

            <div className="grid grid-cols-3 gap-2 rounded-[var(--radius-md)] bg-[var(--color-surface-elevated)] p-3 text-xs">
              <div>
                <p className="text-[var(--color-text-muted)]">Vendas</p>
                <p className="font-semibold text-[var(--color-text)]">
                  {formatCurrency(totalCredit)}
                </p>
              </div>
              <div>
                <p className="text-[var(--color-text-muted)]">Bônus gerado</p>
                <p className="font-semibold text-[var(--color-primary)]">
                  {formatCurrency(totalBonus)}
                </p>
              </div>
              <div>
                <p className="text-[var(--color-text-muted)]">Parcelas</p>
                <p className="font-semibold text-[var(--color-success)]">
                  {allInst.length > 0 ? `${paidInst}/${allInst.length} pagas` : '—'}
                </p>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
