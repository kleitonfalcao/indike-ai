'use client';

import { useState } from 'react';
import {
  AlertCircle,
  Award,
  CalendarClock,
  CheckCircle2,
  DollarSign,
  PhoneCall,
  ShoppingBag,
  Users,
  Wallet,
} from 'lucide-react';
import { Badge, Button, Card, EmptyState } from '@/components/ui/Primitives';
import {
  DashboardDrilldownModals,
  type DrilldownKey,
} from '@/components/admin/DashboardDrilldownModals';
import {
  TodayAlertsBar,
  type DailyAlertsSummary,
} from '@/components/admin/TodayAlertsBar';
import {
  computeDashboardMetrics,
  type PeriodFilter,
  type PeriodFilterMode,
} from '@/lib/dashboardMetrics';
import { formatCurrency, formatDateBr, formatPhone } from '@/lib/masks';
import { FUNNEL_STAGE_LABELS } from '@/lib/constants';
import type {
  BonusInstallmentRecord,
  PersonRecord,
  SaleRecord,
  VisibleKpis,
} from '@/types/domain';

interface DashboardOverviewProps {
  people: PersonRecord[];
  sales: SaleRecord[];
  installments: BonusInstallmentRecord[];
  visibleKpis: VisibleKpis;
  dailyAlerts: DailyAlertsSummary;
  onOpenPerson: (person: PersonRecord) => void;
  onGoToPayouts: () => void;
}

const MONTH_NAMES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

