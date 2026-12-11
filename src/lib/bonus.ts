import type { BonusRuleMode } from '@/types/domain';

export interface BonusCalculationInput {
  creditValue: number;
  commissionRate?: number | null;
  commissionValue?: number | null;
  ruleMode: BonusRuleMode;
  ruleValue: number;
  installmentsCount: number;
  firstDueDate: string;
}

export interface CalculatedInstallment {
  installment_number: number;
  total_installments: number;
  amount: number;
  due_date: string;
}

/** Round a monetary number to 2 decimal places safely. */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Add N calendar months to an ISO date string (YYYY-MM-DD), clamping day to month end. */
export function addMonthsIso(isoDate: string, monthsToAdd: number): string {
  const [y, m, d] = isoDate.slice(0, 10).split('-').map(Number);
  const targetMonthIndex = m - 1 + monthsToAdd;
  const targetYear = y + Math.floor(targetMonthIndex / 12);
  const normalizedMonth = ((targetMonthIndex % 12) + 12) % 12;
  const lastDay = new Date(Date.UTC(targetYear, normalizedMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(d, lastDay);
  const mm = String(normalizedMonth + 1).padStart(2, '0');
  const dd = String(clampedDay).padStart(2, '0');
  return `${targetYear}-${mm}-${dd}`;
}

/** Resolve total consultant commission value from explicit value or rate over credit. */
export function resolveCommissionValue(
  creditValue: number,
  commissionRate?: number | null,
  commissionValue?: number | null,
): number {
  if (typeof commissionValue === 'number' && commissionValue > 0) {
    return roundMoney(commissionValue);
  }
  if (typeof commissionRate === 'number' && commissionRate > 0) {
    return roundMoney((creditValue * commissionRate) / 100);
  }
  return 0;
}

/** Calculate total direct bonus based on fixed amount, % of sale, or % of commission. */
export function calculateBonusTotal(input: Omit<BonusCalculationInput, 'installmentsCount' | 'firstDueDate'>): number {
  if (input.ruleMode === 'fixed') {
    return roundMoney(Math.max(0, input.ruleValue));
  }
  if (input.ruleMode === 'percent_sale') {
    return roundMoney(Math.max(0, (input.creditValue * input.ruleValue) / 100));
  }
  const commission = resolveCommissionValue(
    input.creditValue,
    input.commissionRate,
    input.commissionValue,
  );
  return roundMoney(Math.max(0, (commission * input.ruleValue) / 100));
}

/** Generate N installment schedule entries with cent-accurate split and monthly due dates. */
export function buildInstallmentSchedule(input: BonusCalculationInput): {
  commissionValue: number;
  bonusTotal: number;
  installments: CalculatedInstallment[];
} {
  const count = Math.min(12, Math.max(1, Math.trunc(input.installmentsCount)));
  const commissionValue = resolveCommissionValue(
    input.creditValue,
    input.commissionRate,
    input.commissionValue,
  );
  const bonusTotal = calculateBonusTotal({ ...input, commissionValue });
  const baseAmount = Math.floor((bonusTotal * 100) / count) / 100;
  const remainderCents = Math.round(bonusTotal * 100) - Math.round(baseAmount * 100) * count;

  const installments: CalculatedInstallment[] = [];
  for (let i = 0; i < count; i += 1) {
    const extraCent = i < remainderCents ? 0.01 : 0;
    installments.push({
      installment_number: i + 1,
      total_installments: count,
      amount: roundMoney(baseAmount + extraCent),
      due_date: addMonthsIso(input.firstDueDate, i),
    });
  }

  return { commissionValue, bonusTotal, installments };
}
