import { NextRequest } from 'next/server';
import {
  apiError,
  apiOk,
  PEOPLE_COLUMNS,
  requireAuthenticatedTenant,
} from '@/lib/server/api';
import { generateReferralCode, hashPin } from '@/lib/server/security';
import { personCreateSchema } from '@/lib/validators';
import { onlyDigits } from '@/lib/masks';

/** GET /api/v1/people — paginated list of active (or ?archived=true) people in referral tree. */
export async function GET(request: NextRequest) {
  const auth = await requireAuthenticatedTenant();
  if (!auth.ok) return auth.response;

  const archived = request.nextUrl.searchParams.get('archived') === 'true';
  const page = Math.max(1, Number(request.nextUrl.searchParams.get('page') ?? 1));
  const limit = Math.min(500, Math.max(1, Number(request.nextUrl.searchParams.get('limit') ?? 500)));
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let query = auth.ctx.supabase
    .from('people')
    .select(archived ? `${PEOPLE_COLUMNS}, deleted_at` : PEOPLE_COLUMNS, { count: 'exact' })
    .eq('tenant_id', auth.ctx.tenant.id);

  query = archived ? query.not('deleted_at', 'is', null) : query.is('deleted_at', null);

  const { data, count, error } = await query
    .order(archived ? 'deleted_at' : 'created_at', { ascending: false })
    .range(from, to);

  if (error) {
    return apiError('Falha ao listar participantes.', 500);
  }

  return apiOk({ items: data ?? [], total: count ?? 0, page, limit }, 'Participantes listados.');
}

/** POST /api/v1/people — creates a new participant manually in the consultant panel. */
export async function POST(request: NextRequest) {
  const auth = await requireAuthenticatedTenant();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError('JSON inválido.', 400);
  }

  const parsed = personCreateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      parsed.error.issues[0]?.message || 'Verifique os campos preenchidos.',
      422,
      parsed.error.flatten().fieldErrors,
    );
  }

  const input = parsed.data;
  const { data: dup } = await auth.ctx.supabase
    .from('people')
    .select('id, full_name, referral_code')
    .eq('tenant_id', auth.ctx.tenant.id)
    .eq('phone', input.phone)
    .is('deleted_at', null)
    .maybeSingle();

  if (dup) {
    return apiError(
      `Já existe um cadastro com este telefone: ${dup.full_name} (${dup.referral_code}).`,
      409,
    );
  }

  const parentId = input.parent_id ?? auth.ctx.tenant.root_person_id;
  const { data: created, error } = await auth.ctx.supabase
    .from('people')
    .insert({
      tenant_id: auth.ctx.tenant.id,
      referral_code: generateReferralCode('IND'),
      parent_id: parentId,
      is_root: false,
      full_name: input.full_name,
      phone: input.phone,
      email: input.email || null,
      cpf: input.cpf ? onlyDigits(input.cpf) : null,
      pix_key: input.pix_key || null,
      pin_hash: input.pin ? hashPin(input.pin) : null,
      role_name: input.role_name,
      intent: input.intent,
      interest_goal: input.interest_goal || null,
      credit_range: input.credit_range || null,
      funnel_stage: input.funnel_stage,
      contacted: input.contacted || input.funnel_stage !== 'new',
      next_followup_at: input.next_followup_at || null,
      loss_reason: input.loss_reason || null,
      tags: input.tags ?? [],
      last_contacted_at:
        input.contacted || input.funnel_stage !== 'new' ? new Date().toISOString() : null,
      notes: input.notes || null,
      is_promoted_consultant: input.is_promoted_consultant,
      promoted_at: input.is_promoted_consultant ? new Date().toISOString() : null,
      address: input.address ?? {},
      custom_data: input.custom_data ?? {},
    })
    .select(PEOPLE_COLUMNS)
    .single();

  if (error || !created) {
    return apiError('Não foi possível criar o cadastro.', 500);
  }

  return apiOk(created, 'Cadastro criado com sucesso.', 201);
}
