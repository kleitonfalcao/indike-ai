'use client';

import { useEffect, useMemo, useState } from 'react';
import { Download, ExternalLink, FileText, ShieldCheck } from 'lucide-react';
import { HelpTip } from '@/components/ui/HelpTip';
import { Badge, Button, Card, SelectField } from '@/components/ui/Primitives';
import { AssistedDispatchModal } from '@/components/admin/AssistedDispatchModal';
import { BatchListRows } from '@/components/admin/BatchListRows';
import {
  buildBatchCsv,
  buildBatchTxt,
  downloadTextFile,
  filterPeopleForCampaign,
  splitIntoBatches,
  type CampaignFilters,
} from '@/lib/batchExtractor';
import {
  buildFlowchatUrl,
  FUNNEL_STAGE_LABELS,
  resolveActiveObjectives,
  SUGGESTED_TAGS,
} from '@/lib/constants';
import { computeLevelsMap, countByLevel } from '@/lib/tree';
import type { FunnelStage, PersonIntent, PersonRecord, TenantRecord } from '@/types/domain';

interface BatchExtractorViewProps {
  people: PersonRecord[];
  tenant: TenantRecord;
  searchQuery?: string;
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

const BATCH_SIZES = [20, 30, 50, 100] as const;

/** Segmented batch extractor (.CSV / .TXT) + cooldown lock + assisted 1-by-1 dispatch. */
export function BatchExtractorView({
  people,
  tenant,
  searchQuery = '',
  onRefresh,
  onToast,
}: BatchExtractorViewProps) {
  const [origin, setOrigin] = useState('');
  const [batchSize, setBatchSize] = useState<number>(30);
  const [txtFormat, setTxtFormat] = useState<'flowchat_phone_name' | 'phones_only'>(
    'flowchat_phone_name',
  );
  const [copiedBatchIdx, setCopiedBatchIdx] = useState<number | null>(null);
  const [markingBatchIdx, setMarkingBatchIdx] = useState<number | null>(null);
  const [activeDispatch, setActiveDispatch] = useState<{
    label: string;
    batch: PersonRecord[];
  } | null>(null);

  const [filters, setFilters] = useState<CampaignFilters>({
    stage: 'cold',
    intent: 'all',
    interestGoal: '',
    tag: '',
    levelScope: 'all',
    ignoreContactedDays: 15,
  });

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const baseUrl = origin || process.env.NEXT_PUBLIC_APP_URL || 'https://indike-ai.vercel.app';
  const levelsMap = useMemo(() => computeLevelsMap(people), [people]);
  const levelSummary = useMemo(() => countByLevel(people, levelsMap), [people, levelsMap]);
  const activeObjectives = useMemo(
    () => resolveActiveObjectives(tenant.settings.creditObjectives),
    [tenant.settings.creditObjectives],
  );

  const availableTags = useMemo(() => {
    const set = new Set<string>(tenant.settings.availableTags ?? [...SUGGESTED_TAGS]);
    for (const p of people) {
      for (const tag of p.tags ?? []) set.add(tag);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [people, tenant.settings.availableTags]);

  const { eligible: rawEligible, skippedByCooldown } = useMemo(
    () => filterPeopleForCampaign(people, levelsMap, filters),
    [people, levelsMap, filters],
  );

  const eligible = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rawEligible;
    const digits = q.replace(/\D/g, '');
    return rawEligible.filter(
      (p) =>
        p.full_name.toLowerCase().includes(q) ||
        p.referral_code.toLowerCase().includes(q) ||
        (digits.length >= 2 && p.phone.includes(digits)),
    );
  }, [rawEligible, searchQuery]);

  const batches = useMemo(() => splitIntoBatches(eligible, batchSize), [eligible, batchSize]);

  async function markContactsAsApproached(personIds: string[], batchIndex?: number) {
    if (batchIndex !== undefined) setMarkingBatchIdx(batchIndex);
    try {
      const response = await fetch('/api/v1/people/batch-contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ personIds }),
      });
      if (!response.ok) {
        onToast('Erro ao registrar abordagem do lote.');
        return;
      }
      await onRefresh();
      if (batchIndex !== undefined) {
        onToast(`Lote ${batchIndex + 1} marcado como abordado hoje.`);
      }
    } finally {
      if (batchIndex !== undefined) setMarkingBatchIdx(null);
    }
  }

