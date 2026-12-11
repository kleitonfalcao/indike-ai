'use client';

import { Badge, Card, InputField, SelectField } from '@/components/ui/Primitives';
import {
  CREDIT_RANGES,
  FUNNEL_STAGE_LABELS,
  INTEREST_GOALS,
} from '@/lib/constants';
import { formatDateTimeBr } from '@/lib/masks';
import type { FunnelStage, PersonIntent } from '@/types/domain';

interface PersonFunnelSectionProps {
  isRoot: boolean;
  promotedAt: string | null;
  intent: PersonIntent;
  interestGoal: string;
  creditRange: string;
  funnelStage: FunnelStage;
  contacted: boolean;
  nextFollowup: string;
  isPromoted: boolean;
  notes: string;
  onChange: (patch: Partial<{
    intent: PersonIntent;
    interestGoal: string;
    creditRange: string;
    funnelStage: FunnelStage;
    contacted: boolean;
    nextFollowup: string;
    isPromoted: boolean;
    notes: string;
  }>) => void;
}

/** Commercial funnel, follow-up date, notes, and consultant graduation controls. */
export function PersonFunnelSection(props: PersonFunnelSectionProps) {
  return (
    <Card className="p-4 bg-[var(--color-surface-elevated)] space-y-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
        Acompanhamento Comercial &amp; Funil
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <SelectField
          label="Intenção"
          value={props.intent}
          onChange={(e) => props.onChange({ intent: e.target.value as PersonIntent })}
        >
          <option value="referrer">Apenas Indicador</option>
          <option value="buyer">Quer Simular Consórcio</option>
        </SelectField>

        <SelectField
          label="Estágio do Funil"
          value={props.funnelStage}
          onChange={(e) => {
            const next = e.target.value as FunnelStage;
            props.onChange({
              funnelStage: next,
              contacted: next !== 'new' ? true : props.contacted,
            });
          }}
        >
          {(Object.keys(FUNNEL_STAGE_LABELS) as FunnelStage[]).map((stage) => (
            <option key={stage} value={stage}>
              {FUNNEL_STAGE_LABELS[stage]}
            </option>
          ))}
        </SelectField>

        <InputField
          label="Próximo Retorno (Follow-up)"
          type="date"
          value={props.nextFollowup}
          onChange={(e) => props.onChange({ nextFollowup: e.target.value })}
        />
      </div>

      {props.intent === 'buyer' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SelectField
            label="Objetivo do Consórcio"
            value={props.interestGoal}
            onChange={(e) => props.onChange({ interestGoal: e.target.value })}
          >
            <option value="">Não informado</option>
            {INTEREST_GOALS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="Faixa de Crédito"
            value={props.creditRange}
            onChange={(e) => props.onChange({ creditRange: e.target.value })}
          >
            <option value="">Não informada</option>
            {CREDIT_RANGES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </SelectField>
        </div>
      )}

      <div className="flex flex-wrap gap-5 pt-1">
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={props.contacted}
            onChange={(e) => props.onChange({ contacted: e.target.checked })}
            className="h-5 w-5 accent-[var(--color-primary)]"
          />
          Contato realizado
        </label>

        {!props.isRoot && (
          <label className="flex items-center gap-2 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={props.isPromoted}
              onChange={(e) => props.onChange({ isPromoted: e.target.checked })}
              className="h-5 w-5 accent-[var(--color-primary)]"
            />
            Promovido a Consultor Oficial
            {props.promotedAt && (
              <Badge tone="primary">desde {formatDateTimeBr(props.promotedAt)}</Badge>
            )}
          </label>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="person-notes" className="text-sm font-medium">
          Anotações comerciais
        </label>
        <textarea
          id="person-notes"
          rows={2}
          value={props.notes}
          onChange={(e) => props.onChange({ notes: e.target.value })}
          placeholder="Histórico de contato, preferências, data combinada..."
          className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-sm"
        />
      </div>
    </Card>
  );
}
