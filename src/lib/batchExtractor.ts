import { FUNNEL_STAGE_LABELS } from '@/lib/constants';
import { formatPhone, onlyDigits } from '@/lib/masks';
import { buildReferralUrl } from '@/lib/tree';
import type { FunnelStage, PersonIntent, PersonRecord } from '@/types/domain';

export interface CampaignFilters {
  stage: 'all' | FunnelStage;
  intent: 'all' | PersonIntent;
  interestGoal: string;
  tag: string;
  levelScope: string; // 'all' | '1' | '2plus' | 'exact:2' | 'exact:3' ...
  ignoreContactedDays: number;
}

export interface CampaignFilterResult {
  eligible: PersonRecord[];
  skippedByCooldown: number;
}

/** Normalize Brazilian phone to 55+DDD+NUMBER format for WhatsApp tools. */
export function toWhatsappE164Digits(rawPhone: string): string {
  const digits = onlyDigits(rawPhone);
  if (!digits) return '';
  return digits.startsWith('55') ? digits : `55${digits}`;
}

/** Format phone in Flowchat-friendly format: +55 11 99999-0101 (or +55 11 9999-0101). */
export function toFlowchatPhone(rawPhone: string): string {
  const e164 = toWhatsappE164Digits(rawPhone);
  if (!e164) return '';
  const local = e164.slice(2);
  if (local.length === 11) {
    return `+55 ${local.slice(0, 2)} ${local.slice(2, 7)}-${local.slice(7)}`;
  }
  if (local.length === 10) {
    return `+55 ${local.slice(0, 2)} ${local.slice(2, 6)}-${local.slice(6)}`;
  }
  return `+${e164}`;
}

/** Filter non-root network contacts for batch extraction with anti-spam cooldown support. */
export function filterPeopleForCampaign(
  people: PersonRecord[],
  levelsMap: Map<string, number>,
  filters: CampaignFilters,
): CampaignFilterResult {
  const nowMs = Date.now();
  const cooldownMs = filters.ignoreContactedDays * 86_400_000;
  const eligible: PersonRecord[] = [];
  let skippedByCooldown = 0;

  for (const person of people) {
    if (person.is_root) continue;
    if (filters.stage !== 'all' && person.funnel_stage !== filters.stage) continue;
    if (filters.intent !== 'all' && person.intent !== filters.intent) continue;
    if (filters.interestGoal && person.interest_goal !== filters.interestGoal) continue;
    if (filters.tag && !(person.tags ?? []).includes(filters.tag)) continue;

    const level = levelsMap.get(person.id) ?? 1;
    if (filters.levelScope === '1' && level !== 1) continue;
    if (filters.levelScope === '2plus' && level < 2) continue;
    if (filters.levelScope.startsWith('exact:')) {
      const targetLvl = Number(filters.levelScope.slice(6));
      if (level !== targetLvl) continue;
    }

    if (cooldownMs > 0 && person.last_contacted_at) {
      const lastMs = new Date(person.last_contacted_at).getTime();
      if (Number.isFinite(lastMs) && nowMs - lastMs < cooldownMs) {
        skippedByCooldown += 1;
        continue;
      }
    }

    eligible.push(person);
  }

  return { eligible, skippedByCooldown };
}

/** Split a list of people into fixed-size batches (e.g. 20, 30, 50, 100). */
export function splitIntoBatches<T>(items: T[], batchSize: number): T[][] {
  const safeSize = Math.max(1, Math.trunc(batchSize));
  const batches: T[][] = [];
  for (let i = 0; i < items.length; i += safeSize) {
    batches.push(items.slice(i, i + safeSize));
  }
  return batches;
}

function csvCell(value: string | number | null | undefined): string {
  return `"${String(value ?? '').replace(/"/g, '""')}"`;
}

/** Build a UTF-8 BOM CSV file ready for Excel and WhatsApp campaign tools. */
export function buildBatchCsv(batch: PersonRecord[], baseUrl: string): string {
  const headers = [
    'Nome',
    'Telefone_55',
    'Telefone_Formatado',
    'Link_Exclusivo',
    'Estagio',
    'Objetivo',
    'Motivo_Geladeira',
    'Tags',
  ];
  const lines = [headers.map(csvCell).join(';')];

  for (const person of batch) {
    lines.push(
      [
        person.full_name,
        toWhatsappE164Digits(person.phone),
        formatPhone(person.phone),
        buildReferralUrl(baseUrl, person.referral_code),
        FUNNEL_STAGE_LABELS[person.funnel_stage],
        person.interest_goal ?? '',
        person.loss_reason ?? '',
        (person.tags ?? []).join(', '),
      ]
        .map(csvCell)
        .join(';'),
    );
  }

  return `\uFEFF${lines.join('\r\n')}`;
}

/** Build a clean TXT list compatible with Flowchat (+55 DD 99999-0101, Nome) or numbers only. */
export function buildBatchTxt(
  batch: PersonRecord[],
  mode: 'flowchat_phone_name' | 'phones_only',
): string {
  return batch
    .map((person) => {
      if (mode === 'phones_only') {
        return `+${toWhatsappE164Digits(person.phone)}`;
      }
      const safeName = person.full_name.replace(/[\r\n,]+/g, ' ').trim();
      return `${toFlowchatPhone(person.phone)}, ${safeName}`;
    })
    .join('\r\n');
}

/** Trigger client-side download for generated CSV or TXT batch files. */
export function downloadTextFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
