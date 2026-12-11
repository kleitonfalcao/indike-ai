'use client';

import { useState } from 'react';
import { Plus, Snowflake } from 'lucide-react';
import { Badge, Card, InputField, SelectField } from '@/components/ui/Primitives';
import {
  CREDIT_RANGES,
  FUNNEL_STAGE_LABELS,
  LOSS_REASONS,
} from '@/lib/constants';
import { formatDateTimeBr } from '@/lib/masks';
import type { FunnelStage, PersonIntent } from '@/types/domain';

interface PersonFunnelSectionProps {
  isRoot: boolean;
  promotedAt: string | null;
  availableObjectives: string[];
  availableTags: string[];
  intent: PersonIntent;
  interestGoal: string;
  creditRange: string;
  funnelStage: FunnelStage;
  contacted: boolean;
  nextFollowup: string;
  lossReason: string;
  tags: string[];
  isPromoted: boolean;
  notes: string;
  onChange: (
    patch: Partial<{
      intent: PersonIntent;
      interestGoal: string;
      creditRange: string;
      funnelStage: FunnelStage;
      contacted: boolean;
      nextFollowup: string;
      lossReason: string;
      tags: string[];
      isPromoted: boolean;
      notes: string;
    }>,
  ) => void;
}

function addDaysIso(days: number): string {
  const target = new Date(Date.now() + days * 86_400_000);
  return target.toISOString().slice(0, 10);
}

/** Commercial funnel, Cold Queue (Geladeira) recontact shortcuts, tags, and graduation controls. */
export function PersonFunnelSection(props: PersonFunnelSectionProps) {
  const [customTag, setCustomTag] = useState('');

  function toggleTag(tag: string) {
    const clean = tag.trim();
    if (!clean) return;
    const exists = props.tags.includes(clean);
    props.onChange({
      tags: exists ? props.tags.filter((t) => t !== clean) : [...props.tags, clean].slice(0, 20),
    });
  }

  function addCustomTag() {
    const clean = customTag.trim();
    if (!clean || props.tags.includes(clean)) {
      setCustomTag('');
      return;
    }
    props.onChange({ tags: [...props.tags, clean].slice(0, 20) });
    setCustomTag('');
  }

  return (
    <Card className="p-4 bg-[var(--color-surface-elevated)] space-y-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
        Acompanhamento Comercial, Geladeira &amp; Etiquetas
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

      {/* Cold Queue / Geladeira Reason + Quick Recontact Shortcuts */}
      {props.funnelStage === 'cold' && (
        <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3.5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--color-text)]">
            <Snowflake className="h-4 w-4 text-[var(--color-primary)]" />
            Geladeira de Recontato (sai da fila de hoje e volta na data escolhida)
          </div>
          <SelectField
            label="Motivo de não fechamento"
            value={props.lossReason}
            onChange={(e) => props.onChange({ lossReason: e.target.value })}
          >
            <option value="">Selecione um motivo...</option>
            {LOSS_REASONS.map((reason) => (
              <option key={reason} value={reason}>
                {reason}
              </option>
            ))}
          </SelectField>
          <div className="space-y-1.5">
            <p className="text-xs text-[var(--color-text-muted)]">
              Programar retorno automático em:
            </p>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  [30, '+30 dias'],
                  [60, '+60 dias'],
                  [90, '+90 dias'],
                  [180, '+6 meses'],
                ] as const
              ).map(([days, label]) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => props.onChange({ nextFollowup: addDaysIso(days) })}
                  className="min-h-[40px] rounded-[var(--radius-full)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3 text-xs font-medium hover:border-[var(--color-primary)] cursor-pointer"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {props.intent === 'buyer' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <SelectField
            label="Objetivo / Modalidade"
            value={props.interestGoal}
            onChange={(e) => props.onChange({ interestGoal: e.target.value })}
          >
            <option value="">Não informado</option>
            {props.availableObjectives.map((g) => (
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

      {/* Tags / Segmentation */}
      <div className="space-y-2">
        <p className="text-xs font-medium text-[var(--color-text)]">Etiquetas (Tags)</p>
        <div className="flex flex-wrap gap-1.5">
          {props.availableTags.map((tag) => {
            const active = props.tags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={`min-h-[36px] rounded-[var(--radius-full)] px-3 text-xs font-medium border cursor-pointer ${
                  active
                    ? 'bg-[var(--color-primary)] text-[var(--color-text-inverse)] border-transparent'
                    : 'bg-[var(--color-surface)] text-[var(--color-text-muted)] border-[var(--color-border)]'
                }`}
              >
                {active ? `✓ ${tag}` : `+ ${tag}`}
              </button>
            );
          })}
          {props.tags
            .filter((t) => !props.availableTags.includes(t))
            .map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className="min-h-[36px] rounded-[var(--radius-full)] bg-[var(--color-secondary)] px-3 text-xs font-medium text-[var(--color-text-inverse)] cursor-pointer"
              >
                {tag} ×
              </button>
            ))}
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            maxLength={32}
            placeholder="Criar etiqueta personalizada..."
            value={customTag}
            onChange={(e) => setCustomTag(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addCustomTag();
              }
            }}
            className="min-h-[40px] flex-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs"
          />
          <button
            type="button"
            onClick={addCustomTag}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs font-medium cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" /> Add
          </button>
        </div>
      </div>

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
