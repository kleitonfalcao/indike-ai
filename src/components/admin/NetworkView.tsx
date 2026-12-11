'use client';

import { useMemo, useState } from 'react';
import { GitFork, LayoutGrid, List, Users } from 'lucide-react';
import { Badge, Card, EmptyState } from '@/components/ui/Primitives';
import { NetworkTreePanel } from '@/components/admin/NetworkTreePanel';
import {
  buildChildrenMap,
  computeDescendantsCount,
  computeLevelsMap,
  countByLevel,
} from '@/lib/tree';
import { formatCurrency, formatDateTimeBr, formatPhone } from '@/lib/masks';
import { FUNNEL_STAGE_LABELS } from '@/lib/constants';
import type {
  BonusInstallmentRecord,
  PersonRecord,
  SaleRecord,
} from '@/types/domain';

type NetworkFilter =
  | 'all'
  | 'no_contact'
  | 'buyer'
  | 'sold'
  | 'bonus_pending'
  | 'promoted';

type ViewMode = 'list' | 'details' | 'tree';

interface NetworkViewProps {
  people: PersonRecord[];
  sales: SaleRecord[];
  installments: BonusInstallmentRecord[];
  searchQuery: string;
  onOpenPerson: (person: PersonRecord) => void;
}

const FILTER_PILLS: Array<{ key: NetworkFilter; label: string }> = [
  { key: 'all', label: 'Todos' },
  { key: 'no_contact', label: 'Sem Contato' },
  { key: 'buyer', label: 'Quer Comprar' },
  { key: 'sold', label: 'Venda Realizada' },
  { key: 'bonus_pending', label: 'Bônus a Pagar' },
  { key: 'promoted', label: 'Viraram Consultores' },
];

