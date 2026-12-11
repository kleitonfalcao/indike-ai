import { NextRequest } from 'next/server';
import {
  apiError,
  apiOk,
  INSTALLMENTS_COLUMNS,
  requireAuthenticatedTenant,
} from '@/lib/server/api';
import { installmentUpdateSchema } from '@/lib/validators';

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** PATCH /api/v1/installments/[id] — toggle paid status or edit due date/amount. */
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

  const parsed = installmentUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message || 'Dados inválidos.', 422);
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.due_date !== undefined) updates.due_date = parsed.data.due_date;
  if (parsed.data.amount !== undefined) updates.amount = parsed.data.amount;
  if (parsed.data.is_paid !== undefined) {
    updates.is_paid = parsed.data.is_paid;
    updates.paid_at = parsed.data.is_paid ? new Date().toISOString() : null;
  }

  const { data: updated, error } = await auth.ctx.supabase
    .from('bonus_installments')
    .update(updates)
    .eq('tenant_id', auth.ctx.tenant.id)
    .eq('id', id)
    .is('deleted_at', null)
    .select(INSTALLMENTS_COLUMNS)
    .single();

  if (error || !updated) {
    return apiError('Parcela não encontrada.', 404);
  }

  // Sync parent sale status (paid_off <-> active) if not cancelled/paused
  const { data: siblings } = await auth.ctx.supabase
    .from('bonus_installments')
    .select('is_paid, is_cancelled')
    .eq('tenant_id', auth.ctx.tenant.id)
    .eq('sale_id', updated.sale_id)
    .is('deleted_at', null);

  const activeSiblings = (siblings ?? []).filter((item) => !item.is_cancelled);
  if (activeSiblings.length > 0) {
    const allPaid = activeSiblings.every((item) => item.is_paid);
    await auth.ctx.supabase
      .from('sales')
      .update({ status: allPaid ? 'paid_off' : 'active' })
      .eq('tenant_id', auth.ctx.tenant.id)
      .eq('id', updated.sale_id)
      .in('status', ['active', 'paid_off']);
  }

  return apiOk(updated, 'Parcela atualizada.');
}
