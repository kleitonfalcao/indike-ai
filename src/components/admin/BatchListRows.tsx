'use client';

import { Check, CheckCheck, Copy, Download, FileText, Megaphone, Send } from 'lucide-react';
import { Button, Card, EmptyState } from '@/components/ui/Primitives';
import type { PersonRecord } from '@/types/domain';

interface BatchListRowsProps {
  batches: PersonRecord[][];
  batchSize: number;
  copiedBatchIdx: number | null;
  markingBatchIdx: number | null;
  onCopyTxt: (batch: PersonRecord[], index: number) => void;
  onDownloadTxt: (batch: PersonRecord[], index: number) => void;
  onDownloadCsv: (batch: PersonRecord[], index: number) => void;
  onStartDispatch: (label: string, batch: PersonRecord[]) => void;
  onMarkBatch: (personIds: string[], index: number) => void;
}

/** Renders sliced campaign batches with Flowchat copy, .TXT, .CSV, 1-to-1 dispatch, and cooldown mark. */
export function BatchListRows({
  batches,
  batchSize,
  copiedBatchIdx,
  markingBatchIdx,
  onCopyTxt,
  onDownloadTxt,
  onDownloadCsv,
  onStartDispatch,
  onMarkBatch,
}: BatchListRowsProps) {
  if (batches.length === 0) {
    return (
      <EmptyState
        icon={<Megaphone className="h-5 w-5" />}
        title="Nenhum contato elegível com estes filtros"
        description="Altere o estágio do funil (ex.: Todos os estágios) ou ajuste a trava anti-repetição acima."
      />
    );
  }

  return (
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
              <Button variant="secondary" onClick={() => onCopyTxt(batch, idx)}>
                {copiedBatchIdx === idx ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                {copiedBatchIdx === idx ? 'Copiado' : 'Copiar p/ Flowchat'}
              </Button>
              <Button variant="secondary" onClick={() => onDownloadTxt(batch, idx)}>
                <FileText className="h-4 w-4" /> .TXT
              </Button>
              <Button variant="secondary" onClick={() => onDownloadCsv(batch, idx)}>
                <Download className="h-4 w-4" /> .CSV
              </Button>
              <Button variant="primary" onClick={() => onStartDispatch(label, batch)}>
                <Send className="h-4 w-4" /> Disparo 1-a-1
              </Button>
              <Button
                variant="ghost"
                disabled={markingBatchIdx === idx}
                onClick={() => onMarkBatch(batch.map((p) => p.id), idx)}
              >
                <CheckCheck className="h-4 w-4" />
                {markingBatchIdx === idx ? 'Salvando...' : 'Marcar abordado'}
              </Button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
