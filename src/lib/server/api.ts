import { NextResponse } from 'next/server';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { DEFAULT_TENANT_SETTINGS } from '@/lib/constants';
import { generateReferralCode } from '@/lib/server/security';
import { isSuperAdminEmail } from '@/lib/server/superAdmin';
import { evaluateSubscription } from '@/lib/subscription';
import type { TenantRecord } from '@/types/domain';

export const TENANT_COLUMNS =
  'id, owner_user_id, name, slug, root_person_id, settings, plan_status, plan_expires_at, billing_notes, last_payment_at, created_at, updated_at';

export const PEOPLE_COLUMNS =
  'id, tenant_id, referral_code, parent_id, is_root, full_name, phone, email, cpf, pix_key, role_name, intent, interest_goal, credit_range, funnel_stage, contacted, next_followup_at, loss_reason, tags, last_contacted_at, notes, is_promoted_consultant, promoted_at, address, custom_data, lgpd_consent_at, duplicate_alert, created_at, updated_at';

export const SALES_COLUMNS =
  'id, tenant_id, buyer_person_id, beneficiary_person_id, sale_date, credit_value, commission_rate, commission_value, bonus_rule_mode, bonus_rule_value, bonus_total, installments_count, status, notes, created_at, updated_at';

export const INSTALLMENTS_COLUMNS =
  'id, tenant_id, sale_id, beneficiary_person_id, installment_number, total_installments, amount, due_date, is_paid, paid_at, is_cancelled, created_at, updated_at';

/** Return a standardized JSON success response (GOLDCODE Rule 7). */
export function apiOk<T>(data: T, message = 'OK', statusCode = 200): NextResponse {
  return NextResponse.json({ data, message, statusCode }, { status: statusCode });
}

/** Return a standardized JSON error response (GOLDCODE Rule 7). */
export function apiError(
  error: string,
  statusCode = 400,
  details?: unknown,
): NextResponse {
  return NextResponse.json({ error, details, statusCode }, { status: statusCode });
}

function buildSlugFromUser(user: User): string {
  const base = (user.email?.split('@')[0] || 'indike')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 24);
  return `${base || 'indike'}-${user.id.slice(0, 6)}`;
}

async function provisionTenantForUser(
  supabase: SupabaseClient,
  user: User,
): Promise<TenantRecord> {
  const slug = buildSlugFromUser(user);
  const { data: tenant, error: tenantError } = await supabase
    .from('tenants')
    .insert({
      owner_user_id: user.id,
      name: 'Indike',
      slug,
      settings: DEFAULT_TENANT_SETTINGS,
    })
    .select(TENANT_COLUMNS)
    .single();

  if (tenantError || !tenant) {
    throw new Error(tenantError?.message || 'Falha ao criar ambiente do consultor.');
  }

  const displayName =
    (user.user_metadata?.full_name as string | undefined)?.trim() ||
    user.email?.split('@')[0] ||
    'Consultor Principal';

  const { data: rootPerson, error: rootError } = await supabase
    .from('people')
    .insert({
      tenant_id: tenant.id,
      referral_code: generateReferralCode('IND'),
      parent_id: null,
      is_root: true,
      full_name: displayName,
      phone: `00000${user.id.replace(/\D/g, '').slice(0, 6).padEnd(6, '0')}`,
      email: user.email ?? null,
      role_name: 'Consultor Oficial',
      intent: 'referrer',
      funnel_stage: 'referrer_only',
      contacted: true,
      is_promoted_consultant: true,
      promoted_at: new Date().toISOString(),
    })
    .select('id')
    .single();

  if (rootError || !rootPerson) {
    throw new Error(rootError?.message || 'Falha ao criar nó raiz do consultor.');
  }

  const { data: updatedTenant } = await supabase
    .from('tenants')
    .update({ root_person_id: rootPerson.id })
    .eq('id', tenant.id)
    .select(TENANT_COLUMNS)
    .single();

  return (updatedTenant ?? { ...tenant, root_person_id: rootPerson.id }) as TenantRecord;
}

export interface AuthenticatedContext {
  supabase: SupabaseClient;
  user: User;
  tenant: TenantRecord;
  isSuperAdmin: boolean;
}

/** Verify Supabase session and return the authenticated consultant's tenant context. */
export async function requireAuthenticatedTenant(options?: {
  allowExpired?: boolean;
}): Promise<
  { ok: true; ctx: AuthenticatedContext } | { ok: false; response: NextResponse }
> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return { ok: false, response: apiError('Não autenticado.', 401) };
    }

    const { data: existing } = await supabase
      .from('tenants')
      .select(TENANT_COLUMNS)
      .eq('owner_user_id', user.id)
      .is('deleted_at', null)
      .maybeSingle();

    const baseTenant = existing
      ? (existing as TenantRecord)
      : await provisionTenantForUser(supabase, user);

    const isSuperAdmin = isSuperAdminEmail(user.email);
    const subscription = evaluateSubscription(
      baseTenant.plan_status,
      baseTenant.plan_expires_at,
      isSuperAdmin,
    );

    let ownerName = (user.user_metadata?.full_name as string | undefined)?.trim() || '';
    let ownerPhone = '';
    if (baseTenant.root_person_id) {
      const { data: rootInfo } = await supabase
        .from('people')
        .select('full_name, phone')
        .eq('id', baseTenant.root_person_id)
        .maybeSingle();
      if (rootInfo?.full_name) ownerName = rootInfo.full_name;
      if (rootInfo?.phone && !rootInfo.phone.startsWith('00000')) ownerPhone = rootInfo.phone;
    }

    const tenant: TenantRecord = {
      ...baseTenant,
      isSuperAdmin,
      ownerEmail: user.email ?? '',
      ownerName,
      ownerPhone,
      subscription,
    };

    if (!options?.allowExpired && subscription.isBlocked) {
      return {
        ok: false,
        response: apiError(
          'Seu plano está expirado ou suspenso. Renove para continuar operando o painel.',
          402,
        ),
      };
    }

    return { ok: true, ctx: { supabase, user, tenant, isSuperAdmin } };
  } catch {
    return {
      ok: false,
      response: apiError('Erro ao verificar sessão no servidor.', 500),
    };
  }
}
