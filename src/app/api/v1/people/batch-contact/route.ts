import { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiError, apiOk, requireAuthenticatedTenant } from '@/lib/server/api';

const batchContactSchema = z.object({
  personIds: z.array(z.string().uuid()).min(1, 'Selecione ao menos um contato.').max(200),
});

/**
 * POST /api/v1/people/batch-contact
 * Marks a batch of contacts as contacted now (updates last_contacted_at for anti-spam lock).
 */
export async function POST(request: NextRequest) {
  const auth = await requireAuthenticatedTenant();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError('JSON inválido.', 400);
  }

  const parsed = batchContactSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(parsed.error.issues[0]?.message || 'Lista de contatos inválida.', 422);
  }

  const nowIso = new Date().toISOString();
  const { error, count } = await auth.ctx.supabase
    .from('people')
    .update({ last_contacted_at: nowIso, contacted: true }, { count: 'exact' })
    .eq('tenant_id', auth.ctx.tenant.id)
    .in('id', parsed.data.personIds)
    .is('deleted_at', null);

  if (error) {
    return apiError('Não foi possível registrar abordagem em lote.', 500);
  }

  return apiOk(
    { updatedCount: count ?? parsed.data.personIds.length, contactedAt: nowIso },
    'Abordagem registrada com sucesso.',
  );
}
