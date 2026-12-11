'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCheck,
  Copy,
  Download,
  FileText,
  Megaphone,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { Badge, Button, Card, EmptyState, SelectField } from '@/components/ui/Primitives';
import { AssistedDispatchModal } from '@/components/admin/AssistedDispatchModal';
import {
  buildBatchCsv,
  buildBatchTxt,
  downloadTextFile,
  filterPeopleForCampaign,
  splitIntoBatches,
  type CampaignFilters,
} from '@/lib/batchExtractor';
import { FUNNEL_STAGE_LABELS, INTEREST_GOALS } from '@/lib/constants';
import { computeLevelsMap } from '@/lib/tree';
import type { FunnelStage, PersonIntent, PersonRecord, TenantRecord } from '@/types/domain';

interface BatchExtractorViewProps {
  people: PersonRecord[];
  tenant: TenantRecord;
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

const BATCH_SIZES = [20, 30, 50, 100] as const;

/** Segmented batch extractor (.CSV / .TXT) + cooldown lock + assisted 1-by-1 dispatch. */
export function BatchExtractorView({
  people,
  tenant,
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

  const availableTags = useMemo(() => {
    const set = new Set<string>();
    for (const p of people) {
      for (const tag of p.tags ?? []) set.add(tag);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [people]);

  const { eligible, skippedByCooldown } = useMemo(
    () => filterPeopleForCampaign(people, levelsMap, filters),
    [people, levelsMap, filters],
  );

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
            <h2 className="text-base font-semibold text-[var(--color-text)]">
              Extrator em Lotes &amp; Campanhas de Recontato
            </h2>
            <p className="text-xs text-[var(--color-text-muted)]">
              Segmente contatos da Geladeira ou da base ativa, divida em lotes seguros e exporte em .CSV, .TXT ou dispare 1-a-1 no WhatsApp.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge tone="primary">{eligible.length} elegível(is)</Badge>
            <Badge tone="neutral">{batches.length} lote(s)</Badge>
            {skippedByCooldown > 0 && (
              <Badge tone="success">
                <ShieldCheck className="h-3 w-3" /> {skippedByCooldown} protegido(s) pela trava
              </Badge>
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
            label="Objetivo de Crédito"
            value={filters.interestGoal}
            onChange={(e) => setFilters((f) => ({ ...f, interestGoal: e.target.value }))}
          >
            <option value="">Todos os objetivos</option>
            {INTEREST_GOALS.map((goal) => (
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
            onChange={(e) =>
              setFilters((f) => ({
                ...f,
                levelScope: e.target.value as CampaignFilters['levelScope'],
              }))
            }
          >
            <option value="all">Todos os níveis</option>
            <option value="1">Apenas Nível 1 (diretos)</option>
            <option value="2plus">Nível 2 em diante</option>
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

        <div className="flex flex-wrap items-end justify-between gap-3 border-t border-[var(--color-border)] pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[var(--color-text-muted)]">
              Tamanho do lote:
            </span>
            {BATCH_SIZES.map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setBatchSize(size)}
                className={`min-h-[40px] rounded-[var(--radius-md)] px-3 text-xs font-medium border cursor-pointer ${
                  batchSize === size
                    ? 'bg-[var(--color-secondary)] text-[var(--color-text-inverse)] border-transparent'
                    : 'bg-[var(--color-surface-elevated)] text-[var(--color-text)] border-[var(--color-border)]'
                }`}
              >
                {size} contatos
              </button>
            ))}
          </div>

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
        </div>
      </Card>

      {batches.length === 0 ? (
        <EmptyState
          icon={<Megaphone className="h-5 w-5" />}
          title="Nenhum contato elegível com estes filtros"
          description="Altere o estágio do funil (ex.: Todos os estágios) ou ajuste a trava anti-repetição acima."
        />
      ) : (
        <div className="grid gap-3">
          {batches.map((batch, idx) => {
            const fromNum = idx * batchSize + 1;
            const toNum = fromNum + batch.length - 1;
            const label = `Lote ${idx + 1} (${fromNum}–${toNum})`;

            return (
              <Card key={label} className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-[var(--color-text)]">{label}</p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {batch.length} contato(s) · Ex.:{' '}
                    {batch
                      .slice(0, 3)
                      .map((p) => p.full_name.split(' ')[0])
                      .join(', ')}
                    {batch.length > 3 ? '...' : ''}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => handleCopyTxt(batch, idx)}>
                    {copiedBatchIdx === idx ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                    {copiedBatchIdx === idx ? 'Copiado' : 'Copiar p/ Flowchat'}
                  </Button>
                  <Button variant="secondary" onClick={() => handleDownloadTxt(batch, idx)}>
                    <FileText className="h-4 w-4" /> .TXT
                  </Button>
                  <Button variant="secondary" onClick={() => handleDownloadCsv(batch, idx)}>
                    <Download className="h-4 w-4" /> .CSV
                  </Button>
                  <Button
                    variant="primary"
                    onClick={() => setActiveDispatch({ label, batch })}
                  >
                    <Send className="h-4 w-4" /> Disparo 1-a-1
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={markingBatchIdx === idx}
                    onClick={() =>
                      markContactsAsApproached(
                        batch.map((p) => p.id),
                        idx,
                      )
                    }
                  >
                    <CheckCheck className="h-4 w-4" />
                    {markingBatchIdx === idx ? 'Salvando...' : 'Marcar abordado'}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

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
