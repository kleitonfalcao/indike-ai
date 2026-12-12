'use client';

import { Gift, Info, TrendingUp } from 'lucide-react';
import type { BusinessPresetId, PersonIntent } from '@/types/domain';

interface PublicIntentCardsProps {
  intent: PersonIntent;
  businessPreset: BusinessPresetId;
  onSelectIntent: (intent: PersonIntent) => void;
  onOpenInfo: (intent: PersonIntent) => void;
}

/** Two-option intent bifurcation cards adapted to Consortium or Custom White-Label preset. */
export function PublicIntentCards({
  intent,
  businessPreset,
  onSelectIntent,
  onOpenInfo,
}: PublicIntentCardsProps) {
  const isCustom = businessPreset === 'custom';
  return (
    <div
      className="grid grid-cols-1 sm:grid-cols-2 gap-3"
      role="radiogroup"
      aria-label="Objetivo do cadastro"
    >
      <div
        className={`flex flex-col justify-between rounded-[var(--radius-lg)] border transition-colors ${
          intent === 'buyer'
            ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]'
            : 'border-[var(--color-border)] bg-[var(--color-surface)]'
        }`}
      >
        <button
          type="button"
          role="radio"
          aria-checked={intent === 'buyer'}
          onClick={() => onSelectIntent('buyer')}
          className="flex flex-col items-start gap-2 p-4 pb-2 text-left cursor-pointer"
        >
          <TrendingUp className="h-5 w-5 text-[var(--color-primary)]" />
          <span className="text-sm font-semibold text-[var(--color-text)]">
            {isCustom
              ? 'Quero conhecer / Solicitar atendimento'
              : 'Quero planejar meu patrimônio / Simular consórcio'}
          </span>
          <span className="text-xs text-[var(--color-text-muted)]">
            {isCustom
              ? 'Receba atendimento consultivo personalizado e tire suas dúvidas sem compromisso.'
              : 'Sem juros de financiamento, sem entrada obrigatória e com parcelas que cabem no seu bolso.'}
          </span>
        </button>
        <div className="px-4 pb-3 pt-1">
          <button
            type="button"
            onClick={() => onOpenInfo('buyer')}
            className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)] hover:underline cursor-pointer"
          >
            <Info className="h-3.5 w-3.5" />
            {isCustom ? 'Saiba mais como funciona' : 'Saiba mais sobre o consórcio'}
          </button>
        </div>
      </div>

      <div
        className={`flex flex-col justify-between rounded-[var(--radius-lg)] border transition-colors ${
          intent === 'referrer'
            ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]'
            : 'border-[var(--color-border)] bg-[var(--color-surface)]'
        }`}
      >
        <button
          type="button"
          role="radio"
          aria-checked={intent === 'referrer'}
          onClick={() => onSelectIntent('referrer')}
          className="flex flex-col items-start gap-2 p-4 pb-2 text-left cursor-pointer"
        >
          <Gift className="h-5 w-5 text-[var(--color-primary)]" />
          <span className="text-sm font-semibold text-[var(--color-text)]">
            Quero apenas indicar e ganhar bônus
          </span>
          <span className="text-xs text-[var(--color-text-muted)]">
            Sua rede já tem valor: você conecta interessados, o especialista conduz tudo e você
            recebe via Pix.
          </span>
        </button>
        <div className="px-4 pb-3 pt-1">
          <button
            type="button"
            onClick={() => onOpenInfo('referrer')}
            className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[var(--color-primary)] hover:underline cursor-pointer"
          >
            <Info className="h-3.5 w-3.5" />
            Saiba mais como indicar
          </button>
        </div>
      </div>
    </div>
  );
}
