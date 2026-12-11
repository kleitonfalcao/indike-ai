'use client';

import { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Send, SkipForward } from 'lucide-react';
import { Badge, Button, Card, SelectField } from '@/components/ui/Primitives';
import { Modal } from '@/components/ui/Modal';
import { formatPhone } from '@/lib/masks';
import {
  buildReferralUrl,
  buildWhatsappShareUrl,
  extractFirstName,
  renderWhatsappTemplate,
} from '@/lib/tree';
import { FUNNEL_STAGE_LABELS } from '@/lib/constants';
import type { PersonRecord, TenantRecord } from '@/types/domain';

interface AssistedDispatchModalProps {
  open: boolean;
  batchLabel: string;
  batch: PersonRecord[];
  tenant: TenantRecord;
  baseUrl: string;
  onClose: () => void;
  onMarkContacted: (personIds: string[]) => Promise<void>;
}

/** Guided 1-by-1 WhatsApp dispatch queue to avoid account blocks and track contact timestamps. */
export function AssistedDispatchModal({
  open,
  batchLabel,
  batch,
  tenant,
  baseUrl,
  onClose,
  onMarkContacted,
}: AssistedDispatchModalProps) {
  const templates = tenant.settings.whatsappTemplates;
  const [selectedTplId, setSelectedTplId] = useState(templates[0]?.id ?? '');
  const [customBody, setCustomBody] = useState(templates[0]?.body ?? '');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sentIds, setSentIds] = useState<string[]>([]);
  const [isMarking, setIsMarking] = useState(false);

  useEffect(() => {
    if (!open) return;
    setCurrentIndex(0);
    setSentIds([]);
    const first = templates[0];
    setSelectedTplId(first?.id ?? '');
    setCustomBody(first?.body ?? '');
  }, [open, templates]);

  const currentPerson = batch[currentIndex] ?? null;
  const isFinished = currentIndex >= batch.length;

  const renderedMessage = currentPerson
    ? renderWhatsappTemplate(customBody, {
        name: extractFirstName(currentPerson.full_name),
        link: buildReferralUrl(baseUrl, currentPerson.referral_code),
        tenantName: tenant.name,
        companyName: tenant.settings.companyName,
      })
    : '';

  async function handleSendAndAdvance() {
    if (!currentPerson) return;
    const waUrl = buildWhatsappShareUrl(renderedMessage, currentPerson.phone);
    window.open(waUrl, '_blank', 'noopener,noreferrer');

    setIsMarking(true);
    try {
      await onMarkContacted([currentPerson.id]);
      setSentIds((prev) => [...prev, currentPerson.id]);
      setCurrentIndex((idx) => idx + 1);
    } finally {
      setIsMarking(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Disparo 1-a-1 Seguro — ${batchLabel}`}
      subtitle="Envie mensagem personalizada com o link exclusivo de cada contato, um por vez."
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="space-y-2.5">
          <SelectField
            label="Modelo de mensagem da campanha"
            value={selectedTplId}
            onChange={(e) => {
              const id = e.target.value;
              setSelectedTplId(id);
              const found = templates.find((t) => t.id === id);
              if (found) setCustomBody(found.body);
            }}
          >
            {templates.map((tpl) => (
              <option key={tpl.id} value={tpl.id}>
                {tpl.title}
              </option>
            ))}
          </SelectField>

          <textarea
            rows={3}
            aria-label="Texto base da campanha"
            value={customBody}
            onChange={(e) => setCustomBody(e.target.value)}
            className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5 text-xs"
          />
        </div>

        {isFinished ? (
          <Card className="p-6 text-center space-y-3 bg-[var(--color-success-soft)] border-[var(--color-success)]">
            <CheckCircle2 className="mx-auto h-8 w-8 text-[var(--color-success)]" />
            <h3 className="text-base font-bold text-[var(--color-text)]">
              Lote concluído!
            </h3>
            <p className="text-sm text-[var(--color-text-muted)]">
              {sentIds.length} de {batch.length} contato(s) registrados com data de abordagem atualizada.
            </p>
            <Button onClick={onClose}>Fechar</Button>
          </Card>
        ) : currentPerson ? (
          <Card className="p-4 space-y-3 bg-[var(--color-surface-elevated)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Contato {currentIndex + 1} de {batch.length}
                </p>
                <h3 className="text-base font-semibold text-[var(--color-text)]">
                  {currentPerson.full_name}
                </h3>
                <p className="text-xs text-[var(--color-text-muted)]">
                  {formatPhone(currentPerson.phone)} · {FUNNEL_STAGE_LABELS[currentPerson.funnel_stage]}
                  {currentPerson.interest_goal ? ` · ${currentPerson.interest_goal}` : ''}
                </p>
              </div>
              <Badge tone="primary">{sentIds.length} enviado(s)</Badge>
            </div>

            <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-sm whitespace-pre-line">
              {renderedMessage}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <Button
                variant="secondary"
                onClick={() => setCurrentIndex((idx) => idx + 1)}
              >
                <SkipForward className="h-4 w-4" />
                Pular contato
              </Button>
              <Button disabled={isMarking} onClick={handleSendAndAdvance}>
                <Send className="h-4 w-4" />
                Abrir WhatsApp &amp; Próximo
                <ExternalLink className="h-3.5 w-3.5" />
              </Button>
            </div>
          </Card>
        ) : null}
      </div>
    </Modal>
  );
}
