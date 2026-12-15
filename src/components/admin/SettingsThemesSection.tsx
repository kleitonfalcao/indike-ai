'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { HelpTip } from '@/components/ui/HelpTip';
import { Badge, Button, Card, InputField, SelectField } from '@/components/ui/Primitives';
import { slugifyThemeId } from '@/lib/referralThemes';
import type { ReferralThemeItem } from '@/types/domain';

interface SettingsThemesSectionProps {
  themes: ReferralThemeItem[];
  activeObjectives: string[];
  onChange: (next: ReferralThemeItem[]) => void;
}

/** Configurable referral link themes (?tema=slug) with active toggle, add, edit & remove. */
export function SettingsThemesSection({
  themes,
  activeObjectives,
  onChange,
}: SettingsThemesSectionProps) {
  const [newLabel, setNewLabel] = useState('');
  const [newHeadline, setNewHeadline] = useState('');
  const [newSubtitle, setNewSubtitle] = useState('');
  const [newObjective, setNewObjective] = useState('');

  const enabledCount = themes.filter((t) => t.enabled).length;

  function handleAddTheme() {
    const label = newLabel.trim();
    if (!label) return;
    let id = slugifyThemeId(label);
    if (themes.some((t) => t.id === id)) {
      id = `${id}-${Date.now().toString(36).slice(-3)}`;
    }
    const created: ReferralThemeItem = {
      id,
      label,
      headline:
        newHeadline.trim() || `lembrou de você para conhecer soluções em ${label.toLowerCase()}`,
      subtitle:
        newSubtitle.trim() ||
        'Preencha seus dados abaixo para conversar com um especialista sem compromisso.',
      objectiveLabel: newObjective || undefined,
      enabled: true,
    };
    onChange([...themes, created]);
    setNewLabel('');
    setNewHeadline('');
    setNewSubtitle('');
    setNewObjective('');
  }

  function updateTheme(index: number, patch: Partial<ReferralThemeItem>) {
    const next = [...themes];
    next[index] = { ...next[index], ...patch };
    onChange(next);
  }

  function removeTheme(id: string) {
    onChange(themes.filter((item) => item.id !== id));
  }

  return (
    <Card className="p-5 space-y-4">
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-base font-semibold">Temas de Link Personalizados (?tema=...)</h3>
          <HelpTip
            title="Temas de Link Personalizados"
            description="Cria variações do mesmo link de indicação com título e subtítulo sob medida para cada público (ex.: Imóveis, Veículos, Quitação). Ao abrir o link temático, o cliente já vê o assunto certo."
            example="Desmarque os temas que não usa para deixar a tela dos indicadores mais enxuta."
          />
          <Badge tone={enabledCount > 0 ? 'primary' : 'neutral'}>
            {enabledCount > 0
              ? `${enabledCount} de ${themes.length} ativo(s)`
              : 'Somente link Geral'}
          </Badge>
        </div>
        <p className="text-xs text-[var(--color-text-muted)]">
          Crie temas para o seu segmento e vincule mensagens específicas a cada tema na aba{' '}
          <strong>Mensagens</strong>. Se todos estiverem desmarcados, os indicadores veem apenas o
          link principal (Geral).
        </p>
      </div>

      {themes.length > 0 && (
        <div className="grid gap-3">
          {themes.map((theme, idx) => (
            <div
              key={theme.id}
              className={`rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-3.5 space-y-3 transition-opacity ${
                theme.enabled ? 'opacity-100' : 'opacity-65'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-[var(--color-text)]">
                    {theme.label}
                  </span>
                  <code className="rounded bg-[var(--color-surface)] px-2 py-0.5 font-mono text-[11px] text-[var(--color-text-muted)]">
                    ?tema={theme.id}
                  </code>
                </div>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 text-xs cursor-pointer select-none">
                    <span className="text-[11px] text-[var(--color-text-muted)]">
                      {theme.enabled ? 'Ativo' : 'Oculto'}
                    </span>
                    <input
                      type="checkbox"
                      checked={theme.enabled}
                      onChange={(e) => updateTheme(idx, { enabled: e.target.checked })}
                      className="h-5 w-5 accent-[var(--color-primary)] cursor-pointer"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => removeTheme(theme.id)}
                    aria-label={`Remover tema ${theme.label}`}
                    className="flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-error)] hover:bg-[var(--color-error-soft)] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <InputField
                  label="Frase após o 1º nome (ex.: lembrou de você para...)"
                  value={theme.headline}
                  onChange={(e) => updateTheme(idx, { headline: e.target.value })}
                />
                {activeObjectives.length > 0 && (
                  <SelectField
                    label="Modalidade / Serviço pré-selecionado"
                    value={theme.objectiveLabel ?? ''}
                    onChange={(e) =>
                      updateTheme(idx, { objectiveLabel: e.target.value || undefined })
                    }
                  >
                    <option value="">Padrão (1ª opção ativa)</option>
                    {activeObjectives.map((obj) => (
                      <option key={obj} value={obj}>
                        {obj}
                      </option>
                    ))}
                  </SelectField>
                )}
              </div>

              <InputField
                label="Subtítulo exibido na página pública"
                value={theme.subtitle}
                onChange={(e) => updateTheme(idx, { subtitle: e.target.value })}
              />
            </div>
          ))}
        </div>
      )}

      <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-4 space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
          Adicionar novo tema de link
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <InputField
            label="Nome do tema *"
            placeholder="Ex.: Energia Solar, Reforma, Estética"
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
          />
          <InputField
            label="Frase após o 1º nome (opcional)"
            placeholder="Ex.: lembrou de você para economizar na conta de luz"
            value={newHeadline}
            onChange={(e) => setNewHeadline(e.target.value)}
          />
          <InputField
            label="Subtítulo da página (opcional)"
            placeholder="Breve explicação para quem clicar no link"
            value={newSubtitle}
            onChange={(e) => setNewSubtitle(e.target.value)}
          />
          {activeObjectives.length > 0 && (
            <SelectField
              label="Pré-selecionar modalidade/serviço"
              value={newObjective}
              onChange={(e) => setNewObjective(e.target.value)}
            >
              <option value="">Padrão</option>
              {activeObjectives.map((obj) => (
                <option key={obj} value={obj}>
                  {obj}
                </option>
              ))}
            </SelectField>
          )}
        </div>
        <Button type="button" variant="secondary" onClick={handleAddTheme}>
          <Plus className="h-4 w-4" />
          Criar tema de link
        </Button>
      </div>
    </Card>
  );
}
