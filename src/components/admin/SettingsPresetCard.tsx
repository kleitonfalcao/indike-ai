'use client';

import { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import { HelpTip } from '@/components/ui/HelpTip';
import { Button, Card, SelectField } from '@/components/ui/Primitives';
import type { BusinessPresetId } from '@/types/domain';

interface SettingsPresetCardProps {
  currentPreset: BusinessPresetId;
  onSelectPreset: (preset: BusinessPresetId) => void;
}

/** Discreet, collapsed-by-default business preset switcher to prevent accidental resets. */
export function SettingsPresetCard({
  currentPreset,
  onSelectPreset,
}: SettingsPresetCardProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [draftPreset, setDraftPreset] = useState<BusinessPresetId>(currentPreset);

  const currentLabel =
    currentPreset === 'custom'
      ? 'Em Branco / Qualquer Negócio (Neutro)'
      : 'Consórcio & Planejamento Patrimonial';

  function handleApply() {
    if (draftPreset === currentPreset) return;
    onSelectPreset(draftPreset);
    setIsOpen(false);
  }

  return (
    <Card className="px-4 py-3 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 text-[var(--color-text-muted)]">
          Modelo inicial do sistema (avançado):{' '}
          <strong className="text-[var(--color-text)]">{currentLabel}</strong>
          <HelpTip
            title="Modelo / Ramo da Operação"
            description="Uso avançado: troca todo o pacote de modalidades, temas de link e textos prontos de Consórcio para um modo Em Branco neutro (para outros ramos)."
            example="Se você trabalha com consórcio, não precisa mexer aqui."
          />
        </span>
        <button
          type="button"
          onClick={() => {
            setDraftPreset(currentPreset);
            setIsOpen((prev) => !prev);
          }}
          className="inline-flex min-h-[36px] items-center gap-1 font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text)] cursor-pointer"
        >
          {isOpen ? 'Fechar' : 'Alterar modelo'}
          {isOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {isOpen && (
        <div className="border-t border-[var(--color-border)] pt-3 space-y-3">
          <div className="flex items-start gap-2 rounded-[var(--radius-md)] bg-[var(--color-warning-soft)] px-3 py-2 text-xs text-[var(--color-text)]">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-warning)]" />
            <span>
              <strong>Uso avançado:</strong> alterar o modelo substitui suas modalidades, temas de
              link e mensagens padrão pelo pacote do ramo escolhido. Só altere se for operar em
              outro segmento.
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end gap-2.5">
            <div className="flex-1">
              <SelectField
                label="Selecionar modelo de operação"
                value={draftPreset}
                onChange={(e) => setDraftPreset(e.target.value as BusinessPresetId)}
              >
                <option value="consorcio">
                  Consórcio &amp; Planejamento Patrimonial (pré-configurado completo)
                </option>
                <option value="custom">
                  Em Branco / Qualquer Negócio (100% neutro, sem menção a consórcio)
                </option>
              </SelectField>
            </div>
            <Button
              type="button"
              variant="secondary"
              disabled={draftPreset === currentPreset}
              onClick={handleApply}
            >
              Aplicar modelo
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
