import { apiError, apiOk } from '@/lib/server/api';
import { requireSuperAdmin } from '@/lib/server/superAdmin';
import { evaluateSubscription } from '@/lib/subscription';
import { roundMoney } from '@/lib/bonus';
import { resolveActiveThemes } from '@/lib/referralThemes';
import type {
  AdminTenantOverview,
  PersonAddress,
  PlanStatus,
  TenantSettings,
} from '@/types/domain';

interface RawPersonRow {
  id: string;
  tenant_id: string;
  parent_id: string | null;
  is_root: boolean;
  full_name: string;
  phone: string;
  address: PersonAddress | null;
  referral_code: string;
  funnel_stage: string;
  is_promoted_consultant: boolean;
  created_at: string;
}

function computeTreeStats(rows: RawPersonRow[]): {
  maxLevel: number;
  breakdown: Array<{ level: number; count: number }>;
} {
  const byId = new Map(rows.map((r) => [r.id, r]));
  const levels = new Map<string, number>();

  function getLevel(id: string): number {
    if (levels.has(id)) return levels.get(id)!;
    const visited = new Set<string>();
    let curr = byId.get(id);
    let depth = 0;
    while (curr && !curr.is_root && curr.parent_id && !visited.has(curr.id)) {
      visited.add(curr.id);
      depth += 1;
      curr = byId.get(curr.parent_id);
    }
    levels.set(id, depth);
    return depth;
  }

  const countByLvl = new Map<number, number>();
  let maxLevel = 0;
  for (const row of rows) {
    if (row.is_root) continue;
    const lvl = Math.max(1, getLevel(row.id));
    if (lvl > maxLevel) maxLevel = lvl;
    countByLvl.set(lvl, (countByLvl.get(lvl) ?? 0) + 1);
  }

  const breakdown = Array.from(countByLvl.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([level, count]) => ({ level, count }));
  return { maxLevel, breakdown };
}

