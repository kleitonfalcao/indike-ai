'use client';

import { SelectField } from '@/components/ui/Primitives';
import { CREDIT_RANGES } from '@/lib/constants';
import type { BusinessPresetId } from '@/types/domain';

interface PublicBuyerFieldsProps {
  businessPreset: BusinessPresetId;
  creditObjectives: string[];
  interestGoal: string;
  creditRange: string;
  purchaseWindow: string;
  windowOptions: readonly string[];
  onInterestGoalChange: (val: string) => void;
  onCreditRangeChange: (val: string) => void;
  onPurchaseWindowChange: (val: string) => void;
}

/** Buyer qualification fields adapted to Consortium or Custom White-Label preset. */
export function PublicBuyerFields({
  businessPreset,
  creditObjectives,
  interestGoal,
  creditRange,
  purchaseWindow,
  windowOptions,
  onInterestGoalChange,
  onCreditRangeChange,
  onPurchaseWindowChange,
}: PublicBuyerFieldsProps) {
  const isCustom = businessPreset === 'custom';

  return (
    <div className="space-y-4 rounded-[var(--radius-md)] bg-[var(--color-surface-elevated)] p-4">
      {creditObjectives.length > 0 && (
        <SelectField
          label={
            isCustom
              ? 'Qual serviço ou solução você busca?'
              : 'Qual modalidade de consórcio ou crédito você busca?'
          }
          value={interestGoal}
          onChange={(e) => onInterestGoalChange(e.target.value)}
        >
          {creditObjectives.map((goal) => (
            <option key={goal} value={goal}>
              {goal}
            </option>
          ))}
        </SelectField>
      )}

      {!isCustom && (
        <div className="space-y-2">
          <p className="text-sm font-medium text-[var(--color-text)]">
            Faixa de crédito desejada
          </p>
          <div className="flex flex-wrap gap-2">
            {CREDIT_RANGES.map((range) => (
              <button
                key={range}
                type="button"
                onClick={() => onCreditRangeChange(range)}
                className={`min-h-[44px] rounded-[var(--radius-full)] px-3.5 text-xs font-medium border cursor-pointer ${
                  creditRange === range
                    ? 'bg-[var(--color-secondary)] text-[var(--color-text-inverse)] border-transparent'
                    : 'bg-[var(--color-surface)] text-[var(--color-text)] border-[var(--color-border)]'
                }`}
              >
                {range}
              </button>
            ))}
          </div>
        </div>
      )}

      <SelectField
        label="Qual seu prazo / cenário atual?"
        value={purchaseWindow}
        onChange={(e) => onPurchaseWindowChange(e.target.value)}
      >
        {windowOptions.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </SelectField>
    </div>
  );
}
