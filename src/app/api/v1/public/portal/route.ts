import { NextRequest } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { apiError, apiOk } from '@/lib/server/api';
import {
  checkRateLimit,
  clearAuthFailures,
  getClientIp,
  isLockedOut,
  recordAuthFailure,
  verifyPin,
} from '@/lib/server/security';
import { publicPortalProfileUpdateSchema, publicPortalSchema } from '@/lib/validators';
import { DEFAULT_TENANT_SETTINGS } from '@/lib/constants';
import { resolveActiveThemes } from '@/lib/referralThemes';
import { computeDescendantsCount, extractFirstName } from '@/lib/tree';
import { roundMoney } from '@/lib/bonus';
import { onlyDigits } from '@/lib/masks';
import type {
  FunnelStage,
  PersonAddress,
  PersonRecord,
  ReferrerDirectStatusItem,
  ReferrerPortalSummary,
  ReferrerProfileData,
  TenantSettings,
} from '@/types/domain';

const PUBLIC_STAGE_LABELS: Record<FunnelStage, string> = {
  new: 'Aguardando contato',
  contacted: 'Em atendimento',
  negotiating: 'Em negociação',
  closed: 'Venda fechada',
  cold: 'Em acompanhamento',
  referrer_only: 'Parceiro indicador',
};

interface PortalMatchedPerson {
  id: string;
  tenant_id: string;
  referral_code: string;
  full_name: string;
  phone: string;
  email: string | null;
  cpf: string | null;
  pix_key: string | null;
  address: PersonAddress | null;
  pin_hash: string | null;
}

async function authenticateReferrer(
  phone: string,
  pin: string,
  ref?: string,
): Promise<PortalMatchedPerson | null> {
  const admin = createSupabaseAdminClient();
  let query = admin
    .from('people')
    .select('id, tenant_id, referral_code, full_name, phone, email, cpf, pix_key, address, pin_hash')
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
  return (matched as PortalMatchedPerson | undefined) ?? null;
}

/**
 * POST /api/v1/public/portal
 * Authenticates a referrer using WhatsApp + 4-digit PIN and returns their safe summary & profile.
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
  const failKey = `pub-portal-pin-fail:${phone}`;
  const lockStatus = isLockedOut(failKey, 5);
  if (lockStatus.locked) {
    return apiError(
      'Muitas tentativas incorretas de PIN para este WhatsApp. Aguarde 15 minutos ou peça ao consultor para redefinir seu PIN.',
      429,
    );
  }

  try {
    const matched = await authenticateReferrer(phone, pin, ref);
    if (!matched) {
      recordAuthFailure(failKey, 15 * 60_000);
      return apiError('WhatsApp ou PIN de 4 dígitos incorreto.', 401);
    }
    clearAuthFailures(failKey);

    const admin = createSupabaseAdminClient();
    const [{ data: tenant }, { data: networkRows }, { data: installments }, { data: activeSales }] =
      await Promise.all([
        admin
          .from('tenants')
          .select('id, name, settings')
          .eq('id', matched.tenant_id)
          .is('deleted_at', null)
          .single(),
        admin
          .from('people')
          .select('id, parent_id, full_name, funnel_stage, created_at')
          .eq('tenant_id', matched.tenant_id)
          .is('deleted_at', null),
        admin
          .from('bonus_installments')
          .select('amount, is_paid, is_cancelled')
          .eq('tenant_id', matched.tenant_id)
          .eq('beneficiary_person_id', matched.id)
          .is('deleted_at', null),
        admin
          .from('sales')
          .select('buyer_person_id, status')
          .eq('tenant_id', matched.tenant_id)
          .eq('beneficiary_person_id', matched.id)
          .neq('status', 'cancelled')
          .is('deleted_at', null),
      ]);

    const peopleLite = (networkRows ?? []) as PersonRecord[];
    const directRows = peopleLite
      .filter((p) => p.parent_id === matched.id)
      .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''));
    const directCount = directRows.length;
    const totalNetworkCount = computeDescendantsCount(peopleLite).get(matched.id) ?? 0;
    const buyersWithSale = new Set((activeSales ?? []).map((s) => s.buyer_person_id));
    const directReferrals: ReferrerDirectStatusItem[] = directRows.map((row) => {
      const hasSale = buyersWithSale.has(row.id) || row.funnel_stage === 'closed';
      return {
        firstName: extractFirstName(row.full_name),
        stageLabel: hasSale
          ? 'Venda fechada'
          : PUBLIC_STAGE_LABELS[row.funnel_stage] ?? 'Em atendimento',
        createdAt: row.created_at,
        hasSale,
      };
    });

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
    const businessPreset = settings.businessPreset ?? 'consorcio';
    const profile: ReferrerProfileData = {
      fullName: matched.full_name,
      phone: matched.phone,
      email: matched.email ?? '',
      cpf: matched.cpf ?? '',
      pixKey: matched.pix_key ?? '',
      address: matched.address ?? {},
    };

    const summary: ReferrerPortalSummary = {
      tenantName: tenant?.name ?? 'Indike',
      companyName: settings.companyName ?? '',
      businessPreset,
      firstName: extractFirstName(matched.full_name),
      referralCode: matched.referral_code,
      hasPixKey: Boolean(matched.pix_key),
      directReferralsCount: directCount,
      totalNetworkCount,
      pendingBonusTotal: roundMoney(pendingBonusTotal),
      paidBonusTotal: roundMoney(paidBonusTotal),
      pendingInstallmentsCount,
      paidInstallmentsCount,
      referralThemes: resolveActiveThemes(settings.referralThemes, businessPreset),
      whatsappTemplates: settings.whatsappTemplates ?? DEFAULT_TENANT_SETTINGS.whatsappTemplates,
      profile,
      directReferrals,
    };

    return apiOk(summary, 'Acesso liberado.');
  } catch {
    return apiError('Erro ao consultar área do indicador.', 500);
  }
}

/**
 * PATCH /api/v1/public/portal
 * Allows an authenticated referrer (WhatsApp + 4-digit PIN) to complete/update their own profile.
 */
