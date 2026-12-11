import { NextRequest, NextResponse } from 'next/server';
import {
  apiError,
  apiOk,
  INSTALLMENTS_COLUMNS,
  PEOPLE_COLUMNS,
  requireAuthenticatedTenant,
  SALES_COLUMNS,
} from '@/lib/server/api';
import { computeLevelsMap } from '@/lib/tree';
import { formatCpf, formatDateTimeBr, formatPhone } from '@/lib/masks';
import type { PersonRecord } from '@/types/domain';

function csvEscape(value: string | number | null | undefined): string {
  const str = String(value ?? '');
  return `"${str.replace(/"/g, '""')}"`;
}

/** GET /api/v1/backup?format=json|csv — exports complete tenant backup or CSV spreadsheet. */
export async function GET(request: NextRequest) {
  const auth = await requireAuthenticatedTenant();
  if (!auth.ok) return auth.response;

  const format = request.nextUrl.searchParams.get('format') ?? 'json';
  const [{ data: people }, { data: sales }, { data: installments }] = await Promise.all([
    auth.ctx.supabase
      .from('people')
      .select(PEOPLE_COLUMNS)
      .eq('tenant_id', auth.ctx.tenant.id)
      .is('deleted_at', null),
    auth.ctx.supabase
      .from('sales')
      .select(SALES_COLUMNS)
      .eq('tenant_id', auth.ctx.tenant.id)
      .is('deleted_at', null),
    auth.ctx.supabase
      .from('bonus_installments')
      .select(INSTALLMENTS_COLUMNS)
      .eq('tenant_id', auth.ctx.tenant.id)
      .is('deleted_at', null),
  ]);

  const peopleList = (people ?? []) as PersonRecord[];

  if (format === 'csv') {
    const levels = computeLevelsMap(peopleList);
    const byId = new Map(peopleList.map((p) => [p.id, p]));
    const headers = [
      'ID',
      'Nivel',
      'Papel',
      'Nome',
      'Telefone',
      'Email',
      'CPF',
      'Chave Pix',
      'Origem',
      'Intencao',
      'Funil',
      'Consultor Promovido',
      'Cadastrado Em',
    ];
    const lines = [headers.map(csvEscape).join(';')];
    for (const person of peopleList) {
      const parentName = person.parent_id ? byId.get(person.parent_id)?.full_name ?? '' : 'Raiz';
      lines.push(
        [
          person.referral_code,
          levels.get(person.id) ?? 0,
          person.role_name,
          person.full_name,
          formatPhone(person.phone),
          person.email ?? '',
          person.cpf ? formatCpf(person.cpf) : '',
          person.pix_key ?? '',
          parentName,
          person.intent === 'buyer' ? 'Quer Simular' : 'Indicador',
          person.funnel_stage,
          person.is_promoted_consultant ? 'Sim' : 'Nao',
          formatDateTimeBr(person.created_at),
        ]
          .map(csvEscape)
          .join(';'),
      );
    }

    return new NextResponse(`\uFEFF${lines.join('\r\n')}`, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="indike-rede-${new Date().toISOString().slice(0, 10)}.csv"`,
      },
    });
  }

  return apiOk(
    {
      exportedAt: new Date().toISOString(),
      version: '1.0',
      tenant: { name: auth.ctx.tenant.name, settings: auth.ctx.tenant.settings },
      people: peopleList,
      sales: sales ?? [],
      installments: installments ?? [],
    },
    'Backup JSON gerado.',
  );
}

/** POST /api/v1/backup — imports people from a previously exported JSON backup (non-destructive merge). */
export async function POST(request: NextRequest) {
  const auth = await requireAuthenticatedTenant();
  if (!auth.ok) return auth.response;

  let payload: { tenant?: { name?: string; settings?: unknown }; people?: PersonRecord[] };
  try {
    payload = await request.json();
  } catch {
    return apiError('Arquivo JSON inválido.', 400);
  }

  if (!payload || !Array.isArray(payload.people)) {
    return apiError('Estrutura de backup inválida (lista de pessoas ausente).', 422);
  }

  if (payload.tenant?.name || payload.tenant?.settings) {
    const tenantPatch: Record<string, unknown> = {};
    if (payload.tenant.name) tenantPatch.name = payload.tenant.name;
    if (payload.tenant.settings) tenantPatch.settings = payload.tenant.settings;
    await auth.ctx.supabase
      .from('tenants')
      .update(tenantPatch)
      .eq('id', auth.ctx.tenant.id);
  }

  let imported = 0;
  let skipped = 0;

  for (const person of payload.people) {
    if (person.is_root || !person.phone || !person.full_name) {
      skipped += 1;
      continue;
    }
    const { data: exists } = await auth.ctx.supabase
      .from('people')
      .select('id')
      .eq('tenant_id', auth.ctx.tenant.id)
      .eq('phone', person.phone)
      .is('deleted_at', null)
      .maybeSingle();

    if (exists) {
      skipped += 1;
      continue;
    }

    const { error } = await auth.ctx.supabase.from('people').insert({
      tenant_id: auth.ctx.tenant.id,
      referral_code: person.referral_code,
      parent_id: auth.ctx.tenant.root_person_id,
      is_root: false,
      full_name: person.full_name,
      phone: person.phone,
      email: person.email ?? null,
      cpf: person.cpf ?? null,
      pix_key: person.pix_key ?? null,
      role_name: person.role_name || 'Indicador',
      intent: person.intent || 'referrer',
      interest_goal: person.interest_goal ?? null,
      credit_range: person.credit_range ?? null,
      funnel_stage: person.funnel_stage || 'new',
      contacted: Boolean(person.contacted),
      next_followup_at: person.next_followup_at ?? null,
      notes: person.notes ?? null,
      is_promoted_consultant: Boolean(person.is_promoted_consultant),
      promoted_at: person.promoted_at ?? null,
      address: person.address ?? {},
      custom_data: person.custom_data ?? {},
    });

    if (error) skipped += 1;
    else imported += 1;
  }

  return apiOk({ imported, skipped }, `Importação concluída: ${imported} adicionados, ${skipped} ignorados.`);
}
