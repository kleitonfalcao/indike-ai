'use client';

import { useState, type FormEvent } from 'react';
import { Button, Card, InputField, SelectField } from '@/components/ui/Primitives';
import { buildInstallmentSchedule } from '@/lib/bonus';
import { BONUS_RULE_LABELS } from '@/lib/constants';
import { formatCurrency } from '@/lib/masks';
import type {
  BonusRuleMode,
  DefaultBonusSettings,
  PersonRecord,
} from '@/types/domain';

interface SaleCreateFormProps {
  buyerId: string;
  beneficiary: PersonRecord | null;
  defaultBonus: DefaultBonusSettings;
  onCreated: () => Promise<void>;
}

/** Form to register a new consortium sale (1:N) with flexible 1x-12x bonus rules. */
export function SaleCreateForm({
  buyerId,
  beneficiary,
  defaultBonus,
  onCreated,
}: SaleCreateFormProps) {
  const today = new Date().toISOString().slice(0, 10);
  const [saleDate, setSaleDate] = useState(today);
  const [firstDueDate, setFirstDueDate] = useState(today);
  const [creditValue, setCreditValue] = useState('');
  const [commissionRate, setCommissionRate] = useState(
    String(defaultBonus.defaultCommissionRate ?? 2),
  );
  const [commissionValue, setCommissionValue] = useState('');
  const [ruleSelection, setRuleSelection] = useState<'default' | BonusRuleMode>('default');
  const [customRuleValue, setCustomRuleValue] = useState(String(defaultBonus.value));
  const [installmentsCount, setInstallmentsCount] = useState(
    defaultBonus.defaultInstallments || 1,
  );
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const effectiveMode: BonusRuleMode =
    ruleSelection === 'default' ? defaultBonus.mode : ruleSelection;
  const effectiveRuleValue =
    ruleSelection === 'default' ? defaultBonus.value : Number(customRuleValue) || 0;

  const isBeneficiaryEligible = Boolean(
    beneficiary &&
      !beneficiary.is_root &&
      !(
        beneficiary.is_promoted_consultant &&
        beneficiary.promoted_at &&
        saleDate >= beneficiary.promoted_at.slice(0, 10)
      ),
  );

  const preview = buildInstallmentSchedule({
    creditValue: Number(creditValue) || 0,
    commissionRate: Number(commissionRate) || null,
    commissionValue: Number(commissionValue) || null,
    ruleMode: effectiveMode,
    ruleValue: isBeneficiaryEligible ? effectiveRuleValue : 0,
    installmentsCount,
    firstDueDate,
  });

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    const parsedCredit = Number(creditValue);
    if (!parsedCredit || parsedCredit <= 0) {
      setError('Informe o valor da carta/venda em R$.');
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch('/api/v1/sales', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          buyer_person_id: buyerId,
          beneficiary_person_id: isBeneficiaryEligible && beneficiary ? beneficiary.id : null,
          sale_date: saleDate,
          first_due_date: firstDueDate,
          credit_value: parsedCredit,
          commission_rate: Number(commissionRate) || null,
          commission_value: Number(commissionValue) || null,
          bonus_rule_mode: effectiveMode,
          bonus_rule_value: isBeneficiaryEligible ? effectiveRuleValue : 0,
          installments_count: installmentsCount,
          notes: notes.trim() || null,
        }),
      });
      const json = await response.json();
      if (!response.ok) {
        setError(json.error || 'Erro ao registrar venda.');
        return;
      }
      setCreditValue('');
      setCommissionValue('');
      setNotes('');
      await onCreated();
    } catch {
      setError('Falha de rede ao salvar venda.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Card className="p-4 space-y-4">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <InputField
            label="Valor da Carta / Venda (R$) *"
            type="number"
            step="0.01"
            min="1"
            placeholder="Ex.: 150000"
            value={creditValue}
            onChange={(e) => setCreditValue(e.target.value)}
            required
          />
          <InputField
            label="Data da Venda *"
            type="date"
            value={saleDate}
            onChange={(e) => setSaleDate(e.target.value)}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SelectField
            label="Regra de Bonificação"
            value={ruleSelection}
            onChange={(e) => setRuleSelection(e.target.value as 'default' | BonusRuleMode)}
          >
            <option value="default">
              Padrão do Sistema ({BONUS_RULE_LABELS[defaultBonus.mode]}: {defaultBonus.value})
            </option>
            <option value="fixed">Valor Fixo Individual (R$)</option>
            <option value="percent_sale">Percentual sobre a Carta (%)</option>
            <option value="percent_commission">Percentual sobre a Comissão recebida (%)</option>
          </SelectField>

          {ruleSelection !== 'default' && (
            <InputField
              label={effectiveMode === 'fixed' ? 'Valor do Bônus (R$)' : 'Percentual (%)'}
              type="number"
              step="0.01"
              min="0"
              value={customRuleValue}
              onChange={(e) => setCustomRuleValue(e.target.value)}
            />
          )}
        </div>

        {effectiveMode === 'percent_commission' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-[var(--radius-md)] bg-[var(--color-surface-elevated)] p-3">
            <InputField
              label="% Comissão que o consultor recebe"
              type="number"
              step="0.01"
              min="0"
              value={commissionRate}
              onChange={(e) => setCommissionRate(e.target.value)}
              hint="Ex.: 2% sobre a carta (recebido em 10 meses)"
            />
            <InputField
              label="Ou valor total da comissão (R$)"
              type="number"
              step="0.01"
              min="0"
              placeholder="Opcional — sobrescreve a %"
              value={commissionValue}
              onChange={(e) => setCommissionValue(e.target.value)}
            />
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <SelectField
              label="Parcelamento do Bônus (1x a 12x)"
              value={String(installmentsCount)}
              onChange={(e) => setInstallmentsCount(Number(e.target.value))}
            >
              {Array.from({ length: 12 }, (_, idx) => idx + 1).map((n) => (
                <option key={n} value={n}>
                  {n}x {n === 1 ? '(Parcela única)' : n === 10 ? '(10 meses — padrão consórcio)' : ''}
                </option>
              ))}
            </SelectField>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setInstallmentsCount(1)}
                className="text-xs text-[var(--color-primary)] underline cursor-pointer"
              >
                Usar 1x (Única)
              </button>
              <button
                type="button"
                onClick={() => setInstallmentsCount(10)}
                className="text-xs text-[var(--color-primary)] underline cursor-pointer"
              >
                Usar 10x (10 meses)
              </button>
            </div>
          </div>

          <InputField
            label="Data do 1º Vencimento *"
            type="date"
            value={firstDueDate}
            onChange={(e) => setFirstDueDate(e.target.value)}
            required
          />
        </div>

        <InputField
          label="Observação da cota (opcional)"
          placeholder="Ex.: Grupo 4012, Cota 88 — Imóvel"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />

        <div className="rounded-[var(--radius-md)] bg-[var(--color-primary-soft)] p-3 text-sm flex flex-wrap items-center justify-between gap-2">
          <span className="text-[var(--color-text)]">
            Bônus calculado: <strong>{formatCurrency(preview.bonusTotal)}</strong>
          </span>
          <span className="text-xs text-[var(--color-primary)] font-medium">
            {installmentsCount}x de {formatCurrency(preview.installments[0]?.amount ?? 0)}
          </span>
        </div>

        {error && (
          <p role="alert" className="text-xs text-[var(--color-error)]">
            {error}
          </p>
        )}

        <Button type="submit" fullWidth disabled={isSaving}>
          {isSaving ? 'Registrando venda...' : 'Salvar venda e gerar parcelas'}
        </Button>
      </form>
    </Card>
  );
}
