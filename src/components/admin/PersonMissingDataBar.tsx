'use client';

import { CheckCircle2, Copy, MessageCircle, Send } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import { onlyDigits } from '@/lib/masks';
import type { FunnelStage, PersonRecord } from '@/types/domain';

interface PersonMissingDataBarProps {
  person: PersonRecord;
  referrer?: PersonRecord | null;
  onToast: (message: string) => void;
}

const FEEDBACK_STAGE_LABELS: Record<FunnelStage, string> = {
  new: 'cadastro recebido (iniciando contato)',
  contacted: 'em atendimento inicial',
  negotiating: 'em simulação / negociação',
  closed: 'venda concluída',
  cold: 'em acompanhamento futuro',
  referrer_only: 'cadastrado como indicador',
};

function getMissingFields(person: PersonRecord): string[] {
  const missing: string[] = [];
  if (!person.email?.trim()) missing.push('E-mail');
  if (!person.cpf?.trim()) missing.push('CPF');
  if (!person.pix_key?.trim()) missing.push('Chave Pix');
  const addr = person.address ?? {};
  if (!addr.cep?.trim() || !addr.street?.trim() || !addr.city?.trim()) {
    missing.push('Endereço completo (CEP, rua, número e cidade)');
  }
  return missing;
}

/** Smart card actions: missing-data request + 1-click LGPD-safe feedback to the referrer. */
export function PersonMissingDataBar({
  person,
  referrer,
  onToast,
}: PersonMissingDataBarProps) {
  const missing = getMissingFields(person);
  const firstName = person.full_name.trim().split(/\s+/)[0] || 'tudo bem';
  const portalUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/portal`
      : 'https://indike-ai.vercel.app/portal';

  const missingMessage = [
    `Oi ${firstName}, tudo bem?`,
    '',
    'Para completar seu cadastro e agilizar seu atendimento/bonificações, faltam apenas:',
    ...missing.map((field) => `• ${field}`),
    '',
    `Você pode preencher direto em 1 minuto na sua Área do Indicador (com seu WhatsApp + PIN de 4 números): ${portalUrl}`,
    '',
    'Ou, se preferir, pode responder esses dados por aqui mesmo!',
  ].join('\n');

  const phoneDigits = onlyDigits(person.phone);
  const waMissingHref =
    phoneDigits && !phoneDigits.startsWith('00000')
      ? `https://wa.me/55${phoneDigits}?text=${encodeURIComponent(missingMessage)}`
      : null;

  const canSendFeedback = Boolean(referrer && !referrer.is_root);
  const referrerFirstName = referrer?.full_name.trim().split(/\s+/)[0] || 'parceiro';
  const referrerDigits = referrer ? onlyDigits(referrer.phone) : '';
  const stageText = FEEDBACK_STAGE_LABELS[person.funnel_stage] ?? 'em atendimento';
  const feedbackMessage = [
    `Oi ${referrerFirstName}! Só passando para te dar um retorno rápido:`,
    `Já estamos acompanhando ${firstName}, que você indicou — no momento está na etapa: *${stageText}*.`,
    'Assim que evoluir eu te aviso. Obrigado pela confiança!',
  ].join('\n');
  const waFeedbackHref =
    canSendFeedback && referrerDigits && !referrerDigits.startsWith('00000')
      ? `https://wa.me/55${referrerDigits}?text=${encodeURIComponent(feedbackMessage)}`
      : null;

  async function copyMessage(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      onToast(label);
    } catch {
      onToast('Não foi possível copiar automaticamente.');
    }
  }

  return (
    <div className="space-y-2.5">
      {missing.length === 0 ? (
        <div className="flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-success-soft)] px-3.5 py-2 text-xs font-medium text-[var(--color-success)]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Cadastro completo (E-mail, CPF, Chave Pix e Endereço preenchidos).
        </div>
      ) : (
        <Card className="p-3.5 bg-[var(--color-surface-elevated)] space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-semibold text-[var(--color-text)]">
                  Dados faltantes:
                </span>
                {missing.map((field) => (
                  <Badge key={field} tone="neutral">
                    {field.startsWith('Endereço') ? 'Endereço' : field}
                  </Badge>
                ))}
              </div>
              <p className="text-xs text-[var(--color-text-muted)]">
                Peça para o contato completar no portal (sincroniza automático) ou responder no WhatsApp.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => copyMessage(missingMessage, 'Pedido de dados faltantes copiado!')}
              >
                <Copy className="h-3.5 w-3.5" />
                Copiar pedido
              </Button>
              {waMissingHref && (
                <a
                  href={waMissingHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-3.5 text-xs sm:text-sm font-medium text-[var(--color-text-inverse)] hover:bg-[var(--color-primary-hover)]"
                >
                  <MessageCircle className="h-4 w-4" />
                  Pedir no WhatsApp
                </a>
              )}
            </div>
          </div>
        </Card>
      )}

      {canSendFeedback && (
        <Card className="p-3 bg-[var(--color-surface-elevated)] flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs text-[var(--color-text-muted)]">
            <span className="font-semibold text-[var(--color-text)]">
              Feedback rápido ao indicador ({referrerFirstName}):
            </span>{' '}
            avise o andamento sem expor dados financeiros (LGPD).
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => copyMessage(feedbackMessage, 'Mensagem de feedback copiada!')}
            >
              <Copy className="h-3.5 w-3.5" />
              Copiar feedback
            </Button>
            {waFeedbackHref && (
              <a
                href={waFeedbackHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-primary)] bg-[var(--color-primary-soft)] px-3.5 text-xs sm:text-sm font-medium text-[var(--color-primary)]"
              >
                <Send className="h-3.5 w-3.5" />
                Avisar {referrerFirstName}
              </a>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
