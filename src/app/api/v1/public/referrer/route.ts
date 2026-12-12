import { NextRequest } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { apiError, apiOk } from '@/lib/server/api';
import { checkRateLimit, getClientIp } from '@/lib/server/security';
import { DEFAULT_TENANT_SETTINGS, resolveActiveObjectives } from '@/lib/constants';
import { resolveActiveThemes } from '@/lib/referralThemes';
import type { PublicReferrerInfo, TenantSettings } from '@/types/domain';

/**
 * GET /api/v1/public/referrer?ref=CODE
 * Returns safe public metadata for the capture screen (never leaks PII or personal names).
 */
export async function GET(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`pub-ref:${ip}`, 60, 60_000);
  if (!limit.allowed) {
    return apiError('Muitas requisições. Tente novamente em instantes.', 429);
  }

  const ref = request.nextUrl.searchParams.get('ref')?.trim().toUpperCase();
  if (!ref || ref.length < 3 || ref.length > 32) {
    return apiError('Código de indicação inválido.', 400);
  }

  try {
    const admin = createSupabaseAdminClient();
    const { data: person } = await admin
      .from('people')
      .select('id, tenant_id, referral_code, full_name, is_root')
      .eq('referral_code', ref)
      .is('deleted_at', null)
      .maybeSingle();

    if (!person) {
      return apiError('Link de indicação não encontrado.', 404);
    }

    const { data: tenant } = await admin
      .from('tenants')
      .select('id, name, settings')
      .eq('id', person.tenant_id)
      .is('deleted_at', null)
      .maybeSingle();

    if (!tenant) {
      return apiError('Operação não encontrada.', 404);
    }

    const settings = (tenant.settings as TenantSettings | null) ?? DEFAULT_TENANT_SETTINGS;
    const businessPreset = settings.businessPreset ?? 'consorcio';
    const rawFirstName = (person.full_name ?? '').trim().split(/\s+/)[0] || '';
    const canShowName = !person.is_root || settings.showRootReferrerName !== false;
    const payload: PublicReferrerInfo = {
      tenantName: tenant.name,
      companyName: settings.companyName ?? '',
      businessPreset,
      referrerCode: person.referral_code,
      referrerFirstName: canShowName && rawFirstName ? rawFirstName : undefined,
      creditObjectives:
        businessPreset === 'custom' && Array.isArray(settings.creditObjectives)
          ? settings.creditObjectives.filter((o) => o.enabled).map((o) => o.label)
          : resolveActiveObjectives(settings.creditObjectives),
      referralThemes: resolveActiveThemes(settings.referralThemes, businessPreset),
      whatsappTemplates: settings.whatsappTemplates ?? DEFAULT_TENANT_SETTINGS.whatsappTemplates,
    };

    return apiOk(payload, 'Convite validado.');
  } catch {
    return apiError('Erro ao consultar código de indicação.', 500);
  }
}