/** Executive dashboard with period filters, clickable drill-down KPIs, and prospecting queue. */
export function DashboardOverview({
  people,
  sales,
  installments,
  visibleKpis,
  dailyAlerts,
  onOpenPerson,
  onGoToPayouts,
}: DashboardOverviewProps) {
  const now = new Date();
  const [period, setPeriod] = useState<PeriodFilter>({
    mode: 'all',
    year: now.getFullYear(),
    month: now.getMonth() + 1,
  });
  const [drilldown, setDrilldown] = useState<DrilldownKey>(null);

  const metrics = computeDashboardMetrics(people, sales, installments, period);
  const years = Array.from({ length: 5 }, (_, idx) => now.getFullYear() - 2 + idx);

  function setPeriodMode(mode: PeriodFilterMode) {
    setPeriod((prev) => ({ ...prev, mode }));
  }

  return (
    <div className="space-y-6">
      <TodayAlertsBar
        alerts={dailyAlerts}
        onGoToPayouts={onGoToPayouts}
        onGoToQueue={() => {
          document.getElementById('prospecting-queue')?.scrollIntoView({ behavior: 'smooth' });
        }}
      />

      <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtro de período">
          {(
            [
              ['all', 'Todo o Período'],
              ['month', 'Mensal'],
              ['year', 'Anual'],
            ] as const
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => setPeriodMode(mode)}
              className={`min-h-[44px] rounded-[var(--radius-md)] px-3.5 text-sm font-medium border cursor-pointer ${
                period.mode === mode
                  ? 'bg-[var(--color-primary)] text-[var(--color-text-inverse)] border-transparent'
                  : 'bg-[var(--color-surface-elevated)] text-[var(--color-text)] border-[var(--color-border)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {period.mode !== 'all' && (
          <div className="flex flex-wrap items-center gap-2">
            {period.mode === 'month' && (
              <select
                aria-label="Selecionar mês"
                value={period.month}
                onChange={(e) => setPeriod((p) => ({ ...p, month: Number(e.target.value) }))}
                className="min-h-[44px] rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm"
              >
                {MONTH_NAMES.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {name}
                  </option>
                ))}
              </select>
            )}
            <select
              aria-label="Selecionar ano"
              value={period.year}
              onChange={(e) => setPeriod((p) => ({ ...p, year: Number(e.target.value) }))}
              className="min-h-[44px] rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        )}
      </Card>

      <section
        aria-label="Indicadores principais"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
      >
        {visibleKpis.registrations && (
          <button
            type="button"
            onClick={() => setDrilldown('registrations')}
            className="text-left rounded-[var(--radius-lg)] bg-[var(--color-surface)] border border-[var(--color-border)] p-5 hover:border-[var(--color-primary)] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-medium text-[var(--color-text-muted)]">
              <span>Indicações Registradas</span>
              <Users className="h-4 w-4 text-[var(--color-primary)]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[var(--color-text)]">
              {metrics.registrationsTotal}
            </p>
            <p className="mt-1 text-xs text-[var(--color-primary)]">Ver contagem por nível →</p>
          </button>
        )}

        {visibleKpis.salesCount && (
          <button
            type="button"
            onClick={() => setDrilldown('sales')}
            className="text-left rounded-[var(--radius-lg)] bg-[var(--color-surface)] border border-[var(--color-border)] p-5 hover:border-[var(--color-primary)] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-medium text-[var(--color-text-muted)]">
              <span>Geraram Venda</span>
              <ShoppingBag className="h-4 w-4 text-[var(--color-success)]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[var(--color-text)]">
              {metrics.salesCount}
            </p>
            <p className="mt-1 text-xs text-[var(--color-primary)]">Ver vendas por nível →</p>
          </button>
        )}

        {visibleKpis.salesVolume && (
          <Card className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[var(--color-text-muted)]">
              <span>Volume de Venda Efetuada</span>
              <DollarSign className="h-4 w-4 text-[var(--color-primary)]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[var(--color-text)]">
              {formatCurrency(metrics.salesVolume)}
            </p>
            <p className="mt-1 text-xs text-[var(--color-text-muted)]">
              Soma das cartas ativas/quitadas
            </p>
          </Card>
        )}

        {visibleKpis.bonusPending && (
          <button
            type="button"
            onClick={() => setDrilldown('pending')}
            className="text-left rounded-[var(--radius-lg)] bg-[var(--color-surface)] border border-[var(--color-border)] p-5 hover:border-[var(--color-primary)] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-medium text-[var(--color-text-muted)]">
              <span>Bonificação a Pagar</span>
              <Wallet className="h-4 w-4 text-[var(--color-warning)]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[var(--color-warning)]">
              {formatCurrency(metrics.bonusPendingTotal)}
            </p>
            <p className="mt-1 text-xs text-[var(--color-primary)]">
              {metrics.pendingPayouts.length} parcela(s) pendente(s) →
            </p>
          </button>
        )}

        {visibleKpis.bonusPaid && (
          <button
            type="button"
            onClick={() => setDrilldown('paid')}
            className="text-left rounded-[var(--radius-lg)] bg-[var(--color-surface)] border border-[var(--color-border)] p-5 hover:border-[var(--color-primary)] transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-medium text-[var(--color-text-muted)]">
              <span>Bonificação Já Paga</span>
              <CheckCircle2 className="h-4 w-4 text-[var(--color-success)]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[var(--color-success)]">
              {formatCurrency(metrics.bonusPaidTotal)}
            </p>
            <p className="mt-1 text-xs text-[var(--color-primary)]">Ver histórico quitado →</p>
          </button>
        )}

        {visibleKpis.promotedConsultants && (
          <Card className="p-5">
            <div className="flex items-center justify-between text-xs font-medium text-[var(--color-text-muted)]">
              <span>Promovidos a Consultores</span>
              <Award className="h-4 w-4 text-[var(--color-primary)]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-[var(--color-text)]">
              {metrics.promotedCount}
            </p>
            <p className="mt-1 text-xs text-[var(--color-text-muted)]">
              Formados para o time oficial
            </p>
          </Card>
        )}
      </section>

      <section id="prospecting-queue" className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[var(--color-text)]">
              Fila de Prospecção &amp; Retornos
            </h2>
            <p className="text-xs text-[var(--color-text-muted)]">
              Leads sem contato inicial, follow-ups vencidos hoje e alertas de indicação duplicada.
            </p>
          </div>
          <Badge tone={metrics.prospectingQueue.length > 0 ? 'warning' : 'success'}>
            {metrics.prospectingQueue.length} pendente(s)
          </Badge>
        </div>

        {metrics.prospectingQueue.length === 0 ? (
          <EmptyState
            icon={<PhoneCall className="h-5 w-5" />}
            title="Fila de prospecção em dia"
            description="Todos os leads cadastrados já receberam contato e não há retornos vencidos."
          />
        ) : (
          <div className="grid gap-2.5">
            {metrics.prospectingQueue.slice(0, 12).map((person) => (
              <Card key={person.id} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-[var(--color-text)]">
                      {person.full_name}
                    </span>
                    {person.intent === 'buyer' && <Badge tone="primary">Quer Simular</Badge>}
                    {person.funnel_stage === 'cold' && <Badge tone="warning">Recontato da Geladeira</Badge>}
                    {!person.contacted && person.funnel_stage !== 'cold' && (
                      <Badge tone="warning">Sem contato</Badge>
                    )}
                    {person.next_followup_at && (
                      <Badge tone="neutral">
                        <CalendarClock className="h-3 w-3" />
                        Retorno {formatDateBr(person.next_followup_at)}
                      </Badge>
                    )}
                    {person.duplicate_alert && (
                      <Badge tone="error">
                        <AlertCircle className="h-3 w-3" />
                        Reindicado por {person.duplicate_alert.attemptedByName}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {formatPhone(person.phone)}
                    {person.interest_goal ? ` · ${person.interest_goal}` : ''}
                    {person.credit_range ? ` (${person.credit_range})` : ''}
                    {person.loss_reason ? ` · Motivo: ${person.loss_reason}` : ''}
                    {` · ${FUNNEL_STAGE_LABELS[person.funnel_stage]}`}
                  </p>
                </div>
                <Button variant="secondary" onClick={() => onOpenPerson(person)}>
                  Abrir ficha
                </Button>
              </Card>
            ))}
          </div>
        )}
      </section>

      <DashboardDrilldownModals
        drilldown={drilldown}
        metrics={metrics}
        onClose={() => setDrilldown(null)}
        onOpenPerson={onOpenPerson}
      />
    </div>
  );
}