export async function PATCH(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`pub-portal-patch:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return apiError('Muitas tentativas. Aguarde 1 minuto e tente novamente.', 429);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError('Corpo da requisição inválido.', 400);
  }

  const parsed = publicPortalProfileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message || 'Dados inválidos.', 422);
  }

  const { phone, pin, ref, full_name, email, cpf, pix_key, address } = parsed.data;
  const failKey = `pub-portal-pin-fail:${phone}`;
  if (isLockedOut(failKey, 5).locked) {
    return apiError(
      'Acesso temporariamente bloqueado por excesso de tentativas incorretas. Aguarde 15 minutos.',
      429,
    );
  }

  try {
    const matched = await authenticateReferrer(phone, pin, ref);
    if (!matched) {
      recordAuthFailure(failKey, 15 * 60_000);
      return apiError('Sessão inválida. Entre novamente com seu WhatsApp e PIN.', 401);
    }
    clearAuthFailures(failKey);

    const cleanCpf = cpf ? onlyDigits(cpf) : null;
    const cleanEmail = email?.trim() ? email.trim() : null;
    const cleanPix = pix_key?.trim() ? pix_key.trim() : null;
    const cleanAddress: PersonAddress = address ?? {};

    const admin = createSupabaseAdminClient();
    const { error: updateError } = await admin
      .from('people')
      .update({
        full_name: full_name.trim(),
        email: cleanEmail,
        cpf: cleanCpf,
        pix_key: cleanPix,
        address: cleanAddress,
      })
      .eq('id', matched.id)
      .eq('tenant_id', matched.tenant_id);

    if (updateError) {
      return apiError('Não foi possível atualizar seus dados cadastrais.', 500);
    }

    const updatedProfile: ReferrerProfileData = {
      fullName: full_name.trim(),
      phone: matched.phone,
      email: cleanEmail ?? '',
      cpf: cleanCpf ?? '',
      pixKey: cleanPix ?? '',
      address: cleanAddress,
    };

    return apiOk(
      {
        firstName: extractFirstName(full_name.trim()),
        hasPixKey: Boolean(cleanPix),
        profile: updatedProfile,
      },
      'Dados cadastrais atualizados com sucesso.',
    );
  } catch {
    return apiError('Erro ao salvar seus dados cadastrais.', 500);
  }
}
