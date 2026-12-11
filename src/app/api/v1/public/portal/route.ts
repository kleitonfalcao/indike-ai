import { NextRequest } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { apiError, apiOk } from '@/lib/server/api';
import { checkRateLimit, getClientIp, verifyPin } from '@/lib/server/security';
import { publicPortalSchema } from '@/lib/validators';
import { DEFAULT_TENANT_SETTINGS } from '@/lib/constants';
import { computeDescendantsCount, extractFirstName } from '@/lib/tree';
import { roundMoney } from '@/lib/bonus';
import type { PersonRecord, ReferrerPortalSummary, TenantSettings } from '@/types/domain';

/**
 * POST /api/v1/public/portal
 * Authenticates a referrer using WhatsApp + 4-digit PIN and returns their safe summary.
 */
export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`pub-portal:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return apiError('Muitas tentativas. Aguarde 1 minuto e tente novamente.', 429);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError('Corpo da requisição inválido.', 400);
  }

  const parsed = publicPortalSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message || 'Dados inválidos.', 422);
  }

  const { phone, pin, ref } = parsed.data;
  try {
    const admin = createSupabaseAdminClient();
    let query = admin
      .from('people')
      .select('id, tenant_id, referral_code, full_name, pix_key, pin_hash')
      .eq('phone', phone)
      .is('deleted_at', null);

    if (ref) {
      const { data: refNode } = await admin
        .from('people')
        .select('tenant_id')
        .eq('referral_code', ref.toUpperCase())
        .is('deleted_at', null)
        .maybeSingle();
      if (refNode) {
        query = query.eq('tenant_id', refNode.tenant_id);
      }
    }

    const { data: candidates } = await query.limit(5);
    const matched = (candidates ?? []).find((row) => verifyPin(pin, row.pin_hash));

    if (!matched) {
      return apiError('WhatsApp ou PIN de 4 dígitos incorreto.', 401);
    }

    const [{ data: tenant }, { data: networkRows }, { data: installments }] = await Promise.all([
      admin
        .from('tenants')
        .select('id, name, settings')
        .eq('id', matched.tenant_id)
        .is('deleted_at', null)
        .single(),
      admin
        .from('people')
        .select('id, parent_id')
        .eq('tenant_id', matched.tenant_id)
        .is('deleted_at', null),
      admin
        .from('bonus_installments')
        .select('amount, is_paid, is_cancelled')
        .eq('tenant_id', matched.tenant_id)
        .eq('beneficiary_person_id', matched.id)
        .is('deleted_at', null),
    ]);

    const peopleLite = (networkRows ?? []) as PersonRecord[];
    const directCount = peopleLite.filter((p) => p.parent_id === matched.id).length;
    const totalNetworkCount = computeDescendantsCount(peopleLite).get(matched.id) ?? 0;

    let pendingBonusTotal = 0;
    let paidBonusTotal = 0;
    let pendingInstallmentsCount = 0;
    let paidInstallmentsCount = 0;

    for (const inst of installments ?? []) {
      if (inst.is_cancelled) continue;
      const amount = Number(inst.amount) || 0;
      if (inst.is_paid) {
        paidBonusTotal += amount;
        paidInstallmentsCount += 1;
      } else {
        pendingBonusTotal += amount;
        pendingInstallmentsCount += 1;
      }
    }

    const settings = (tenant?.settings as TenantSettings | null) ?? DEFAULT_TENANT_SETTINGS;
    const summary: ReferrerPortalSummary = {
      tenantName: tenant?.name ?? 'Indike',
      companyName: settings.companyName ?? '',
      firstName: extractFirstName(matched.full_name),
      referralCode: matched.referral_code,
      hasPixKey: Boolean(matched.pix_key),
      directReferralsCount: directCount,
      totalNetworkCount,
      pendingBonusTotal: roundMoney(pendingBonusTotal),
      paidBonusTotal: roundMoney(paidBonusTotal),
      pendingInstallmentsCount,
      paidInstallmentsCount,
      whatsappTemplates: settings.whatsappTemplates ?? DEFAULT_TENANT_SETTINGS.whatsappTemplates,
    };

    return apiOk(summary, 'Acesso liberado.');
  } catch {
    return apiError('Erro ao consultar área do indicador.', 500);
  }
}
