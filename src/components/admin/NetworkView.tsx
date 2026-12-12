'use client';

import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { Button, Card, EmptyState } from '@/components/ui/Primitives';
import { ArchivedPeopleModal } from '@/components/admin/ArchivedPeopleModal';
import { NetworkDetailsGrid } from '@/components/admin/NetworkDetailsGrid';
import { NetworkFocusBar } from '@/components/admin/NetworkFocusBar';
import { NetworkListTable } from '@/components/admin/NetworkListTable';
import {
  NETWORK_FILTER_PILLS,
  NetworkToolbar,
  type NetworkFilter,
  type NetworkViewMode,
} from '@/components/admin/NetworkToolbar';
import { NetworkTreePanel } from '@/components/admin/NetworkTreePanel';
import {
  buildChildrenMap,
  collectSubtree,
  computeDescendantsCount,
  computeLevelsMap,
  countByLevel,
  getAncestorTrail,
} from '@/lib/tree';
import { printNetworkReport } from '@/lib/networkPrint';
import type {
  BonusInstallmentRecord,
  PersonRecord,
  SaleRecord,
} from '@/types/domain';

const PAGE_SIZE = 30;

interface NetworkViewProps {
  tenantName: string;
  people: PersonRecord[];
  sales: SaleRecord[];
  installments: BonusInstallmentRecord[];
  searchQuery: string;
  onOpenPerson: (person: PersonRecord) => void;
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

/** Network explorer with sub-tree line focus, level filter, clean A4 print, and 3 view modes. */
export function NetworkView({
  tenantName,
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
  const [selectedLevel, setSelectedLevel] = useState('');
  const [focusPersonId, setFocusPersonId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<NetworkViewMode>('list');
  const [page, setPage] = useState(1);
  const [archivedOpen, setArchivedOpen] = useState(false);

  const globalLevelsMap = useMemo(() => computeLevelsMap(people), [people]);
  const descendantsMap = useMemo(() => computeDescendantsCount(people), [people]);
  const childrenMap = useMemo(() => buildChildrenMap(people), [people]);
  const personById = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);

  const focusPerson = useMemo(() => {
    if (!focusPersonId) return null;
    const found = personById.get(focusPersonId) ?? null;
    return found && !found.is_root ? found : null;
  }, [focusPersonId, personById]);

  const { scopePeople, relativeLevelsMap } = useMemo(() => {
    if (!focusPerson) {
      return { scopePeople: people, relativeLevelsMap: globalLevelsMap };
    }
    const { subtreePeople, relativeLevelsMap: relMap } = collectSubtree(people, focusPerson.id);
    return { scopePeople: subtreePeople, relativeLevelsMap: relMap };
  }, [focusPerson, people, globalLevelsMap]);

  const levelSummary = useMemo(
    () => countByLevel(scopePeople, relativeLevelsMap),
    [scopePeople, relativeLevelsMap],
  );
  const focusGlobalLevel = focusPerson ? globalLevelsMap.get(focusPerson.id) ?? 0 : 0;
  const focusTrail = useMemo(
    () => (focusPerson ? getAncestorTrail(personById, focusPerson.id) : []),
    [focusPerson, personById],
  );

  const availableTags = useMemo(() => {
    const set = new Set<string>();
    for (const p of scopePeople) {
      for (const tag of p.tags ?? []) set.add(tag);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [scopePeople]);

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
    const targetLevel = selectedLevel ? Number(selectedLevel) : null;

    return scopePeople.filter((person) => {
      const isScopeRoot = focusPerson ? person.id === focusPerson.id : person.is_root;
      if (isScopeRoot && filter !== 'all' && filter !== 'active' && targetLevel === null) {
        return false;
      }
      if (targetLevel !== null && (relativeLevelsMap.get(person.id) ?? 0) !== targetLevel) {
        return false;
      }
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
  }, [
    scopePeople,
    focusPerson,
    searchQuery,
    filter,
    selectedTag,
    selectedLevel,
    relativeLevelsMap,
    salesByBuyer,
    pendingBeneficiaryIds,
  ]);

  useEffect(() => {
    setPage(1);
  }, [filter, selectedTag, selectedLevel, focusPersonId, searchQuery, viewMode]);

  function handleSelectFocus(nextPersonId: string | null) {
    setFocusPersonId(nextPersonId);
    setSelectedLevel('');
    setSelectedTag('');
    setPage(1);
  }

  function handlePrint() {
    const activePillLabel = NETWORK_FILTER_PILLS.find((p) => p.key === filter)?.label ?? 'Todos';
    const parts = [activePillLabel];
    if (selectedLevel) {
      parts.push(
        focusPerson
          ? `Linha ${selectedLevel} (N${focusGlobalLevel + Number(selectedLevel)} geral)`
          : `Linha ${selectedLevel}`,
      );
    }
    if (selectedTag) parts.push(`Tag #${selectedTag}`);
    if (searchQuery.trim()) parts.push(`Busca: "${searchQuery.trim()}"`);

    printNetworkReport({
      tenantName,
      viewMode,
      focusPerson,
      filterSummary: parts.join(' · '),
      filteredPeople,
      rootNodes,
      childrenMap,
      personById,
      relativeLevelsMap,
      globalLevelsMap,
      descendantsMap,
      salesByBuyer,
      matchedIds,
    });
  }

  const totalPages = Math.max(1, Math.ceil(filteredPeople.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const paginatedPeople = filteredPeople.slice(startIdx, startIdx + PAGE_SIZE);
  const matchedIds = useMemo(() => new Set(filteredPeople.map((p) => p.id)), [filteredPeople]);
  const rootNodes = focusPerson
    ? [focusPerson]
    : people.filter((p) => p.is_root || !p.parent_id);
  const coldCount = useMemo(
    () =>
      scopePeople.filter(
        (p) => (focusPerson ? p.id !== focusPerson.id : !p.is_root) && p.funnel_stage === 'cold',
      ).length,
    [scopePeople, focusPerson],
  );

  return (
    <div className="space-y-4">
      {focusPerson && (
        <NetworkFocusBar
          focusPerson={focusPerson}
          focusGlobalLevel={focusGlobalLevel}
          descendantsCount={descendantsMap.get(focusPerson.id) ?? 0}
          trail={focusTrail}
          onSelectPerson={handleSelectFocus}
        />
      )}

      <NetworkToolbar
        filter={filter}
        coldCount={coldCount}
        selectedLevel={selectedLevel}
        selectedTag={selectedTag}
        viewMode={viewMode}
        isFocused={Boolean(focusPerson)}
        focusGlobalLevel={focusGlobalLevel}
        levelSummary={levelSummary}
        availableTags={availableTags}
        onFilterChange={setFilter}
        onLevelChange={setSelectedLevel}
        onTagChange={setSelectedTag}
        onViewModeChange={setViewMode}
        onPrint={handlePrint}
        onOpenArchived={() => setArchivedOpen(true)}
      />

      {filteredPeople.length === 0 && viewMode !== 'tree' ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="Nenhum participante encontrado"
          description="Ajuste os filtros ou a busca acima, ou clique em + Novo Cadastro."
        />
      ) : viewMode === 'list' ? (
        <NetworkListTable
          people={paginatedPeople}
          isFocused={Boolean(focusPerson)}
          focusPersonId={focusPerson?.id ?? null}
          relativeLevelsMap={relativeLevelsMap}
          globalLevelsMap={globalLevelsMap}
          descendantsMap={descendantsMap}
          salesByBuyer={salesByBuyer}
          onOpenPerson={onOpenPerson}
          onFocusLine={(p) => handleSelectFocus(p.id)}
        />
      ) : viewMode === 'details' ? (
        <NetworkDetailsGrid
          people={paginatedPeople}
          isFocused={Boolean(focusPerson)}
          focusPersonId={focusPerson?.id ?? null}
          relativeLevelsMap={relativeLevelsMap}
          globalLevelsMap={globalLevelsMap}
          descendantsMap={descendantsMap}
          personById={personById}
          salesByBuyer={salesByBuyer}
          installmentsBySale={installmentsBySale}
          onOpenPerson={onOpenPerson}
          onFocusLine={(p) => handleSelectFocus(p.id)}
        />
      ) : (
        <NetworkTreePanel
          rootNodes={rootNodes}
          scopePeople={scopePeople}
          isFocused={Boolean(focusPerson)}
          focusPersonId={focusPerson?.id ?? null}
          focusGlobalLevel={focusGlobalLevel}
          childrenMap={childrenMap}
          relativeLevelsMap={relativeLevelsMap}
          globalLevelsMap={globalLevelsMap}
          descendantsMap={descendantsMap}
          levelSummary={levelSummary}
          salesByBuyer={salesByBuyer}
          matchedIds={matchedIds}
          onOpenPerson={onOpenPerson}
          onFocusLine={(p) => handleSelectFocus(p.id)}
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
