import { NextRequest } from 'next/server';
import {
  apiError,
  apiOk,
  PEOPLE_COLUMNS,
  requireAuthenticatedTenant,
} from '@/lib/server/api';
import { hashPin } from '@/lib/server/security';
import { personUpdateSchema } from '@/lib/validators';
import { onlyDigits } from '@/lib/masks';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** GET /api/v1/people/[id] — fetch a single participant. */
export async function GET(_request: NextRequest, context: RouteContext) {
  const auth = await requireAuthenticatedTenant();
  if (!auth.ok) return auth.response;
  const { id } = await context.params;

  const { data, error } = await auth.ctx.supabase
    .from('people')
    .select(PEOPLE_COLUMNS)
    .eq('tenant_id', auth.ctx.tenant.id)
    .eq('id', id)
    .is('deleted_at', null)
    .maybeSingle();

  if (error || !data) {
    return apiError('Participante não encontrado.', 404);
  }
  return apiOk(data, 'Participante carregado.');
}

/** PATCH /api/v1/people/[id] — update participant, funnel stage, follow-up, or consultant promotion. */
export async function PATCH(request: NextRequest, context: RouteContext) {
  const auth = await requireAuthenticatedTenant();
  if (!auth.ok) return auth.response;
  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError('JSON inválido.', 400);
  }

  // Handle restoring an archived (soft-deleted) person
  if (typeof body === 'object' && body !== null && (body as { restore?: boolean }).restore === true) {
    const { data: archivedRow } = await auth.ctx.supabase
      .from('people')
      .select('id, phone')
      .eq('tenant_id', auth.ctx.tenant.id)
      .eq('id', id)
      .not('deleted_at', 'is', null)
      .maybeSingle();

    if (!archivedRow) {
      return apiError('Cadastro arquivado não encontrado.', 404);
    }

    const { data: conflict } = await auth.ctx.supabase
      .from('people')
      .select('id, full_name')
      .eq('tenant_id', auth.ctx.tenant.id)
      .eq('phone', archivedRow.phone)
      .is('deleted_at', null)
      .maybeSingle();

    if (conflict) {
      return apiError(
        `Já existe um cadastro ativo com este WhatsApp (${conflict.full_name}).`,
        409,
      );
    }

    const { data: restored, error: restoreError } = await auth.ctx.supabase
      .from('people')
      .update({ deleted_at: null })
      .eq('tenant_id', auth.ctx.tenant.id)
      .eq('id', id)
      .select(PEOPLE_COLUMNS)
      .single();

    if (restoreError || !restored) {
      return apiError('Não foi possível desarquivar este cadastro.', 500);
    }
    return apiOk(restored, 'Cadastro restaurado com sucesso.');
  }

  const parsed = personUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      parsed.error.issues[0]?.message || 'Dados inválidos.',
      422,
      parsed.error.flatten().fieldErrors,
    );
  }

  const { data: current } = await auth.ctx.supabase
    .from('people')
    .select('id, is_root, is_promoted_consultant, promoted_at')
    .eq('tenant_id', auth.ctx.tenant.id)
    .eq('id', id)
    .is('deleted_at', null)
    .maybeSingle();

  if (!current) {
    return apiError('Participante não encontrado.', 404);
  }

  const input = parsed.data;
  const updates: Record<string, unknown> = {};

  if (input.full_name !== undefined) updates.full_name = input.full_name;
  if (input.phone !== undefined) updates.phone = input.phone;
  if (input.email !== undefined) updates.email = input.email || null;
  if (input.cpf !== undefined) updates.cpf = input.cpf ? onlyDigits(input.cpf) : null;
  if (input.pix_key !== undefined) updates.pix_key = input.pix_key || null;
  if (input.pin) updates.pin_hash = hashPin(input.pin);
  if (input.role_name !== undefined) updates.role_name = input.role_name;
  if (input.intent !== undefined) updates.intent = input.intent;
  if (input.interest_goal !== undefined) updates.interest_goal = input.interest_goal || null;
  if (input.credit_range !== undefined) updates.credit_range = input.credit_range || null;
  if (input.funnel_stage !== undefined) {
    updates.funnel_stage = input.funnel_stage;
    if (input.contacted === undefined) {
      updates.contacted = input.funnel_stage !== 'new';
    }
    if (input.funnel_stage !== 'new') {
      updates.last_contacted_at = new Date().toISOString();
    }
  }
  if (input.contacted !== undefined) {
    updates.contacted = input.contacted;
    if (input.contacted) {
      updates.last_contacted_at = new Date().toISOString();
    }
  }
  if (input.next_followup_at !== undefined) updates.next_followup_at = input.next_followup_at || null;
  if (input.loss_reason !== undefined) updates.loss_reason = input.loss_reason || null;
  if (input.tags !== undefined) updates.tags = input.tags;
  if (input.notes !== undefined) updates.notes = input.notes || null;
  if (input.address !== undefined) updates.address = input.address;
  if (input.custom_data !== undefined) updates.custom_data = input.custom_data;
  if (input.clear_duplicate_alert) updates.duplicate_alert = null;
  if (input.parent_id !== undefined && !current.is_root && input.parent_id !== id) {
    updates.parent_id = input.parent_id;
  }

  if (input.is_promoted_consultant !== undefined) {
    updates.is_promoted_consultant = input.is_promoted_consultant;
    if (input.is_promoted_consultant && !current.promoted_at) {
      updates.promoted_at = new Date().toISOString();
    } else if (!input.is_promoted_consultant) {
      updates.promoted_at = null;
    }
  }

  const { data: updated, error } = await auth.ctx.supabase
    .from('people')
    .update(updates)
    .eq('tenant_id', auth.ctx.tenant.id)
    .eq('id', id)
    .select(PEOPLE_COLUMNS)
    .single();

  if (error || !updated) {
    return apiError('Não foi possível atualizar o cadastro (verifique se o telefone já está em uso).', 400);
  }

  return apiOk(updated, 'Cadastro atualizado.');
}

/** DELETE /api/v1/people/[id] — soft delete participant (preserves tree integrity). */
export async function DELETE(_request: NextRequest, context: RouteContext) {
  const auth = await requireAuthenticatedTenant();
  if (!auth.ok) return auth.response;
  const { id } = await context.params;

  const { data: target } = await auth.ctx.supabase
    .from('people')
    .select('id, is_root')
    .eq('tenant_id', auth.ctx.tenant.id)
    .eq('id', id)
    .is('deleted_at', null)
    .maybeSingle();

  if (!target) {
    return apiError('Participante não encontrado.', 404);
  }
  if (target.is_root) {
    return apiError('O nó raiz do consultor não pode ser removido.', 400);
  }

  const { count: childrenCount } = await auth.ctx.supabase
    .from('people')
    .select('id', { count: 'exact', head: true })
    .eq('tenant_id', auth.ctx.tenant.id)
    .eq('parent_id', id)
    .is('deleted_at', null);

  if ((childrenCount ?? 0) > 0) {
    return apiError(
      'Esta pessoa possui indicados abaixo dela na árvore. Reatribua a origem antes de arquivar.',
      409,
    );
  }

  const { error } = await auth.ctx.supabase
    .from('people')
    .update({ deleted_at: new Date().toISOString() })
    .eq('tenant_id', auth.ctx.tenant.id)
    .eq('id', id);

  if (error) {
    return apiError('Não foi possível arquivar este cadastro.', 500);
  }

  return apiOk({ id }, 'Participante arquivado com sucesso.');
}