  function handleDownloadCsv(batch: PersonRecord[], index: number) {
    const csv = buildBatchCsv(batch, baseUrl);
    const today = new Date().toISOString().slice(0, 10);
    downloadTextFile(
      csv,
      `indike-campanha-lote-${index + 1}-${today}.csv`,
      'text/csv;charset=utf-8',
    );
    onToast(`Lote ${index + 1} exportado em .CSV (${batch.length} contatos).`);
  }

  function handleDownloadTxt(batch: PersonRecord[], index: number) {
    const txt = buildBatchTxt(batch, txtFormat);
    const today = new Date().toISOString().slice(0, 10);
    downloadTextFile(
      txt,
      `indike-campanha-lote-${index + 1}-${today}.txt`,
      'text/plain;charset=utf-8',
    );
    onToast(`Lote ${index + 1} exportado em .TXT (${batch.length} contatos).`);
  }

  async function handleCopyTxt(batch: PersonRecord[], index: number) {
    try {
      await navigator.clipboard.writeText(buildBatchTxt(batch, txtFormat));
      setCopiedBatchIdx(index);
      onToast(`Lote ${index + 1} copiado — pronto para colar no Flowchat.`);
      window.setTimeout(
        () => setCopiedBatchIdx((curr) => (curr === index ? null : curr)),
        2000,
      );
    } catch {
      onToast('Não foi possível copiar para a área de transferência.');
    }
  }

