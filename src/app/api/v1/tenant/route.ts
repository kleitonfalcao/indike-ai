import { NextRequest } from 'next/server';
import {
  apiError,
  apiOk,
  requireAuthenticatedTenant,
  TENANT_COLUMNS,
} from '@/lib/server/api';
import { tenantUpdateSchema } from '@/lib/validators';

/** GET /api/v1/tenant — returns consultant tenant (allowed even when expired so UI can show renewal screen). */
export async function GET() {
  const auth = await requireAuthenticatedTenant({ allowExpired: true });
  if (!auth.ok) return auth.response;
  return apiOk(auth.ctx.tenant, 'Configuração carregada.');
}

/** PATCH /api/v1/tenant — updates White-Label identity, bonus rules, roles, KPIs, and copies. */
export async function PATCH(request: NextRequest) {
  const auth = await requireAuthenticatedTenant();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError('JSON inválido.', 400);
  }

  const parsed = tenantUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      parsed.error.issues[0]?.message || 'Dados de configuração inválidos.',
      422,
      parsed.error.flatten().fieldErrors,
    );
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.name) updates.name = parsed.data.name;
  if (parsed.data.settings) updates.settings = parsed.data.settings;

  const { data, error } = await auth.ctx.supabase
    .from('tenants')
    .update(updates)
    .eq('id', auth.ctx.tenant.id)
    .select(TENANT_COLUMNS)
    .single();

  if (error || !data) {
    return apiError('Não foi possível salvar os ajustes.', 500);
  }

  return apiOk(data, 'Ajustes salvos com sucesso.');
}
