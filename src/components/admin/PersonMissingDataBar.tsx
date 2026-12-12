'use client';

import { CheckCircle2, Copy, MessageCircle } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import { onlyDigits } from '@/lib/masks';
import type { PersonRecord } from '@/types/domain';

interface PersonMissingDataBarProps {
  person: PersonRecord;
  onToast: (message: string) => void;
}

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

/** Detects missing registration fields and builds a ready WhatsApp request pointing to /portal. */
export function PersonMissingDataBar({ person, onToast }: PersonMissingDataBarProps) {
  const missing = getMissingFields(person);

  if (missing.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-success-soft)] px-3.5 py-2 text-xs font-medium text-[var(--color-success)]">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        Cadastro completo (E-mail, CPF, Chave Pix e Endereço preenchidos).
      </div>
    );
  }

  const firstName = person.full_name.trim().split(/\s+/)[0] || 'tudo bem';
  const portalUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/portal`
      : 'https://indike-ai.vercel.app/portal';

  const message = [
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
  const waHref =
    phoneDigits && !phoneDigits.startsWith('00000')
      ? `https://wa.me/55${phoneDigits}?text=${encodeURIComponent(message)}`
      : null;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(message);
      onToast('Pedido de dados faltantes copiado!');
    } catch {
      onToast('Não foi possível copiar automaticamente.');
    }
  }

  return (
    <Card className="p-3.5 bg-[var(--color-surface-elevated)] space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-[var(--color-text)]">
              Dados faltantes na ficha:
            </span>
            {missing.map((field) => (
              <Badge key={field} tone="neutral">
                {field.startsWith('Endereço') ? 'Endereço' : field}
              </Badge>
            ))}
          </div>
          <p className="text-xs text-[var(--color-text-muted)]">
            Envie o pedido para o contato preencher no portal (sincroniza automático) ou responder no WhatsApp.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="secondary" onClick={handleCopy}>
            <Copy className="h-3.5 w-3.5" />
            Copiar pedido
          </Button>
          {waHref && (
            <a
              href={waHref}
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
  );
}
