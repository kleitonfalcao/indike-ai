'use client';

import { Briefcase, Sparkles } from 'lucide-react';
import { Badge, Card } from '@/components/ui/Primitives';
import type { BusinessPresetId } from '@/types/domain';

interface SettingsPresetCardProps {
  currentPreset: BusinessPresetId;
  onSelectPreset: (preset: BusinessPresetId) => void;
}

/** White-Label business model selector: Consortium preset or Blank/Custom neutral mode. */
export function SettingsPresetCard({
  currentPreset,
  onSelectPreset,
}: SettingsPresetCardProps) {
  return (
    <Card className="p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[var(--color-text)]">
            Modelo / Ramo da Operação (White-Label)
          </h3>
          <p className="text-xs text-[var(--color-text-muted)]">
            Escolha entre a pré-configuração completa de Consórcio ou o modo Em Branco para adaptar
            o Indike a qualquer negócio.
          </p>
        </div>
        <Badge tone="primary">
          Atual: {currentPreset === 'custom' ? 'Em Branco (Neutro)' : 'Consórcio'}
        </Badge>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onSelectPreset('consorcio')}
          className={`flex flex-col items-start gap-1.5 rounded-[var(--radius-md)] border p-3.5 text-left transition-colors cursor-pointer ${
            currentPreset === 'consorcio'
              ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]'
              : 'border-[var(--color-border)] bg-[var(--color-surface-elevated)]'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-text)]">
            <Sparkles className="h-4 w-4 text-[var(--color-primary)]" />
            Consórcio &amp; Planejamento
          </span>
          <span className="text-xs text-[var(--color-text-muted)]">
            Vem pronto com 14 modalidades, 5 temas de link, 13 copys de WhatsApp e popups de
            consórcio.
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectPreset('custom')}
          className={`flex flex-col items-start gap-1.5 rounded-[var(--radius-md)] border p-3.5 text-left transition-colors cursor-pointer ${
            currentPreset === 'custom'
              ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]'
              : 'border-[var(--color-border)] bg-[var(--color-surface-elevated)]'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-text)]">
            <Briefcase className="h-4 w-4 text-[var(--color-primary)]" />
            Em Branco / Qualquer Negócio
          </span>
          <span className="text-xs text-[var(--color-text-muted)]">
            100% neutro (zero menção a consórcio), sem temas fixos e 3 mensagens base editáveis.
          </span>
        </button>
      </div>
    </Card>
  );
}
