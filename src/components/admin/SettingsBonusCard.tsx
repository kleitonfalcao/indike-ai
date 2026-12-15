'use client';

import { HelpTip } from '@/components/ui/HelpTip';
import { Card, InputField, SelectField } from '@/components/ui/Primitives';
import type { BonusRuleMode, DefaultBonusSettings } from '@/types/domain';

interface SettingsBonusCardProps {
  defaultBonus: DefaultBonusSettings;
  onChange: (next: DefaultBonusSettings) => void;
}

/** Default bonus rule card used in Settings -> Geral & Bônus. */
export function SettingsBonusCard({ defaultBonus, onChange }: SettingsBonusCardProps) {
  return (
    <Card className="p-5 space-y-4">
      <div>
        <div className="flex items-center gap-1.5">
          <h3 className="text-base font-semibold">Regra Geral de Bonificação (Padrão)</h3>
          <HelpTip
            title="Regra Geral de Bonificação"
            description="Define o modelo que já vem preenchido automaticamente quando você registra uma venda para qualquer pessoa. Você continua podendo alterar valor ou parcelas individualmente em cada venda."
            example="Ex.: Valor Fixo de R$ 100 em 1x, ou 20% sobre a sua comissão divididos em 10 parcelas."
          />
        </div>
        <p className="text-xs text-[var(--color-text-muted)]">
          Pré-selecionada automaticamente em toda nova venda — você continua podendo personalizar
          uma a uma.
        </p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <SelectField
          label="Modo padrão"
          value={defaultBonus.mode}
          onChange={(e) => onChange({ ...defaultBonus, mode: e.target.value as BonusRuleMode })}
        >
          <option value="fixed">Valor Fixo (R$)</option>
          <option value="percent_sale">% sobre a Venda / Carta</option>
          <option value="percent_commission">% sobre a Comissão (10x)</option>
        </SelectField>
        <InputField
          label={defaultBonus.mode === 'fixed' ? 'Valor padrão (R$)' : 'Percentual (%)'}
          type="number"
          step="0.01"
          min="0"
          value={String(defaultBonus.value)}
          onChange={(e) => onChange({ ...defaultBonus, value: Number(e.target.value) || 0 })}
        />
        <SelectField
          label="Parcelamento padrão"
          value={String(defaultBonus.defaultInstallments)}
          onChange={(e) =>
            onChange({ ...defaultBonus, defaultInstallments: Number(e.target.value) })
          }
        >
          {Array.from({ length: 12 }, (_, idx) => idx + 1).map((n) => (
            <option key={n} value={n}>
              {n}x {n === 1 ? '(Única)' : n === 10 ? '(10 meses)' : ''}
            </option>
          ))}
        </SelectField>
        <InputField
          label="% Comissão padrão do consultor"
          type="number"
          step="0.01"
          min="0"
          value={String(defaultBonus.defaultCommissionRate)}
          onChange={(e) =>
            onChange({ ...defaultBonus, defaultCommissionRate: Number(e.target.value) || 0 })
          }
        />
      </div>
    </Card>
  );
}