/**
 * GET /api/v1/admin/tenants
 * Super Admin endpoint: returns consultant owner profile + LGPD-safe aggregated usage metrics only.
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
        'id, owner_user_id, root_person_id, name, slug, settings, plan_status, plan_expires_at, billing_notes, last_payment_at, created_at',
      )
      .is('deleted_at', null)
      .order('created_at', { ascending: false })
      .limit(500),
    adminClient
      .from('people')
      .select(
        'id, tenant_id, parent_id, is_root, full_name, phone, address, referral_code, funnel_stage, is_promoted_consultant, created_at',
      )
      .is('deleted_at', null)
      .limit(20000),
    adminClient
      .from('sales')
      .select('tenant_id, credit_value, status, sale_date')
      .is('deleted_at', null)
      .limit(20000),
    adminClient.auth.admin.listUsers({ page: 1, perPage: 500 }),
  ]);

  if (tenantsError) {
    return apiError('Erro ao carregar lista de consultores.', 500);
  }

  const userById = new Map(
    (usersResult.data?.users ?? []).map((u) => [u.id, u]),
  );

  const peopleByTenant = new Map<string, RawPersonRow[]>();
  for (const row of (peopleRows ?? []) as RawPersonRow[]) {
    const arr = peopleByTenant.get(row.tenant_id) ?? [];
    arr.push(row);
    peopleByTenant.set(row.tenant_id, arr);
  }

  const nowMs = Date.now();
  const sevenDaysAgoMs = nowMs - 7 * 86400_000;
  const thirtyDaysAgoMs = nowMs - 30 * 86400_000;
  const thirtyDaysAgoIso = new Date(thirtyDaysAgoMs).toISOString().slice(0, 10);

  const salesByTenant = new Map<
    string,
    { count: number; volume: number; count30d: number; volume30d: number }
  >();
  for (const s of salesRows ?? []) {
    if (s.status === 'cancelled') continue;
    const curr = salesByTenant.get(s.tenant_id) ?? {
      count: 0,
      volume: 0,
      count30d: 0,
      volume30d: 0,
    };
    const val = Number(s.credit_value) || 0;
    curr.count += 1;
    curr.volume = roundMoney(curr.volume + val);
    if (s.sale_date && s.sale_date >= thirtyDaysAgoIso) {
      curr.count30d += 1;
      curr.volume30d = roundMoney(curr.volume30d + val);
    }
    salesByTenant.set(s.tenant_id, curr);
  }

  const items: AdminTenantOverview[] = (tenants ?? []).map((t) => {
    const planStatus = (t.plan_status ?? 'trial') as PlanStatus;
    const settings = (t.settings ?? {}) as Partial<TenantSettings>;
    const authUser = userById.get(t.owner_user_id);
    const meta = (authUser?.user_metadata ?? {}) as Record<string, unknown>;
    const tenantPeople = peopleByTenant.get(t.id) ?? [];

    // LGPD: personal profile fields are read ONLY from the consultant's own root node (is_root = true)
    const rootPerson =
      tenantPeople.find((p) => p.is_root || p.id === t.root_person_id) ?? null;
    const rawPhone = rootPerson?.phone ?? '';
    const phoneDigits = rawPhone.replace(/\D/g, '');
    const validPhone =
      phoneDigits.length >= 10 && !phoneDigits.startsWith('00000') ? phoneDigits : null;
    const ownerAddress: PersonAddress = (rootPerson?.address ?? {}) as PersonAddress;
    const ownerCity = ownerAddress.city?.trim() || null;
    const ownerState = ownerAddress.state?.trim().toUpperCase() || null;

    // Aggregated anonymized counters for the consultant's network (zero PII of leads)
    let peopleCount = 0;
    let people7d = 0;
    let people30d = 0;
    let coldCount = 0;
    let promotedCount = 0;
    for (const p of tenantPeople) {
      if (p.is_root) continue;
      peopleCount += 1;
      const createdMs = Date.parse(p.created_at);
      if (!Number.isNaN(createdMs)) {
        if (createdMs >= sevenDaysAgoMs) people7d += 1;
        if (createdMs >= thirtyDaysAgoMs) people30d += 1;
      }
      if (p.funnel_stage === 'cold') coldCount += 1;
      if (p.is_promoted_consultant) promotedCount += 1;
    }

    const { maxLevel, breakdown } = computeTreeStats(tenantPeople);
    const salesInfo = salesByTenant.get(t.id) ?? {
      count: 0,
      volume: 0,
      count30d: 0,
      volume30d: 0,
    };

    const preset = settings.businessPreset === 'custom' ? 'custom' : 'consorcio';
    const activeTemplatesCount = (settings.whatsappTemplates ?? []).filter(
      (tpl) => tpl.enabled !== false,
    ).length;
    const activeThemesCount = resolveActiveThemes(settings.referralThemes, preset).length;

    return {
      id: t.id,
      owner_user_id: t.owner_user_id,
      owner_email: authUser?.email ?? '—',
      owner_name:
        rootPerson?.full_name?.trim() ||
        (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
        t.name,
      owner_phone: validPhone,
      owner_city: ownerCity,
      owner_state: ownerState,
      owner_address: ownerAddress,
      root_referral_code: rootPerson?.referral_code ?? null,
      company_name: settings.companyName?.trim() || null,
      business_preset: preset,
      email_confirmed_at: authUser?.email_confirmed_at ?? null,
      last_sign_in_at: authUser?.last_sign_in_at ?? null,
      lgpd_accepted_at: typeof meta.lgpd_accepted_at === 'string' ? meta.lgpd_accepted_at : null,
      terms_version: typeof meta.terms_version === 'string' ? meta.terms_version : null,
      profile_complete: Boolean(validPhone && ownerCity && ownerState),
      name: t.name,
      slug: t.slug,
      plan_status: planStatus,
      plan_expires_at: t.plan_expires_at,
      billing_notes: t.billing_notes ?? null,
      last_payment_at: t.last_payment_at ?? null,
      created_at: t.created_at,
      people_count: peopleCount,
      people_last_7d: people7d,
      people_last_30d: people30d,
      cold_count: coldCount,
      promoted_count: promotedCount,
      max_tree_level: maxLevel,
      level_breakdown: breakdown,
      sales_count: salesInfo.count,
      sales_volume: salesInfo.volume,
      sales_last_30d_count: salesInfo.count30d,
      sales_last_30d_volume: salesInfo.volume30d,
      active_templates_count: activeTemplatesCount,
      active_themes_count: activeThemesCount,
      subscription: evaluateSubscription(planStatus, t.plan_expires_at, false),
    };
  });

  return apiOk({ items }, 'Consultores carregados.');
}
