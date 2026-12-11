import { NextRequest } from 'next/server';
import {
  apiError,
  apiOk,
  INSTALLMENTS_COLUMNS,
  requireAuthenticatedTenant,
  SALES_COLUMNS,
} from '@/lib/server/api';
import { buildInstallmentSchedule } from '@/lib/bonus';
import { saleCreateSchema } from '@/lib/validators';

/** GET /api/v1/sales — list sales and their bonus installments for the authenticated tenant. */
export async function GET(request: NextRequest) {
  const auth = await requireAuthenticatedTenant();
  if (!auth.ok) return auth.response;

  const buyerId = request.nextUrl.searchParams.get('buyerId');
  const limit = Math.min(500, Math.max(1, Number(request.nextUrl.searchParams.get('limit') ?? 500)));

  let salesQuery = auth.ctx.supabase
    .from('sales')
    .select(SALES_COLUMNS)
    .eq('tenant_id', auth.ctx.tenant.id)
    .is('deleted_at', null)
    .order('sale_date', { ascending: false })
    .limit(limit);

  if (buyerId) {
    salesQuery = salesQuery.eq('buyer_person_id', buyerId);
  }

  const [{ data: sales, error: salesError }, { data: installments, error: instError }] =
    await Promise.all([
      salesQuery,
      auth.ctx.supabase
        .from('bonus_installments')
        .select(INSTALLMENTS_COLUMNS)
        .eq('tenant_id', auth.ctx.tenant.id)
        .is('deleted_at', null)
        .order('due_date', { ascending: true })
        .limit(3000),
    ]);

  if (salesError || instError) {
    return apiError('Falha ao carregar vendas e parcelas.', 500);
  }

  return apiOk(
    { sales: sales ?? [], installments: installments ?? [] },
    'Vendas carregadas.',
  );
}

/** POST /api/v1/sales — register a new sale (1:N per buyer) and generate 1x–12x installments. */
export async function POST(request: NextRequest) {
  const auth = await requireAuthenticatedTenant();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError('JSON inválido.', 400);
  }

  const parsed = saleCreateSchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      parsed.error.issues[0]?.message || 'Dados da venda inválidos.',
      422,
      parsed.error.flatten().fieldErrors,
    );
  }

  const input = parsed.data;
  const { data: buyer } = await auth.ctx.supabase
    .from('people')
    .select('id, parent_id')
    .eq('tenant_id', auth.ctx.tenant.id)
    .eq('id', input.buyer_person_id)
    .is('deleted_at', null)
    .maybeSingle();

  if (!buyer) {
    return apiError('Comprador não encontrado.', 404);
  }

  // Determine direct beneficiary (1-to-1 rule, checking consultant graduation)
  let beneficiaryId: string | null =
    input.beneficiary_person_id !== undefined
      ? input.beneficiary_person_id
      : buyer.parent_id;

  if (beneficiaryId) {
    const { data: beneficiary } = await auth.ctx.supabase
      .from('people')
      .select('id, is_root, is_promoted_consultant, promoted_at')
      .eq('tenant_id', auth.ctx.tenant.id)
      .eq('id', beneficiaryId)
      .is('deleted_at', null)
      .maybeSingle();

    if (!beneficiary || beneficiary.is_root) {
      beneficiaryId = null;
    } else if (
      beneficiary.is_promoted_consultant &&
      beneficiary.promoted_at &&
      input.sale_date >= beneficiary.promoted_at.slice(0, 10)
    ) {
      beneficiaryId = null;
    }
  }

  const schedule = buildInstallmentSchedule({
    creditValue: input.credit_value,
    commissionRate: input.commission_rate,
    commissionValue: input.commission_value,
    ruleMode: input.bonus_rule_mode,
    ruleValue: beneficiaryId ? input.bonus_rule_value : 0,
    installmentsCount: input.installments_count,
    firstDueDate: input.first_due_date,
  });

  const { data: sale, error: saleError } = await auth.ctx.supabase
    .from('sales')
    .insert({
      tenant_id: auth.ctx.tenant.id,
      buyer_person_id: buyer.id,
      beneficiary_person_id: beneficiaryId,
      sale_date: input.sale_date,
      credit_value: input.credit_value,
      commission_rate: input.commission_rate ?? null,
      commission_value: schedule.commissionValue || null,
      bonus_rule_mode: input.bonus_rule_mode,
      bonus_rule_value: beneficiaryId ? input.bonus_rule_value : 0,
      bonus_total: beneficiaryId ? schedule.bonusTotal : 0,
      installments_count: input.installments_count,
      status: beneficiaryId && schedule.bonusTotal > 0 ? 'active' : 'paid_off',
      notes: input.notes || null,
    })
    .select(SALES_COLUMNS)
    .single();

  if (saleError || !sale) {
    return apiError('Não foi possível registrar a venda.', 500);
  }

  let createdInstallments: unknown[] = [];
  if (beneficiaryId && schedule.bonusTotal > 0) {
    const rows = schedule.installments.map((item) => ({
      tenant_id: auth.ctx.tenant.id,
      sale_id: sale.id,
      beneficiary_person_id: beneficiaryId,
      installment_number: item.installment_number,
      total_installments: item.total_installments,
      amount: item.amount,
      due_date: item.due_date,
      is_paid: false,
      is_cancelled: false,
    }));

    const { data: instData } = await auth.ctx.supabase
      .from('bonus_installments')
      .insert(rows)
      .select(INSTALLMENTS_COLUMNS);

    createdInstallments = instData ?? [];
  }

  await auth.ctx.supabase
    .from('people')
    .update({ funnel_stage: 'closed', contacted: true })
    .eq('tenant_id', auth.ctx.tenant.id)
    .eq('id', buyer.id);

  return apiOk(
    { sale, installments: createdInstallments },
    'Venda registrada com sucesso.',
    201,
  );
}
