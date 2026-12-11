'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import { Modal } from '@/components/ui/Modal';
import { formatCurrency, formatDateBr } from '@/lib/masks';
import type { DashboardMetrics } from '@/lib/dashboardMetrics';
import type { PersonRecord } from '@/types/domain';

export type DrilldownKey = 'registrations' | 'sales' | 'pending' | 'paid' | null;

interface DashboardDrilldownModalsProps {
  drilldown: DrilldownKey;
  metrics: DashboardMetrics;
  onClose: () => void;
  onOpenPerson: (person: PersonRecord) => void;
}

/** Drill-down modals for Dashboard KPI cards (levels, sales by level, pending/paid payouts). */
export function DashboardDrilldownModals({
  drilldown,
  metrics,
  onClose,
  onOpenPerson,
}: DashboardDrilldownModalsProps) {
  const [copiedPixId, setCopiedPixId] = useState<string | null>(null);

  async function copyPix(id: string, pixKey: string) {
    try {
      await navigator.clipboard.writeText(pixKey);
      setCopiedPixId(id);
      window.setTimeout(() => setCopiedPixId((curr) => (curr === id ? null : curr)), 1800);
    } catch {
      // Clipboard blocked
    }
  }

  const payoutRows = drilldown === 'pending' ? metrics.pendingPayouts : metrics.paidPayouts;

  return (
    <>
      <Modal
        open={drilldown === 'registrations'}
        onClose={onClose}
        title="Indicações por Nível"
        subtitle="Distribuição exata de cadastros conforme a profundidade na árvore."
      >
        {metrics.registrationsByLevel.length === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)]">Nenhum cadastro neste período.</p>
        ) : (
          <div className="divide-y divide-[var(--color-border)]">
            {metrics.registrationsByLevel.map((row) => (
              <div key={row.level} className="flex items-center justify-between py-3 text-sm">
                <span className="font-medium">Nível {row.level}</span>
                <Badge tone="primary">{row.count} cadastro(s)</Badge>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <Modal
        open={drilldown === 'sales'}
        onClose={onClose}
        title="Vendas por Nível"
        subtitle="Quantidade de cartas fechadas e volume financeiro por profundidade."
      >
        {metrics.salesByLevel.length === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)]">
            Nenhuma venda registrada neste período.
          </p>
        ) : (
          <div className="divide-y divide-[var(--color-border)]">
            {metrics.salesByLevel.map((row) => (
              <div key={row.level} className="flex items-center justify-between py-3 text-sm">
                <span className="font-medium">Nível {row.level}</span>
                <div className="flex items-center gap-3">
                  <Badge tone="success">{row.count} venda(s)</Badge>
                  <span className="font-semibold">{formatCurrency(row.volume)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>

      <Modal
        open={drilldown === 'pending' || drilldown === 'paid'}
        onClose={onClose}
        title={drilldown === 'pending' ? 'Bonificações a Pagar' : 'Histórico de Bonificações Pagas'}
        subtitle={
          drilldown === 'pending'
            ? 'Parcelas pendentes no período — copie o Pix ou abra o card em 1 clique.'
            : 'Parcelas já quitadas no período selecionado.'
        }
      >
        {payoutRows.length === 0 ? (
          <p className="text-sm text-[var(--color-text-muted)]">
            Nenhuma parcela encontrada neste período.
          </p>
        ) : (
          <div className="space-y-3">
            {payoutRows.map((row) => (
              <Card key={row.installment.id} className="p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-[var(--color-text)]">
                      {row.beneficiary?.full_name ?? 'Indicador'}
                    </p>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      Comprador: {row.buyer?.full_name ?? '—'} · Parcela{' '}
                      {row.installment.installment_number}/{row.installment.total_installments} ·
                      Venc. {formatDateBr(row.installment.due_date)}
                    </p>
                  </div>
                  <Badge tone={drilldown === 'pending' ? 'warning' : 'success'}>
                    {formatCurrency(Number(row.installment.amount))}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--color-border)] pt-2">
                  <span className="text-xs text-[var(--color-text-muted)]">
                    Pix:{' '}
                    <strong className="text-[var(--color-text)]">
                      {row.beneficiary?.pix_key || 'Não informada'}
                    </strong>
                    {drilldown === 'pending' ? ` · Faltam ${row.remainingCount} parcela(s)` : ''}
                  </span>
                  <div className="flex gap-2">
                    {row.beneficiary?.pix_key && (
                      <Button
                        variant="secondary"
                        onClick={() => copyPix(row.installment.id, row.beneficiary?.pix_key ?? '')}
                      >
                        {copiedPixId === row.installment.id ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        {copiedPixId === row.installment.id ? 'Pix copiado' : 'Copiar Pix'}
                      </Button>
                    )}
                    {row.buyer && (
                      <Button
                        variant="primary"
                        onClick={() => {
                          onClose();
                          if (row.buyer) onOpenPerson(row.buyer);
                        }}
                      >
                        Abrir venda
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </Modal>
    </>
  );
}
