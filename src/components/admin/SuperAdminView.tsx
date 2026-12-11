'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CalendarPlus,
  CheckCircle2,
  Clock,
  PauseCircle,
  Search,
  Shield,
  Users,
} from 'lucide-react';
import { Badge, Button, Card, EmptyState } from '@/components/ui/Primitives';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { SuperAdminEditModal } from '@/components/admin/SuperAdminEditModal';
import { formatCurrency, formatDateBr } from '@/lib/masks';
import type { AdminTenantOverview, PlanStatus } from '@/types/domain';

type AdminFilter = 'all' | 'active' | 'trial' | 'expired' | 'suspended';

const STATUS_BADGE: Record<
  PlanStatus,
  { label: string; tone: 'success' | 'primary' | 'warning' | 'error' }
> = {
  active: { label: 'Ativo (Anual)', tone: 'success' },
  trial: { label: 'Trial', tone: 'primary' },
  expired: { label: 'Expirado', tone: 'warning' },
  suspended: { label: 'Suspenso', tone: 'error' },
};

/** Super Admin Console (/admin): manage all Indike tenants and annual validity. */
export function SuperAdminView() {
  const [items, setItems] = useState<AdminTenantOverview[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<AdminFilter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const [editing, setEditing] = useState<AdminTenantOverview | null>(null);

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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (filter !== 'all' && item.subscription.status !== filter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.owner_email.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        (item.billing_notes ?? '').toLowerCase().includes(q)
      );
    });
  }, [items, search, filter]);

  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <BrandLogo variant="wordmark" heightClass="h-7" priority />
            <Badge tone="primary">
              <Shield className="h-3 w-3" /> Super Admin
            </Badge>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3.5 text-sm font-medium text-[var(--color-text)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao meu painel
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

        <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
            <input
              type="search"
              placeholder="Buscar por e-mail, operação ou anotação..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="min-h-[44px] w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] pl-9 pr-3 text-sm"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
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
                className={`min-h-[44px] rounded-[var(--radius-full)] px-3.5 text-xs font-medium border cursor-pointer ${
                  filter === key
                    ? 'bg-[var(--color-primary)] text-[var(--color-text-inverse)] border-transparent'
                    : 'bg-[var(--color-surface-elevated)] text-[var(--color-text)] border-[var(--color-border)]'
                }`}
              >
                {label}
              </button>
            ))}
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
          <div className="grid gap-3">
            {filtered.map((item) => {
              const badge = STATUS_BADGE[item.subscription.status];
              const isBusy = busyId === item.id;
              return (
                <Card
                  key={item.id}
                  className="px-4 py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-[var(--color-text)] truncate">
                        {item.name}
                      </span>
                      <Badge tone={badge.tone}>{badge.label}</Badge>
                      {item.subscription.daysRemaining > 0 && (
                        <Badge tone="neutral">
                          <Clock className="h-3 w-3" /> {item.subscription.daysRemaining}d
                        </Badge>
                      )}
                      <code className="text-[11px] font-mono text-[var(--color-text-muted)]">
                        {item.slug}
                      </code>
                    </div>
                    <p className="text-xs text-[var(--color-text-muted)] truncate">
                      {item.owner_email} · Vence{' '}
                      <strong className="text-[var(--color-text)]">
                        {formatDateBr(item.plan_expires_at)}
                      </strong>
                      {item.last_payment_at
                        ? ` · Pago ${formatDateBr(item.last_payment_at)}`
                        : ''}
                      {' · '}Rede: <strong>{item.people_count}</strong> · Vendas:{' '}
                      <strong>{item.sales_count}</strong> ({formatCurrency(item.sales_volume)})
                    </p>
                    {item.billing_notes && (
                      <p className="text-xs text-[var(--color-primary)] truncate">
                        Obs.: {item.billing_notes}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap lg:flex-nowrap items-center gap-1.5 shrink-0">
                    <Button
                      variant="primary"
                      className="px-3 text-xs whitespace-nowrap"
                      disabled={isBusy}
                      title="Ativar ou renovar plano anual (+365 dias)"
                      onClick={() =>
                        runQuickAction(
                          item,
                          'activate_year',
                          `Plano anual (+365 dias) ativado para ${item.name}.`,
                        )
                      }
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      +1 Ano
                    </Button>
                    <Button
                      variant="secondary"
                      className="px-3 text-xs whitespace-nowrap"
                      disabled={isBusy}
                      title="Adicionar 30 dias de degustação"
                      onClick={() =>
                        runQuickAction(
                          item,
                          'extend_trial_30d',
                          `+30 dias de degustação liberados para ${item.name}.`,
                        )
                      }
                    >
                      <CalendarPlus className="h-3.5 w-3.5" />
                      +30d
                    </Button>
                    <Button
                      variant="secondary"
                      className="px-3 text-xs whitespace-nowrap"
                      disabled={isBusy}
                      title="Adicionar 7 dias de teste"
                      onClick={() =>
                        runQuickAction(
                          item,
                          'extend_trial_7d',
                          `+7 dias de teste adicionados para ${item.name}.`,
                        )
                      }
                    >
                      +7d
                    </Button>
                    <Button
                      variant="secondary"
                      className="px-3 text-xs whitespace-nowrap"
                      disabled={isBusy}
                      onClick={() => setEditing(item)}
                    >
                      Editar
                    </Button>
                    {item.subscription.status !== 'suspended' && (
                      <Button
                        variant="danger"
                        className="px-3 text-xs whitespace-nowrap"
                        disabled={isBusy}
                        onClick={() =>
                          runQuickAction(item, 'suspend', `Acesso de ${item.name} suspenso.`)
                        }
                      >
                        <PauseCircle className="h-3.5 w-3.5" />
                        Suspender
                      </Button>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </main>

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
