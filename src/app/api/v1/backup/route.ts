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
import { formatCpf, formatDateTimeBr, formatPhone, onlyDigits } from '@/lib/masks';
import { tenantUpdateSchema } from '@/lib/validators';
import { generateReferralCode } from '@/lib/server/security';
import type { PersonRecord } from '@/types/domain';

const MAX_BACKUP_BYTES = 2 * 1024 * 1024;
const MAX_IMPORT_PEOPLE = 2000;

function csvEscape(value: string | number | null | undefined): string {
  const raw = String(value ?? '');
  // Neutralize CSV formula injection (Excel/Sheets cells starting with =, +, -, @, tab, CR)
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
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

  const contentLength = Number(request.headers.get('content-length') ?? 0);
  if (contentLength > MAX_BACKUP_BYTES) {
    return apiError('Arquivo de backup excede o limite máximo permitido de 2 MB.', 413);
  }

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return apiError('Não foi possível ler o arquivo enviado.', 400);
  }

  if (Buffer.byteLength(rawText, 'utf8') > MAX_BACKUP_BYTES) {
    return apiError('Arquivo de backup excede o limite máximo permitido de 2 MB.', 413);
  }

  let payload: { tenant?: { name?: string; settings?: unknown }; people?: PersonRecord[] };
  try {
    payload = JSON.parse(rawText);
  } catch {
    return apiError('Arquivo JSON inválido.', 400);
  }

  if (!payload || !Array.isArray(payload.people)) {
    return apiError('Estrutura de backup inválida (lista de pessoas ausente).', 422);
  }

  if (payload.people.length > MAX_IMPORT_PEOPLE) {
    return apiError(`Limite máximo de ${MAX_IMPORT_PEOPLE} contatos por importação.`, 422);
  }

  if (payload.tenant?.name || payload.tenant?.settings) {
    const validatedTenant = tenantUpdateSchema.safeParse({
      name: payload.tenant.name,
      settings: payload.tenant.settings,
    });
    if (validatedTenant.success) {
      const tenantPatch: Record<string, unknown> = {};
      if (validatedTenant.data.name) tenantPatch.name = validatedTenant.data.name;
      if (validatedTenant.data.settings) tenantPatch.settings = validatedTenant.data.settings;
      if (Object.keys(tenantPatch).length > 0) {
        await auth.ctx.supabase
          .from('tenants')
          .update(tenantPatch)
          .eq('id', auth.ctx.tenant.id);
      }
    }
  }

  let imported = 0;
  let skipped = 0;

  for (const person of payload.people) {
    const cleanPhone = typeof person.phone === 'string' ? onlyDigits(person.phone) : '';
    const cleanName = typeof person.full_name === 'string' ? person.full_name.trim().slice(0, 120) : '';
    if (person.is_root || cleanPhone.length < 10 || cleanPhone.length > 11 || cleanName.length < 2) {
      skipped += 1;
      continue;
    }
    const { data: exists } = await auth.ctx.supabase
      .from('people')
      .select('id')
      .eq('tenant_id', auth.ctx.tenant.id)
      .eq('phone', cleanPhone)
      .is('deleted_at', null)
      .maybeSingle();

    if (exists) {
      skipped += 1;
      continue;
    }

    const cleanCode =
      typeof person.referral_code === 'string' && /^[A-Z0-9-]{4,32}$/.test(person.referral_code.trim())
        ? person.referral_code.trim()
        : generateReferralCode('IND');
    const cleanCpf = typeof person.cpf === 'string' ? onlyDigits(person.cpf) : '';

    const { error } = await auth.ctx.supabase.from('people').insert({
      tenant_id: auth.ctx.tenant.id,
      referral_code: cleanCode,
      parent_id: auth.ctx.tenant.root_person_id,
      is_root: false,
      full_name: cleanName,
      phone: cleanPhone,
      email: typeof person.email === 'string' && person.email.trim() ? person.email.trim().slice(0, 160) : null,
      cpf: cleanCpf.length === 11 ? cleanCpf : null,
      pix_key: typeof person.pix_key === 'string' && person.pix_key.trim() ? person.pix_key.trim().slice(0, 140) : null,
      role_name: typeof person.role_name === 'string' && person.role_name.trim() ? person.role_name.trim().slice(0, 60) : 'Indicador',
      intent: person.intent === 'buyer' ? 'buyer' : 'referrer',
      interest_goal: typeof person.interest_goal === 'string' ? person.interest_goal.slice(0, 120) : null,
      credit_range: typeof person.credit_range === 'string' ? person.credit_range.slice(0, 60) : null,
      funnel_stage: ['new', 'contacted', 'negotiating', 'closed', 'cold', 'referrer_only'].includes(person.funnel_stage)
        ? person.funnel_stage
        : 'new',
      contacted: Boolean(person.contacted),
      next_followup_at:
        typeof person.next_followup_at === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(person.next_followup_at)
          ? person.next_followup_at
          : null,
      notes: typeof person.notes === 'string' ? person.notes.slice(0, 2000) : null,
      is_promoted_consultant: Boolean(person.is_promoted_consultant),
      promoted_at: person.promoted_at ?? null,
      address: person.address && typeof person.address === 'object' ? person.address : {},
      custom_data: person.custom_data && typeof person.custom_data === 'object' ? person.custom_data : {},
    });

    if (error) skipped += 1;
    else imported += 1;
  }

  return apiOk({ imported, skipped }, `Importação concluída: ${imported} adicionados, ${skipped} ignorados.`);
}
