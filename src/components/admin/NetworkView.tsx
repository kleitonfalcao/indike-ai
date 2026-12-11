'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArchiveRestore,
  ChevronLeft,
  ChevronRight,
  GitFork,
  LayoutGrid,
  List,
  Users,
} from 'lucide-react';
import { Badge, Button, Card, EmptyState } from '@/components/ui/Primitives';
import { ArchivedPeopleModal } from '@/components/admin/ArchivedPeopleModal';
import { NetworkDetailsGrid } from '@/components/admin/NetworkDetailsGrid';
import { NetworkTreePanel } from '@/components/admin/NetworkTreePanel';
import {
  buildChildrenMap,
  computeDescendantsCount,
  computeLevelsMap,
  countByLevel,
} from '@/lib/tree';
import { formatPhone } from '@/lib/masks';
import { FUNNEL_STAGE_LABELS } from '@/lib/constants';
import type {
  BonusInstallmentRecord,
  PersonRecord,
  SaleRecord,
} from '@/types/domain';

type NetworkFilter =
  | 'active'
  | 'cold'
  | 'all'
  | 'no_contact'
  | 'buyer'
  | 'sold'
  | 'bonus_pending'
  | 'promoted';

type ViewMode = 'list' | 'details' | 'tree';

const PAGE_SIZE = 30;

interface NetworkViewProps {
  people: PersonRecord[];
  sales: SaleRecord[];
  installments: BonusInstallmentRecord[];
  searchQuery: string;
  onOpenPerson: (person: PersonRecord) => void;
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

const FILTER_PILLS: Array<{ key: NetworkFilter; label: string }> = [
  { key: 'active', label: 'Ativos' },
  { key: 'cold', label: 'Geladeira (Frios)' },
  { key: 'all', label: 'Todos' },
  { key: 'no_contact', label: 'Sem Contato' },
  { key: 'buyer', label: 'Quer Comprar' },
  { key: 'sold', label: 'Venda Realizada' },
  { key: 'bonus_pending', label: 'Bônus a Pagar' },
  { key: 'promoted', label: 'Viraram Consultores' },
];

/** Network explorer with Active/Cold queue separation, tag filter, pagination, and 3 view modes. */
export function NetworkView({
  people,
  sales,
  installments,
  searchQuery,
  onOpenPerson,
  onRefresh,
  onToast,
}: NetworkViewProps) {
  const [filter, setFilter] = useState<NetworkFilter>('active');
  const [selectedTag, setSelectedTag] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [page, setPage] = useState(1);
  const [archivedOpen, setArchivedOpen] = useState(false);

  const levelsMap = useMemo(() => computeLevelsMap(people), [people]);
  const descendantsMap = useMemo(() => computeDescendantsCount(people), [people]);
  const childrenMap = useMemo(() => buildChildrenMap(people), [people]);
  const personById = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const levelSummary = useMemo(() => countByLevel(people, levelsMap), [people, levelsMap]);

  const availableTags = useMemo(() => {
    const set = new Set<string>();
    for (const p of people) {
      for (const tag of p.tags ?? []) set.add(tag);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [people]);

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
      if (person.is_root && filter !== 'all' && filter !== 'active') return false;
      if (selectedTag && !(person.tags ?? []).includes(selectedTag)) return false;

      if (q) {
        const hitText =
          person.full_name.toLowerCase().includes(q) ||
          (person.email ?? '').toLowerCase().includes(q) ||
          person.referral_code.toLowerCase().includes(q) ||
          (person.tags ?? []).some((t) => t.toLowerCase().includes(q));
        const hitDigits =
          digitsQ.length >= 2 &&
          (person.phone.includes(digitsQ) || (person.cpf ?? '').includes(digitsQ));
        if (!hitText && !hitDigits) return false;
        // Global search always surfaces cold/archived-stage contacts even when filter is "Ativos"
        if (filter === 'active') return true;
      }

      if (filter === 'active') return person.funnel_stage !== 'cold';
      if (filter === 'cold') return person.funnel_stage === 'cold';
      if (filter === 'no_contact') {
        return person.funnel_stage !== 'cold' && (!person.contacted || person.funnel_stage === 'new');
      }
      if (filter === 'buyer') return person.intent === 'buyer';
      if (filter === 'sold') return (salesByBuyer.get(person.id)?.length ?? 0) > 0;
      if (filter === 'bonus_pending') return pendingBeneficiaryIds.has(person.id);
      if (filter === 'promoted') return person.is_promoted_consultant;
      return true;
    });
  }, [people, searchQuery, filter, selectedTag, salesByBuyer, pendingBeneficiaryIds]);

  useEffect(() => {
    setPage(1);
  }, [filter, selectedTag, searchQuery, viewMode]);

  const totalPages = Math.max(1, Math.ceil(filteredPeople.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const paginatedPeople = filteredPeople.slice(startIdx, startIdx + PAGE_SIZE);

  const matchedIds = useMemo(() => new Set(filteredPeople.map((p) => p.id)), [filteredPeople]);
  const rootNodes = people.filter((p) => p.is_root || !p.parent_id);
  const coldCount = useMemo(
    () => people.filter((p) => !p.is_root && p.funnel_stage === 'cold').length,
    [people],
  );

  return (
    <div className="space-y-4">
      <Card className="p-4 flex flex-col gap-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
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
                {pill.key === 'cold' && coldCount > 0 ? ` (${coldCount})` : ''}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {availableTags.length > 0 && (
              <select
                aria-label="Filtrar por etiqueta"
                value={selectedTag}
                onChange={(e) => setSelectedTag(e.target.value)}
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
              onClick={() => setArchivedOpen(true)}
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
          </div>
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
                <th className="px-4 py-3 font-medium">Status &amp; Tags</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {paginatedPeople.map((person) => {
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
                        {person.loss_reason ? ` · ${person.loss_reason}` : ''}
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
        </Card>
      ) : viewMode === 'details' ? (
        <NetworkDetailsGrid
          people={paginatedPeople}
          levelsMap={levelsMap}
          personById={personById}
          salesByBuyer={salesByBuyer}
          installmentsBySale={installmentsBySale}
          onOpenPerson={onOpenPerson}
        />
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

      {viewMode !== 'tree' && filteredPeople.length > PAGE_SIZE && (
        <Card className="p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-[var(--color-text-muted)]">
            Mostrando {startIdx + 1}–{Math.min(startIdx + PAGE_SIZE, filteredPeople.length)} de{' '}
            {filteredPeople.length} contatos (Página {safePage} de {totalPages})
          </span>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-4 w-4" /> Anterior
            </Button>
            <Button
              variant="secondary"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Próxima <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </Card>
      )}
      <ArchivedPeopleModal
        open={archivedOpen}
        onClose={() => setArchivedOpen(false)}
        onRestored={onRefresh}
        onToast={onToast}
      />
    </div>
  );
}
