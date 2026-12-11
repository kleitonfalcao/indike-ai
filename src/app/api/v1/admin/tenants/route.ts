import { apiError, apiOk } from '@/lib/server/api';
import { requireSuperAdmin } from '@/lib/server/superAdmin';
import { evaluateSubscription } from '@/lib/subscription';
import { roundMoney } from '@/lib/bonus';
import type { AdminTenantOverview, PlanStatus } from '@/types/domain';

/**
 * GET /api/v1/admin/tenants
 * Super Admin endpoint: lists all consultant tenants with usage metrics & subscription state.
 */
export async function GET() {
  const auth = await requireSuperAdmin();
  if (!auth.ok) return auth.response;

  const { adminClient } = auth.ctx;
  const [
    { data: tenants, error: tenantsError },
    { data: peopleRows },
    { data: salesRows },
    usersResult,
  ] = await Promise.all([
    adminClient
      .from('tenants')
      .select(
        'id, owner_user_id, name, slug, plan_status, plan_expires_at, billing_notes, last_payment_at, created_at',
      )
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(500),
    adminClient
      .from('people')
      .select('tenant_id, is_root')
      .is('deleted_at', null)
      .limit(10000),
    adminClient
      .from('sales')
      .select('tenant_id, credit_value, status')
      .is('deleted_at', null)
      .limit(10000),
    adminClient.auth.admin.listUsers({ page: 1, perPage: 500 }),
  ]);

  if (tenantsError) {
    return apiError('Erro ao carregar lista de consultores.', 500);
  }

  const emailByUserId = new Map<string, string>();
  for (const u of usersResult.data?.users ?? []) {
    if (u.id && u.email) emailByUserId.set(u.id, u.email);
  }

  const peopleCountByTenant = new Map<string, number>();
  for (const p of peopleRows ?? []) {
    if (p.is_root) continue;
    peopleCountByTenant.set(p.tenant_id, (peopleCountByTenant.get(p.tenant_id) ?? 0) + 1);
  }

  const salesByTenant = new Map<string, { count: number; volume: number }>();
  for (const s of salesRows ?? []) {
    if (s.status === 'cancelled') continue;
    const curr = salesByTenant.get(s.tenant_id) ?? { count: 0, volume: 0 };
    salesByTenant.set(s.tenant_id, {
      count: curr.count + 1,
      volume: roundMoney(curr.volume + (Number(s.credit_value) || 0)),
    });
  }

  const items: AdminTenantOverview[] = (tenants ?? []).map((t) => {
    const planStatus = (t.plan_status ?? 'trial') as PlanStatus;
    const salesInfo = salesByTenant.get(t.id) ?? { count: 0, volume: 0 };
    return {
      id: t.id,
      owner_user_id: t.owner_user_id,
      owner_email: emailByUserId.get(t.owner_user_id) ?? '—',
      name: t.name,
      slug: t.slug,
      plan_status: planStatus,
      plan_expires_at: t.plan_expires_at,
      billing_notes: t.billing_notes ?? null,
      last_payment_at: t.last_payment_at ?? null,
      created_at: t.created_at,
      people_count: peopleCountByTenant.get(t.id) ?? 0,
      sales_count: salesInfo.count,
      sales_volume: salesInfo.volume,
      subscription: evaluateSubscription(planStatus, t.plan_expires_at, false),
    };
  });

  return apiOk({ items }, 'Consultores carregados.');
}