/** Network explorer with 6 quick filter pills and 3 modes: List, Details, and Visual Tree. */
export function NetworkView({
  people,
  sales,
  installments,
  searchQuery,
  onOpenPerson,
}: NetworkViewProps) {
  const [filter, setFilter] = useState<NetworkFilter>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('list');

  const levelsMap = useMemo(() => computeLevelsMap(people), [people]);
  const descendantsMap = useMemo(() => computeDescendantsCount(people), [people]);
  const childrenMap = useMemo(() => buildChildrenMap(people), [people]);
  const personById = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const levelSummary = useMemo(() => countByLevel(people, levelsMap), [people, levelsMap]);

  const salesByBuyer = useMemo(() => {
    const map = new Map<string, SaleRecord[]>();
    for (const sale of sales) {
      if (sale.status === 'cancelled') continue;
      const arr = map.get(sale.buyer_person_id) ?? [];
      arr.push(sale);
      map.set(sale.buyer_person_id, arr);
    }
    return map;
  }, [sales]);

  const pendingBeneficiaryIds = useMemo(() => {
    const set = new Set<string>();
    for (const inst of installments) {
      if (!inst.is_cancelled && !inst.is_paid && inst.beneficiary_person_id) {
        set.add(inst.beneficiary_person_id);
      }
    }
    return set;
  }, [installments]);

  const installmentsBySale = useMemo(() => {
    const map = new Map<string, BonusInstallmentRecord[]>();
    for (const inst of installments) {
      if (inst.is_cancelled) continue;
      const arr = map.get(inst.sale_id) ?? [];
      arr.push(inst);
      map.set(inst.sale_id, arr);
    }
    return map;
  }, [installments]);

  const filteredPeople = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const digitsQ = q.replace(/\D/g, '');

    return people.filter((person) => {
      if (person.is_root && filter !== 'all') return false;
      if (q) {
        const hitText =
          person.full_name.toLowerCase().includes(q) ||
          (person.email ?? '').toLowerCase().includes(q) ||
          person.referral_code.toLowerCase().includes(q);
        const hitDigits =
          digitsQ.length >= 2 &&
          (person.phone.includes(digitsQ) || (person.cpf ?? '').includes(digitsQ));
        if (!hitText && !hitDigits) return false;
      }

      if (filter === 'no_contact') return !person.contacted || person.funnel_stage === 'new';
      if (filter === 'buyer') return person.intent === 'buyer';
      if (filter === 'sold') return (salesByBuyer.get(person.id)?.length ?? 0) > 0;
      if (filter === 'bonus_pending') return pendingBeneficiaryIds.has(person.id);
      if (filter === 'promoted') return person.is_promoted_consultant;
      return true;
    });
  }, [people, searchQuery, filter, salesByBuyer, pendingBeneficiaryIds]);

  const matchedIds = useMemo(() => new Set(filteredPeople.map((p) => p.id)), [filteredPeople]);
  const rootNodes = people.filter((p) => p.is_root || !p.parent_id);

  return (
    <div className="space-y-4">
      <Card className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtros rápidos da rede">
          {FILTER_PILLS.map((pill) => (
            <button
              key={pill.key}
              type="button"
              onClick={() => setFilter(pill.key)}
              className={`min-h-[44px] rounded-[var(--radius-full)] px-3.5 text-xs font-medium border cursor-pointer ${
                filter === pill.key
                  ? 'bg-[var(--color-primary)] text-[var(--color-text-inverse)] border-transparent'
                  : 'bg-[var(--color-surface-elevated)] text-[var(--color-text)] border-[var(--color-border)]'
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className="flex gap-1.5 shrink-0" role="group" aria-label="Modo de visualização">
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
              onClick={() => setViewMode(mode)}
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
      </Card>

      {filteredPeople.length === 0 && viewMode !== 'tree' ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="Nenhum participante encontrado"
          description="Ajuste os filtros ou a busca acima, ou clique em + Novo Cadastro."
        />
      ) : viewMode === 'list' ? (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-[var(--color-border)] text-xs text-[var(--color-text-muted)]">
                <th className="px-4 py-3 font-medium">Nível / Papel</th>
                <th className="px-4 py-3 font-medium">Nome</th>
                <th className="px-4 py-3 font-medium">WhatsApp</th>
                <th className="px-4 py-3 font-medium">Rede</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {filteredPeople.map((person) => {
                const personSales = salesByBuyer.get(person.id) ?? [];
                return (
                  <tr
                    key={person.id}
                    onClick={() => onOpenPerson(person)}
                    className="hover:bg-[var(--color-surface-elevated)] cursor-pointer"
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <Badge tone="neutral">N{levelsMap.get(person.id) ?? 0}</Badge>
                        <span className="text-xs text-[var(--color-text-muted)]">
                          {person.role_name}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-[var(--color-text)]">{person.full_name}</p>
                      <p className="text-xs font-mono text-[var(--color-text-muted)]">
                        {person.referral_code}
                      </p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs">
                      {person.is_root ? 'Raiz' : formatPhone(person.phone)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge tone="neutral">+{descendantsMap.get(person.id) ?? 0}</Badge>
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
                        <Badge tone="neutral">{FUNNEL_STAGE_LABELS[person.funnel_stage]}</Badge>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Card>
      ) : viewMode === 'details' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPeople.map((person) => {
            const parent = person.parent_id ? personById.get(person.parent_id) : null;
            const personSales = salesByBuyer.get(person.id) ?? [];
            const totalCredit = personSales.reduce((acc, s) => acc + Number(s.credit_value), 0);
            const totalBonus = personSales.reduce((acc, s) => acc + Number(s.bonus_total), 0);
            const allInst = personSales.flatMap((s) => installmentsBySale.get(s.id) ?? []);
            const paidInst = allInst.filter((i) => i.is_paid).length;

            return (
              <Card key={person.id} className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="neutral">Nível {levelsMap.get(person.id) ?? 0}</Badge>
                      <Badge tone="neutral">{person.role_name}</Badge>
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
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenPerson(person)}
                    className="min-h-[44px] rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3 text-xs font-medium cursor-pointer"
                  >
                    Editar
                  </button>
                </div>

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
      ) : (
        <NetworkTreePanel
          rootNodes={rootNodes}
          childrenMap={childrenMap}
          levelsMap={levelsMap}
          descendantsMap={descendantsMap}
          levelSummary={levelSummary}
          salesByBuyer={salesByBuyer}
          matchedIds={matchedIds}
          onOpenPerson={onOpenPerson}
        />
      )}
    </div>
  );
}
