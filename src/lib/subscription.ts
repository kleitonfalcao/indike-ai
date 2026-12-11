import type { PlanStatus, SubscriptionSummary } from '@/types/domain';

const MS_PER_DAY = 86_400_000;
const EXPIRING_SOON_DAYS = 15;

/** Compute effective subscription state and remaining days from tenant plan columns. */
export function evaluateSubscription(
  planStatus: PlanStatus | undefined,
  planExpiresAt: string | null | undefined,
  isSuperAdmin = false,
): SubscriptionSummary {
  const status: PlanStatus = planStatus ?? 'trial';
  const expiresIso = planExpiresAt ?? new Date(Date.now() + 7 * MS_PER_DAY).toISOString();
  const expiresMs = new Date(expiresIso).getTime();
  const diffDays = Math.ceil((expiresMs - Date.now()) / MS_PER_DAY);

  if (isSuperAdmin) {
    return {
      status,
      expiresAt: expiresIso,
      daysRemaining: Math.max(0, diffDays),
      isBlocked: false,
      isExpiringSoon: diffDays <= EXPIRING_SOON_DAYS,
    };
  }

  if (status === 'suspended') {
    return {
      status: 'suspended',
      expiresAt: expiresIso,
      daysRemaining: 0,
      isBlocked: true,
      isExpiringSoon: false,
    };
  }

  if (status === 'expired' || diffDays <= 0) {
    return {
      status: 'expired',
      expiresAt: expiresIso,
      daysRemaining: 0,
      isBlocked: true,
      isExpiringSoon: false,
    };
  }

  return {
    status,
    expiresAt: expiresIso,
    daysRemaining: diffDays,
    isBlocked: false,
    isExpiringSoon: diffDays <= EXPIRING_SOON_DAYS,
  };
}

/** Add N days from either now or the current future expiration date (preserves remaining days). */
export function computeExtendedExpiryIso(
  currentExpiresAt: string | null | undefined,
  daysToAdd: number,
): string {
  const nowMs = Date.now();
  const currentMs = currentExpiresAt ? new Date(currentExpiresAt).getTime() : 0;
  const baseMs = Number.isFinite(currentMs) && currentMs > nowMs ? currentMs : nowMs;
  return new Date(baseMs + daysToAdd * MS_PER_DAY).toISOString();
}