  return (
    <div className="space-y-5">
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5">
              <h2 className="text-base font-semibold text-[var(--color-text)]">
                Extrator em Lotes &amp; Campanhas de Recontato
              </h2>
              <HelpTip
                title="Extrator em Lotes & Trava Anti-Repetição"
                description="Filtra pessoas por estágio (ex.: Geladeira), modalidade, tag ou nível e fatia a lista em lotes seguros. Ao clicar em Marcar abordado em um lote, a Trava Anti-Repetição protege essas pessoas para que não recebam nova mensagem antes do prazo escolhido."
                example="Ex.: divida 120 contatos em lotes de 30 e exporte um lote por dia para o Flowchat ou dispare 1-a-1."
              />
            </div>
            <p className="text-xs text-[var(--color-text-muted)]">
              Segmente contatos da Geladeira ou da base ativa, divida em lotes seguros e exporte em .CSV, .TXT ou dispare 1-a-1 no WhatsApp.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="primary">{eligible.length} elegível(is)</Badge>
            <Badge tone="neutral">{batches.length} lote(s)</Badge>
            {skippedByCooldown > 0 && (
              <Badge tone="success">
                <ShieldCheck className="h-3 w-3" /> {skippedByCooldown} protegido(s) pela trava
              </Badge>
            )}
            {eligible.length > 0 && (
              <>
                <Button
                  variant="secondary"
                  className="px-3 text-xs"
                  onClick={() => {
                    const today = new Date().toISOString().slice(0, 10);
                    downloadTextFile(
                      buildBatchCsv(eligible, baseUrl),
                      `indike-todos-elegiveis-${today}.csv`,
                      'text/csv;charset=utf-8',
                    );
                    onToast(`Todos os ${eligible.length} contatos exportados em .CSV.`);
                  }}
                >
                  <Download className="h-3.5 w-3.5" /> Baixar Todos (.CSV)
                </Button>
                <Button
                  variant="secondary"
                  className="px-3 text-xs"
                  onClick={() => {
                    const today = new Date().toISOString().slice(0, 10);
                    downloadTextFile(
                      buildBatchTxt(eligible, txtFormat),
                      `indike-todos-elegiveis-${today}.txt`,
                      'text/plain;charset=utf-8',
                    );
                    onToast(`Todos os ${eligible.length} contatos exportados em .TXT.`);
                  }}
                >
                  <FileText className="h-3.5 w-3.5" /> Baixar Todos (.TXT)
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <SelectField
            label="Estágio do Funil"
            value={filters.stage}
            onChange={(e) =>
              setFilters((f) => ({ ...f, stage: e.target.value as 'all' | FunnelStage }))
            }
          >
            <option value="all">Todos os estágios</option>
            {(Object.keys(FUNNEL_STAGE_LABELS) as FunnelStage[]).map((stage) => (
              <option key={stage} value={stage}>
                {FUNNEL_STAGE_LABELS[stage]}
              </option>
            ))}
          </SelectField>

          <SelectField
            label="Intenção"
            value={filters.intent}
            onChange={(e) =>
              setFilters((f) => ({ ...f, intent: e.target.value as 'all' | PersonIntent }))
            }
          >
            <option value="all">Todos</option>
            <option value="buyer">Quer Simular Consórcio</option>
            <option value="referrer">Apenas Indicadores</option>
          </SelectField>

          <SelectField
            label="Objetivo / Modalidade"
            value={filters.interestGoal}
            onChange={(e) => setFilters((f) => ({ ...f, interestGoal: e.target.value }))}
          >
            <option value="">Todas as modalidades</option>
            {activeObjectives.map((goal) => (
              <option key={goal} value={goal}>
                {goal}
              </option>
            ))}
          </SelectField>

          <SelectField
            label="Etiqueta (Tag)"
            value={filters.tag}
            onChange={(e) => setFilters((f) => ({ ...f, tag: e.target.value }))}
          >
            <option value="">Todas as tags</option>
            {availableTags.map((tag) => (
              <option key={tag} value={tag}>
                #{tag}
              </option>
            ))}
          </SelectField>

          <SelectField
            label="Nível na Árvore"
            value={filters.levelScope}
            onChange={(e) => setFilters((f) => ({ ...f, levelScope: e.target.value }))}
          >
            <option value="all">Todos os níveis</option>
            <option value="1">Apenas Nível 1 (diretos)</option>
            <option value="2plus">Nível 2 em diante (todos)</option>
            {levelSummary
              .filter((item) => item.level >= 2)
              .map((item) => (
                <option key={item.level} value={`exact:${item.level}`}>
                  Somente Nível {item.level} ({item.count})
                </option>
              ))}
          </SelectField>

          <SelectField
            label="Trava Anti-Repetição"
            value={String(filters.ignoreContactedDays)}
            onChange={(e) =>
              setFilters((f) => ({ ...f, ignoreContactedDays: Number(e.target.value) }))
            }
          >
            <option value="0">Desligada (incluir todos)</option>
            <option value="7">Ignorar abordados nos últimos 7 dias</option>
            <option value="15">Ignorar abordados nos últimos 15 dias</option>
            <option value="30">Ignorar abordados nos últimos 30 dias</option>
            <option value="60">Ignorar abordados nos últimos 60 dias</option>
          </SelectField>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-t border-[var(--color-border)] pt-3">
          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[var(--color-text-muted)]">
              Tamanho do lote:
            </span>
            <div className="grid grid-cols-4 sm:flex sm:flex-wrap gap-1.5 sm:gap-2">
              {BATCH_SIZES.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setBatchSize(size)}
                  className={`min-h-[40px] rounded-[var(--radius-md)] px-2 sm:px-3 text-xs font-medium border cursor-pointer ${
                    batchSize === size
                      ? 'bg-[var(--color-secondary)] text-[var(--color-text-inverse)] border-transparent'
                      : 'bg-[var(--color-surface-elevated)] text-[var(--color-text)] border-[var(--color-border)]'
                  }`}
                >
                  {size}
                  <span className="hidden sm:inline"> contatos</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 sm:w-[320px]">
            <SelectField
              label="Formato do .TXT / Copiar"
              value={txtFormat}
              onChange={(e) =>
                setTxtFormat(e.target.value as 'flowchat_phone_name' | 'phones_only')
              }
            >
              <option value="flowchat_phone_name">
                Flowchat (+55 DD 99999-0101, Nome)
              </option>
              <option value="phones_only">Somente números (+55DDD9...)</option>
            </SelectField>
            <p className="text-[11px] leading-snug text-[var(--color-text-muted)]">
              CRM p/ WhatsApp Web em lotes ·{' '}
              <a
                href={buildFlowchatUrl('campanhas')}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-0.5 font-medium text-[var(--color-primary)] hover:underline"
              >
                Conhecer FlowChat <ExternalLink className="h-3 w-3" />
              </a>
            </p>
          </div>
        </div>
      </Card>

      <BatchListRows
        batches={batches}
        batchSize={batchSize}
        copiedBatchIdx={copiedBatchIdx}
        markingBatchIdx={markingBatchIdx}
        onCopyTxt={handleCopyTxt}
        onDownloadTxt={handleDownloadTxt}
        onDownloadCsv={handleDownloadCsv}
        onStartDispatch={(label, batch) => setActiveDispatch({ label, batch })}
        onMarkBatch={markContactsAsApproached}
      />

      <AssistedDispatchModal
        open={Boolean(activeDispatch)}
        batchLabel={activeDispatch?.label ?? ''}
        batch={activeDispatch?.batch ?? []}
        tenant={tenant}
        baseUrl={baseUrl}
        onClose={() => setActiveDispatch(null)}
        onMarkContacted={(ids) => markContactsAsApproached(ids)}
      />
    </div>
  );
}
