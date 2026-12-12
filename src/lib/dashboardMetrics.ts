import type {
  BonusInstallmentRecord,
  PersonRecord,
  SaleRecord,
} from '@/types/domain';
import { computeLevelsMap } from '@/lib/tree';
import { roundMoney } from '@/lib/bonus';

export type PeriodFilterMode = 'all' | 'month' | 'year';

export interface PeriodFilter {
  mode: PeriodFilterMode;
  year: number;
  month: number; // 1..12
}

export interface PendingPayoutRow {
  installment: BonusInstallmentRecord;
  sale: SaleRecord;
  buyer: PersonRecord | undefined;
  beneficiary: PersonRecord | undefined;
  remainingCount: number;
}

export interface DashboardMetrics {
  registrationsTotal: number;
  registrationsByLevel: Array<{ level: number; count: number }>;
  salesCount: number;
  salesVolume: number;
  salesByLevel: Array<{ level: number; count: number; volume: number }>;
  bonusPendingTotal: number;
  bonusPaidTotal: number;
  pendingPayouts: PendingPayoutRow[];
  paidPayouts: PendingPayoutRow[];
  promotedCount: number;
  prospectingQueue: PersonRecord[];
}

/** Check if an ISO date string matches the selected dashboard period. */
export function matchesPeriod(iso: string | null | undefined, period: PeriodFilter): boolean {
  if (period.mode === 'all') return true;
  if (!iso) return false;
  const year = Number(iso.slice(0, 4));
  const month = Number(iso.slice(5, 7));
  if (period.mode === 'year') return year === period.year;
  return year === period.year && month === period.month;
}

/** Compute all KPI totals, drill-down rows, and the prioritized prospecting queue. */
export function computeDashboardMetrics(
  people: PersonRecord[],
  sales: SaleRecord[],
  installments: BonusInstallmentRecord[],
  period: PeriodFilter,
): DashboardMetrics {
  const levels = computeLevelsMap(people);
  const personById = new Map(people.map((p) => [p.id, p]));
  const saleById = new Map(sales.map((s) => [s.id, s]));

  const nonRoot = people.filter((p) => !p.is_root);
  const periodPeople = nonRoot.filter((p) => matchesPeriod(p.created_at, period));

  const regLevelMap = new Map<number, number>();
  for (const person of periodPeople) {
    const lvl = levels.get(person.id) ?? 1;
    regLevelMap.set(lvl, (regLevelMap.get(lvl) ?? 0) + 1);
  }
  const registrationsByLevel = Array.from(regLevelMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([level, count]) => ({ level, count }));

  const validSales = sales.filter(
    (s) => s.status !== 'cancelled' && matchesPeriod(s.sale_date, period),
  );
  const salesLevelMap = new Map<number, { count: number; volume: number }>();
  let salesVolume = 0;

  for (const sale of validSales) {
    const val = Number(sale.credit_value) || 0;
    salesVolume += val;
    const lvl = levels.get(sale.buyer_person_id) ?? 1;
    const curr = salesLevelMap.get(lvl) ?? { count: 0, volume: 0 };
    salesLevelMap.set(lvl, { count: curr.count + 1, volume: roundMoney(curr.volume + val) });
  }
  const salesByLevel = Array.from(salesLevelMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([level, info]) => ({ level, ...info }));

  // Count remaining unpaid active installments per sale
  const remainingBySale = new Map<string, number>();
  for (const inst of installments) {
    if (!inst.is_cancelled && !inst.is_paid) {
      remainingBySale.set(inst.sale_id, (remainingBySale.get(inst.sale_id) ?? 0) + 1);
    }
  }

  let bonusPendingTotal = 0;
  let bonusPaidTotal = 0;
  const pendingPayouts: PendingPayoutRow[] = [];
  const paidPayouts: PendingPayoutRow[] = [];

  for (const inst of installments) {
    if (inst.is_cancelled) continue;
    const sale = saleById.get(inst.sale_id);
    if (!sale) continue;
    const amount = Number(inst.amount) || 0;

    if (inst.is_paid) {
      if (matchesPeriod(inst.paid_at ?? inst.due_date, period)) {
        bonusPaidTotal += amount;
        paidPayouts.push({
          installment: inst,
          sale,
          buyer: personById.get(sale.buyer_person_id),
          beneficiary: inst.beneficiary_person_id
            ? personById.get(inst.beneficiary_person_id)
            : undefined,
          remainingCount: remainingBySale.get(sale.id) ?? 0,
        });
      }
    } else if (matchesPeriod(inst.due_date, period)) {
      bonusPendingTotal += amount;
      pendingPayouts.push({
        installment: inst,
        sale,
        buyer: personById.get(sale.buyer_person_id),
        beneficiary: inst.beneficiary_person_id
          ? personById.get(inst.beneficiary_person_id)
          : undefined,
        remainingCount: remainingBySale.get(sale.id) ?? 0,
      });
    }
  }

  const promotedCount = nonRoot.filter(
    (p) => p.is_promoted_consultant && matchesPeriod(p.promoted_at ?? p.updated_at, period),
  ).length;

  const todayIso = new Date().toISOString().slice(0, 10);
  const prospectingQueue = nonRoot
    .filter((p) => {
      const hasDueFollowup = Boolean(p.next_followup_at && p.next_followup_at <= todayIso);
      const hasDupAlert = Boolean(p.duplicate_alert);
      // Cold leads (Geladeira) stay out of today's queue until their scheduled recontact date arrives
      if (p.funnel_stage === 'cold') {
        return hasDueFollowup || hasDupAlert;
      }
      const isUncontacted = !p.contacted || p.funnel_stage === 'new';
      return isUncontacted || hasDueFollowup || hasDupAlert;
    })
    .sort((a, b) => {
      const score = (p: PersonRecord) =>
        (p.intent === 'buyer' && !p.contacted ? 5 : 0) +
        (p.duplicate_alert ? 4 : 0) +
        (p.next_followup_at && p.next_followup_at < todayIso ? 3 : 0) +
        (p.next_followup_at && p.next_followup_at === todayIso ? 2 : 0) +
        (!p.contacted ? 1 : 0);
      const diff = score(b) - score(a);
      if (diff !== 0) return diff;
      // Tie-breaker: oldest pending date first so nobody gets forgotten
      const dateA = a.next_followup_at ?? a.created_at.slice(0, 10);
      const dateB = b.next_followup_at ?? b.created_at.slice(0, 10);
      return dateA.localeCompare(dateB);
    });

  return {
    registrationsTotal: periodPeople.length,
    registrationsByLevel,
    salesCount: validSales.length,
    salesVolume: roundMoney(salesVolume),
    salesByLevel,
    bonusPendingTotal: roundMoney(bonusPendingTotal),
    bonusPaidTotal: roundMoney(bonusPaidTotal),
    pendingPayouts,
    paidPayouts,
    promotedCount,
    prospectingQueue,
  };
}
