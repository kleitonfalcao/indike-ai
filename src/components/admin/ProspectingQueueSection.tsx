'use client';

import { useState } from 'react';
import {
  AlertCircle,
  CalendarClock,
  Check,
  ExternalLink,
  PhoneCall,
  Snowflake,
} from 'lucide-react';
import { Badge, Button, Card, EmptyState } from '@/components/ui/Primitives';
import { FUNNEL_STAGE_LABELS } from '@/lib/constants';
import { formatDateBr, formatPhone } from '@/lib/masks';
import { buildWhatsappShareUrl } from '@/lib/tree';
import type { PersonRecord } from '@/types/domain';

interface ProspectingQueueSectionProps {
  queue: PersonRecord[];
  searchQuery: string;
  onOpenPerson: (person: PersonRecord) => void;
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

function addDaysIso(days: number): string {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
}

/** Actionable prospecting & follow-up queue with 1-click WhatsApp, Contacted, and +30d Cold actions. */
export function ProspectingQueueSection({
  queue,
  searchQuery,
  onOpenPerson,
  onRefresh,
  onToast,
}: ProspectingQueueSectionProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);

  const q = searchQuery.trim().toLowerCase();
  const digits = q.replace(/\D/g, '');
  const filteredQueue = q
    ? queue.filter(
        (p) =>
          p.full_name.toLowerCase().includes(q) ||
          p.referral_code.toLowerCase().includes(q) ||
          (digits.length >= 2 && p.phone.includes(digits)),
      )
    : queue;

  const visibleRows = showAll ? filteredQueue : filteredQueue.slice(0, 12);

  async function quickUpdate(
    person: PersonRecord,
    patch: Record<string, unknown>,
    message: string,
  ) {
    setBusyId(person.id);
    try {
      const response = await fetch(`/api/v1/people/${person.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      if (!response.ok) {
        onToast('Não foi possível atualizar este contato.');
        return;
      }
      await onRefresh();
      onToast(message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section id="prospecting-queue" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[var(--color-text)]">
            Fila de Prospecção &amp; Retornos
          </h2>
          <p className="text-xs text-[var(--color-text-muted)]">
            Ordenada por urgência e data mais antiga. Dê baixa em 1 clique sem precisar abrir ficha por ficha.
          </p>
        </div>
        <Badge tone={filteredQueue.length > 0 ? 'warning' : 'success'}>
          {filteredQueue.length} pendente(s)
        </Badge>
      </div>

      {filteredQueue.length === 0 ? (
        <EmptyState
          icon={<PhoneCall className="h-5 w-5" />}
          title={q ? 'Nenhum contato pendente com essa busca' : 'Fila de prospecção em dia'}
          description={
            q
              ? 'Limpe a busca no topo ou procure na aba Rede para ver todos os contatos.'
              : 'Todos os leads cadastrados já receberam contato e não há retornos vencidos.'
          }
        />
      ) : (
        <div className="grid gap-2.5">
          {visibleRows.map((person) => {
            const isBusy = busyId === person.id;
            const waUrl = buildWhatsappShareUrl(
              `Olá ${person.full_name.split(' ')[0]}! Tudo bem?`,
              person.phone,
            );
            return (
              <Card key={person.id} className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-[var(--color-text)]">
                      {person.full_name}
                    </span>
                    {person.intent === 'buyer' && <Badge tone="primary">Quer Simular</Badge>}
                    {person.funnel_stage === 'cold' && (
                      <Badge tone="warning">Recontato da Geladeira</Badge>
                    )}
                    {!person.contacted && person.funnel_stage !== 'cold' && (
                      <Badge tone="warning">Sem contato</Badge>
                    )}
                    {person.next_followup_at && (
                      <Badge tone="neutral">
                        <CalendarClock className="h-3 w-3" />
                        Retorno {formatDateBr(person.next_followup_at)}
                      </Badge>
                    )}
                    {person.duplicate_alert && (
                      <Badge tone="error">
                        <AlertCircle className="h-3 w-3" />
                        Reindicado por {person.duplicate_alert.attemptedByName}
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {formatPhone(person.phone)}
                    {person.interest_goal ? ` · ${person.interest_goal}` : ''}
                    {person.loss_reason ? ` · Motivo: ${person.loss_reason}` : ''}
                    {` · ${FUNNEL_STAGE_LABELS[person.funnel_stage]}`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-border)]"
                  >
                    WhatsApp <ExternalLink className="h-3 w-3" />
                  </a>
                  <Button
                    variant="primary"
                    className="min-h-[40px] px-3 text-xs"
                    disabled={isBusy}
                    title="Marca como contatado e limpa retorno vencido da fila"
                    onClick={() =>
                      quickUpdate(
                        person,
                        {
                          contacted: true,
                          funnel_stage:
                            person.funnel_stage === 'new' || person.funnel_stage === 'cold'
                              ? 'contacted'
                              : person.funnel_stage,
                          next_followup_at: null,
                          clear_duplicate_alert: Boolean(person.duplicate_alert),
                        },
                        `${person.full_name} marcado(a) como contatado e removido da fila.`,
                      )
                    }
                  >
                    <Check className="h-3.5 w-3.5" /> Contatado
                  </Button>
                  <Button
                    variant="secondary"
                    className="min-h-[40px] px-3 text-xs"
                    disabled={isBusy}
                    title="Move para Geladeira com retorno automático em +30 dias"
                    onClick={() =>
                      quickUpdate(
                        person,
                        {
                          contacted: true,
                          funnel_stage: 'cold',
                          next_followup_at: addDaysIso(30),
                          clear_duplicate_alert: Boolean(person.duplicate_alert),
                        },
                        `${person.full_name} movido(a) para Geladeira (+30 dias).`,
                      )
                    }
                  >
                    <Snowflake className="h-3.5 w-3.5" /> +30d
                  </Button>
                  <Button
                    variant="ghost"
                    className="min-h-[40px] px-3 text-xs"
                    onClick={() => onOpenPerson(person)}
                  >
                    Abrir ficha
                  </Button>
                </div>
              </Card>
            );
          })}

          {filteredQueue.length > 12 && (
            <div className="flex justify-center pt-1">
              <Button variant="secondary" onClick={() => setShowAll((v) => !v)}>
                {showAll
                  ? 'Mostrar menos'
                  : `Ver toda a fila (${filteredQueue.length} contatos)`}
              </Button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
