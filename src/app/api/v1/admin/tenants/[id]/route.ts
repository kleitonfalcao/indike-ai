import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiError, apiOk } from '@/lib/server/api';
import { requireSuperAdmin } from '@/lib/server/superAdmin';
import { computeExtendedExpiryIso } from '@/lib/subscription';

const adminTenantPatchSchema = z.object({
  action: z
    .enum([
      'activate_year',
      'extend_trial_7d',
      'extend_trial_30d',
      'suspend',
      'expire',
      'custom',
    ])
    .default('custom'),
  plan_status: z.enum(['trial', 'active', 'suspended', 'expired']).optional(),
  plan_expires_at: z.string().optional(),
  billing_notes: z.string().trim().max(500).nullable().optional(),
});

interface RouteContext {
  params: Promise<{ id: string }>;
}

/**
 * PATCH /api/v1/admin/tenants/[id]
 * Super Admin endpoint: activate +1 year, extend trial, suspend, or edit notes/expiry.
 */
export async function PATCH(request: NextRequest, context: RouteContext) {
  const auth = await requireSuperAdmin();
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError('JSON inválido.', 400);
  }

  const parsed = adminTenantPatchSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message || 'Dados inválidos.', 422);
  }

  const { adminClient } = auth.ctx;
  const { data: current, error: fetchError } = await adminClient
    .from('tenants')
    .select('id, plan_status, plan_expires_at, billing_notes')
    .eq('id', id)
    .is('deleted_at', null)
    .maybeSingle();

  if (fetchError || !current) {
    return apiError('Consultor não encontrado.', 404);
  }

  const input = parsed.data;
  const nowIso = new Date().toISOString();
  const updates: Record<string, unknown> = {};

  if (input.billing_notes !== undefined) {
    updates.billing_notes = input.billing_notes || null;
  }

  if (input.action === 'activate_year') {
    updates.plan_status = 'active';
    updates.plan_expires_at = computeExtendedExpiryIso(current.plan_expires_at, 365);
    updates.last_payment_at = nowIso;
  } else if (input.action === 'extend_trial_7d') {
    updates.plan_status = 'trial';
    updates.plan_expires_at = computeExtendedExpiryIso(current.plan_expires_at, 7);
  } else if (input.action === 'extend_trial_30d') {
    updates.plan_status = 'trial';
    updates.plan_expires_at = computeExtendedExpiryIso(current.plan_expires_at, 30);
  } else if (input.action === 'suspend') {
    updates.plan_status = 'suspended';
  } else if (input.action === 'expire') {
    updates.plan_status = 'expired';
    updates.plan_expires_at = nowIso;
  } else {
    if (input.plan_status) updates.plan_status = input.plan_status;
    if (input.plan_expires_at) {
      const normalized = input.plan_expires_at.length === 10
        ? `${input.plan_expires_at}T23:59:59.000Z`
        : input.plan_expires_at;
      updates.plan_expires_at = normalized;
    }
  }

  const { data: updated, error: updateError } = await adminClient
    .from('tenants')
    .update(updates)
    .eq('id', id)
    .select('id, name, plan_status, plan_expires_at, billing_notes, last_payment_at')
    .single();

  if (updateError || !updated) {
    return apiError('Não foi possível atualizar a assinatura do consultor.', 500);
  }

  return apiOk(updated, 'Assinatura atualizada com sucesso.');
}
