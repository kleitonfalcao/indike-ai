import { NextRequest } from 'next/server';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { apiError, apiOk } from '@/lib/server/api';
import {
  checkRateLimit,
  generateReferralCode,
  getClientIp,
  hashPin,
} from '@/lib/server/security';
import { verifyTurnstileToken } from '@/lib/server/turnstile';
import { publicRegisterSchema } from '@/lib/validators';
import { DEFAULT_TENANT_SETTINGS } from '@/lib/constants';
import { resolveActiveThemes } from '@/lib/referralThemes';
import { extractFirstName } from '@/lib/tree';
import type { TenantSettings } from '@/types/domain';

/**
 * POST /api/v1/public/register
 * Frictionless capture via ?ref=CODE with 4-digit PIN, LGPD consent, and phone deduplication.
 */
export async function POST(request: NextRequest) {
  const ip = getClientIp(request);
  const limit = checkRateLimit(`pub-reg:${ip}`, 15, 60_000);
  if (!limit.allowed) {
    return apiError('Muitas tentativas. Aguarde um minuto.', 429);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError('Corpo da requisição inválido.', 400);
  }

  const parsed = publicRegisterSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      parsed.error.issues[0]?.message || 'Verifique os dados informados.',
      422,
      parsed.error.flatten().fieldErrors,
    );
  }

  const input = parsed.data;
  const turnstileCheck = await verifyTurnstileToken(input.captcha_token, ip);
  if (!turnstileCheck.ok) {
    return apiError(turnstileCheck.error || 'Falha na verificação de segurança.', 403);
  }
  try {
    const admin = createSupabaseAdminClient();
    const { data: parent } = await admin
      .from('people')
      .select('id, tenant_id, referral_code, full_name')
      .eq('referral_code', input.ref.toUpperCase())
      .is('deleted_at', null)
      .maybeSingle();

    if (!parent) {
      return apiError('Código de indicação inválido ou expirado.', 404);
    }

    const { data: tenant } = await admin
      .from('tenants')
      .select('id, name, settings')
      .eq('id', parent.tenant_id)
      .is('deleted_at', null)
      .maybeSingle();

    if (!tenant) {
      return apiError('Operação indisponível.', 404);
    }

    const settings = (tenant.settings as TenantSettings | null) ?? DEFAULT_TENANT_SETTINGS;
    const activeThemes = resolveActiveThemes(
      settings.referralThemes,
      settings.businessPreset ?? 'consorcio',
    );

    // Deduplication by normalized phone within the same tenant
    const { data: existing } = await admin
      .from('people')
      .select('id, parent_id, referral_code, full_name, pin_hash')
      .eq('tenant_id', parent.tenant_id)
      .eq('phone', input.phone)
      .is('deleted_at', null)
      .maybeSingle();

    if (existing) {
      const updatePayload: Record<string, unknown> = {};
      if (!existing.pin_hash) {
        updatePayload.pin_hash = hashPin(input.pin);
      }
      if (existing.parent_id !== parent.id && existing.id !== parent.id) {
        updatePayload.duplicate_alert = {
          attemptedByCode: parent.referral_code,
          attemptedByName: parent.full_name,
          attemptedAt: new Date().toISOString(),
          intent: input.intent,
        };
      }
      if (Object.keys(updatePayload).length > 0) {
        await admin.from('people').update(updatePayload).eq('id', existing.id);
      }

      return apiOk(
        {
          referralCode: existing.referral_code,
          firstName: extractFirstName(existing.full_name),
          tenantName: tenant.name,
          companyName: settings.companyName ?? '',
          isDuplicate: true,
          referralThemes: activeThemes,
          whatsappTemplates: settings.whatsappTemplates ?? DEFAULT_TENANT_SETTINGS.whatsappTemplates,
        },
        'Você já possui cadastro! Recuperamos seu link exclusivo.',
        200,
      );
    }

    const referralCode = generateReferralCode('IND');
    const defaultRole = settings.roles?.[0] || 'Indicador';
    const funnelStage = input.intent === 'buyer' ? 'new' : 'referrer_only';

    const { data: created, error: insertError } = await admin
      .from('people')
      .insert({
        tenant_id: parent.tenant_id,
        referral_code: referralCode,
        parent_id: parent.id,
        is_root: false,
        full_name: input.full_name,
        phone: input.phone,
        pix_key: input.pix_key || null,
        pin_hash: hashPin(input.pin),
        role_name: defaultRole,
        intent: input.intent,
        interest_goal: input.intent === 'buyer' ? input.interest_goal ?? null : null,
        credit_range: input.intent === 'buyer' ? input.credit_range ?? null : null,
        funnel_stage: funnelStage,
        contacted: false,
        notes:
          input.intent === 'buyer' && input.purchase_window
            ? `Cenário informado no cadastro: ${input.purchase_window}`
            : null,
        custom_data:
          input.intent === 'buyer' && input.purchase_window
            ? { purchase_window: input.purchase_window }
            : {},
        lgpd_consent_at: new Date().toISOString(),
      })
      .select('referral_code, full_name')
      .single();

    if (insertError || !created) {
      return apiError('Não foi possível concluir o cadastro agora.', 500);
    }

    return apiOk(
      {
        referralCode: created.referral_code,
        firstName: extractFirstName(created.full_name),
        tenantName: tenant.name,
        companyName: settings.companyName ?? '',
        isDuplicate: false,
        referralThemes: activeThemes,
        whatsappTemplates: settings.whatsappTemplates ?? DEFAULT_TENANT_SETTINGS.whatsappTemplates,
      },
      'Cadastro realizado! Seu link exclusivo já está pronto.',
      201,
    );
  } catch {
    return apiError('Erro interno ao processar cadastro.', 500);
  }
}
