'use client';

import { BellRing, CalendarClock, Flame, Wallet } from 'lucide-react';
import { Card } from '@/components/ui/Primitives';
import { formatCurrency } from '@/lib/masks';
import { roundMoney } from '@/lib/bonus';
import type { BonusInstallmentRecord, PersonRecord } from '@/types/domain';

export interface DailyAlertsSummary {
  overduePayoutsCount: number;
  dueTodayPayoutsCount: number;
  urgentPayoutsTotal: number;
  dueFollowupsCount: number;
  uncontactedBuyersCount: number;
  totalUrgentPayouts: number;
}

/** Pure calculator for today's actionable alerts (payouts due/overdue, follow-ups, hot leads). */
export function computeDailyAlerts(
  people: PersonRecord[],
  installments: BonusInstallmentRecord[],
): DailyAlertsSummary {
  const todayIso = new Date().toISOString().slice(0, 10);
  let overduePayoutsCount = 0;
  let dueTodayPayoutsCount = 0;
  let urgentPayoutsTotal = 0;

  for (const inst of installments) {
    if (inst.is_cancelled || inst.is_paid) continue;
    const dueIso = inst.due_date.slice(0, 10);
    if (dueIso < todayIso) {
      overduePayoutsCount += 1;
      urgentPayoutsTotal += Number(inst.amount) || 0;
    } else if (dueIso === todayIso) {
      dueTodayPayoutsCount += 1;
      urgentPayoutsTotal += Number(inst.amount) || 0;
    }
  }

  let dueFollowupsCount = 0;
  let uncontactedBuyersCount = 0;

  for (const person of people) {
    if (person.is_root) continue;
    if (person.next_followup_at && person.next_followup_at <= todayIso) {
      dueFollowupsCount += 1;
    }
    if (person.intent === 'buyer' && !person.contacted && person.funnel_stage !== 'cold') {
      uncontactedBuyersCount += 1;
    }
  }

  return {
    overduePayoutsCount,
    dueTodayPayoutsCount,
    urgentPayoutsTotal: roundMoney(urgentPayoutsTotal),
    dueFollowupsCount,
    uncontactedBuyersCount,
    totalUrgentPayouts: overduePayoutsCount + dueTodayPayoutsCount,
  };
}

interface TodayAlertsBarProps {
  alerts: DailyAlertsSummary;
  onGoToPayouts: () => void;
  onGoToQueue: () => void;
}

/** Zero-cost in-panel daily alert strip highlighting due payouts, recontacts, and hot leads. */
export function TodayAlertsBar({
  alerts,
  onGoToPayouts,
  onGoToQueue,
}: TodayAlertsBarProps) {
  const hasAny =
    alerts.totalUrgentPayouts > 0 ||
    alerts.dueFollowupsCount > 0 ||
    alerts.uncontactedBuyersCount > 0;

  if (!hasAny) return null;

  return (
    <Card className="p-4 bg-[var(--color-surface-elevated)] space-y-3">
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-text)]">
        <BellRing className="h-4 w-4 text-[var(--color-primary)]" />
        Alertas de Hoje
      </div>

      <div className="flex flex-wrap gap-2">
        {alerts.totalUrgentPayouts > 0 && (
          <button
            type="button"
            onClick={onGoToPayouts}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-error)] bg-[var(--color-error-soft)] px-3.5 text-xs font-semibold text-[var(--color-error)] cursor-pointer"
          >
            <Wallet className="h-4 w-4 shrink-0" />
            {alerts.overduePayoutsCount > 0
              ? `${alerts.overduePayoutsCount} bônus atrasado(s)`
              : ''}
            {alerts.overduePayoutsCount > 0 && alerts.dueTodayPayoutsCount > 0 ? ' · ' : ''}
            {alerts.dueTodayPayoutsCount > 0
              ? `${alerts.dueTodayPayoutsCount} vence(m) hoje`
              : ''}{' '}
            ({formatCurrency(alerts.urgentPayoutsTotal)}) → Pagar
          </button>
        )}

        {alerts.dueFollowupsCount > 0 && (
          <button
            type="button"
            onClick={onGoToQueue}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-warning)] bg-[var(--color-warning-soft)] px-3.5 text-xs font-semibold text-[var(--color-warning)] cursor-pointer"
          >
            <CalendarClock className="h-4 w-4 shrink-0" />
            {alerts.dueFollowupsCount} retorno(s) agendado(s) para hoje → Ver fila
          </button>
        )}

        {alerts.uncontactedBuyersCount > 0 && (
          <button
            type="button"
            onClick={onGoToQueue}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-primary)] bg-[var(--color-primary-soft)] px-3.5 text-xs font-semibold text-[var(--color-primary)] cursor-pointer"
          >
            <Flame className="h-4 w-4 shrink-0" />
            {alerts.uncontactedBuyersCount} lead(s) querendo simular sem contato → Abordar
          </button>
        )}
      </div>
    </Card>
  );
}
