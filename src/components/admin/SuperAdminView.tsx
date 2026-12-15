'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Search, Shield, Users } from 'lucide-react';
import { Badge, Button, Card, EmptyState } from '@/components/ui/Primitives';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { SuperAdminDetailModal } from '@/components/admin/SuperAdminDetailModal';
import { SuperAdminEditModal } from '@/components/admin/SuperAdminEditModal';
import { SuperAdminExpiringBar } from '@/components/admin/SuperAdminExpiringBar';
import { SuperAdminTenantCard } from '@/components/admin/SuperAdminTenantCard';
import type { AdminTenantOverview, PlanStatus } from '@/types/domain';

type AdminFilter = 'all' | 'active' | 'trial' | 'expired' | 'suspended';

/** Super Admin Console (/admin): manage all Indike tenants and annual validity. */
export function SuperAdminView() {
  const [items, setItems] = useState<AdminTenantOverview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<AdminFilter>('all');
  const [selectedState, setSelectedState] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const [editing, setEditing] = useState<AdminTenantOverview | null>(null);
  const [inspecting, setInspecting] = useState<AdminTenantOverview | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((curr) => (curr === msg ? '' : curr)), 3000);
  }, []);

  const loadTenants = useCallback(async () => {
    setError('');
    try {
      const response = await fetch('/api/v1/admin/tenants');
      const json = await response.json();
      if (!response.ok) {
        setError(json.error || 'Erro ao carregar consultores.');
        return;
      }
      setItems((json.data?.items ?? []) as AdminTenantOverview[]);
    } catch {
      setError('Falha de conexão ao carregar consultores.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTenants();
  }, [loadTenants]);

  async function runQuickAction(
    tenant: AdminTenantOverview,
    action: 'activate_year' | 'extend_trial_7d' | 'extend_trial_30d' | 'suspend',
    successMessage: string,
  ) {
    setBusyId(tenant.id);
    try {
      const response = await fetch(`/api/v1/admin/tenants/${tenant.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      if (!response.ok) {
        notify('Não foi possível atualizar esta conta.');
        return;
      }
      await loadTenants();
      notify(successMessage);
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveCustom(payload: {
    plan_status: PlanStatus;
    plan_expires_at: string;
    billing_notes: string;
  }) {
    if (!editing) return;
    setBusyId(editing.id);
    try {
      const response = await fetch(`/api/v1/admin/tenants/${editing.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'custom', ...payload }),
      });
      if (!response.ok) {
        notify('Erro ao salvar alterações.');
        return;
      }
      setEditing(null);
      await loadTenants();
      notify('Assinatura e anotações atualizadas.');
    } finally {
      setBusyId(null);
    }
  }

  const counts = useMemo(() => {
    let active = 0;
    let trial = 0;
    let blocked = 0;
    for (const item of items) {
      if (item.subscription.status === 'active') active += 1;
      else if (item.subscription.status === 'trial') trial += 1;
      else blocked += 1;
    }
    return { total: items.length, active, trial, blocked };
  }, [items]);

  const availableStates = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      if (item.owner_state) set.add(item.owner_state);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [items]);

  const availableCities = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      if (selectedState && item.owner_state !== selectedState) continue;
      if (item.owner_city) set.add(item.owner_city);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [items, selectedState]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const digitsQ = q.replace(/\D/g, '');
    return items.filter((item) => {
      if (filter !== 'all' && item.subscription.status !== filter) return false;
      if (selectedState && item.owner_state !== selectedState) return false;
      if (selectedCity && item.owner_city !== selectedCity) return false;
      if (!q) return true;
      const hitText =
        item.name.toLowerCase().includes(q) ||
        item.owner_name.toLowerCase().includes(q) ||
        item.owner_email.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        (item.company_name ?? '').toLowerCase().includes(q) ||
        (item.owner_city ?? '').toLowerCase().includes(q) ||
        (item.owner_state ?? '').toLowerCase().includes(q) ||
        (item.billing_notes ?? '').toLowerCase().includes(q);
      const hitPhone = digitsQ.length >= 3 && (item.owner_phone ?? '').includes(digitsQ);
      return hitText || hitPhone;
    });
  }, [items, search, filter, selectedState, selectedCity]);

  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3">
          <div className="flex items-center gap-2 min-w-0">
            <span className="sm:hidden">
              <BrandLogo variant="icon" heightClass="h-7" priority />
            </span>
            <span className="hidden sm:inline-flex">
              <BrandLogo variant="wordmark" heightClass="h-7" priority />
            </span>
            <Badge tone="primary">
              <Shield className="h-3 w-3" /> Super Admin
            </Badge>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex min-h-[40px] sm:min-h-[44px] shrink-0 items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3 sm:px-3.5 text-xs sm:text-sm font-medium text-[var(--color-text)]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span className="sm:hidden">Meu painel</span>
            <span className="hidden sm:inline">Voltar ao meu painel</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <Card className="p-4">
            <p className="text-xs text-[var(--color-text-muted)]">Total de Consultores</p>
            <p className="mt-1 text-2xl font-bold">{counts.total}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-[var(--color-text-muted)]">Ativos (Anual)</p>
            <p className="mt-1 text-2xl font-bold text-[var(--color-success)]">{counts.active}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-[var(--color-text-muted)]">Em Período de Teste</p>
            <p className="mt-1 text-2xl font-bold text-[var(--color-primary)]">{counts.trial}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs text-[var(--color-text-muted)]">Expirados / Suspensos</p>
            <p className="mt-1 text-2xl font-bold text-[var(--color-warning)]">{counts.blocked}</p>
          </Card>
        </section>

        {!isLoading && !error && (
          <SuperAdminExpiringBar tenants={items} onInspect={setInspecting} />
        )}

        <Card className="p-3.5 space-y-2.5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div className="relative flex-1 lg:max-w-md min-w-0">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
              <input
                type="search"
                placeholder="Buscar nome, e-mail, WhatsApp, cidade, empresa..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="min-h-[42px] sm:min-h-[38px] w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] pl-9 pr-3 text-sm sm:text-xs"
              />
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
              <select
                aria-label="Filtrar por estado"
                value={selectedState}
                onChange={(e) => {
                  setSelectedState(e.target.value);
                  setSelectedCity('');
                }}
                className="min-h-[42px] sm:min-h-[38px] w-full sm:w-auto rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-xs"
              >
                <option value="">Todos os estados</option>
                {availableStates.map((uf) => (
                  <option key={uf} value={uf}>
                    Estado: {uf}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filtrar por cidade"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                disabled={availableCities.length === 0}
                className="min-h-[42px] sm:min-h-[38px] w-full sm:w-auto rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-xs disabled:opacity-50"
              >
                <option value="">Todas as cidades</option>
                {availableCities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              {/* Mobile: seletor único de status */}
              <select
                aria-label="Filtrar por status da assinatura"
                value={filter}
                onChange={(e) => setFilter(e.target.value as AdminFilter)}
                className="col-span-2 sm:hidden min-h-[42px] w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-xs font-medium"
              >
                <option value="all">Status: Todos</option>
                <option value="active">Status: Ativos (Anual)</option>
                <option value="trial">Status: Em Trial</option>
                <option value="expired">Status: Expirados</option>
                <option value="suspended">Status: Suspensos</option>
              </select>

              {/* Desktop: pílulas rápidas */}
              <div className="hidden sm:flex flex-wrap gap-1.5">
                {(
                  [
                    ['all', 'Todos'],
                    ['active', 'Ativos'],
                    ['trial', 'Trial'],
                    ['expired', 'Expirados'],
                    ['suspended', 'Suspensos'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilter(key)}
                    className={`min-h-[34px] rounded-[var(--radius-full)] px-3 text-xs font-medium border cursor-pointer ${
                      filter === key
                        ? 'bg-[var(--color-primary)] text-[var(--color-text-inverse)] border-transparent'
                        : 'bg-[var(--color-surface-elevated)] text-[var(--color-text)] border-[var(--color-border)]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </Card>

        {isLoading ? (
          <Card className="p-8 text-center text-sm text-[var(--color-text-muted)]">
            Carregando consultores...
          </Card>
        ) : error ? (
          <Card className="p-6 text-center space-y-3">
            <p className="text-sm text-[var(--color-error)]">{error}</p>
            <Button variant="secondary" onClick={loadTenants}>
              Tentar novamente
            </Button>
          </Card>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Users className="h-5 w-5" />}
            title="Nenhum consultor encontrado"
            description="Ajuste os filtros ou aguarde novos cadastros no Indike."
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => (
              <SuperAdminTenantCard
                key={item.id}
                item={item}
                isBusy={busyId === item.id}
                onInspect={setInspecting}
                onEdit={setEditing}
                onQuickAction={runQuickAction}
              />
            ))}
          </div>
        )}
      </main>

      <SuperAdminDetailModal
        tenant={inspecting}
        onClose={() => setInspecting(null)}
        onEdit={(t) => setEditing(t)}
      />

      <SuperAdminEditModal
        tenant={editing}
        isBusy={Boolean(busyId)}
        onClose={() => setEditing(null)}
        onSave={handleSaveCustom}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 rounded-[var(--radius-md)] bg-[var(--color-secondary)] px-4 py-3 text-sm font-medium text-[var(--color-text-inverse)]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
