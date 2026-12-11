import { NextRequest } from 'next/server';
import {
  apiError,
  apiOk,
  requireAuthenticatedTenant,
  SALES_COLUMNS,
} from '@/lib/server/api';
import { saleUpdateSchema } from '@/lib/validators';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** PATCH /api/v1/sales/[id] — update sale status (active/paused/cancelled/paid_off) & sync unpaid installments. */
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

  const parsed = saleUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message || 'Dados inválidos.', 422);
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.status !== undefined) updates.status = parsed.data.status;
  if (parsed.data.notes !== undefined) updates.notes = parsed.data.notes || null;

  const { data: updated, error } = await auth.ctx.supabase
    .from('sales')
    .update(updates)
    .eq('tenant_id', auth.ctx.tenant.id)
    .eq('id', id)
    .is('deleted_at', null)
    .select(SALES_COLUMNS)
    .single();

  if (error || !updated) {
    return apiError('Venda não encontrada.', 404);
  }

  if (parsed.data.status === 'cancelled') {
    await auth.ctx.supabase
      .from('bonus_installments')
      .update({ is_cancelled: true })
      .eq('tenant_id', auth.ctx.tenant.id)
      .eq('sale_id', id)
      .eq('is_paid', false)
      .is('deleted_at', null);
  } else if (parsed.data.status === 'active' || parsed.data.status === 'paused') {
    await auth.ctx.supabase
      .from('bonus_installments')
      .update({ is_cancelled: false })
      .eq('tenant_id', auth.ctx.tenant.id)
      .eq('sale_id', id)
      .eq('is_paid', false)
      .is('deleted_at', null);
  }

  return apiOk(updated, 'Status da venda atualizado.');
}

/** DELETE /api/v1/sales/[id] — soft delete a sale and its installments. */
export async function DELETE(_request: NextRequest, context: RouteContext) {
  const auth = await requireAuthenticatedTenant();
  if (!auth.ok) return auth.response;
  const { id } = await context.params;
  const now = new Date().toISOString();

  await auth.ctx.supabase
    .from('bonus_installments')
    .update({ deleted_at: now })
    .eq('tenant_id', auth.ctx.tenant.id)
    .eq('sale_id', id);

  const { error } = await auth.ctx.supabase
    .from('sales')
    .update({ deleted_at: now })
    .eq('tenant_id', auth.ctx.tenant.id)
    .eq('id', id);

  if (error) {
    return apiError('Não foi possível remover a venda.', 500);
  }

  return apiOk({ id }, 'Venda arquivada.');
}
