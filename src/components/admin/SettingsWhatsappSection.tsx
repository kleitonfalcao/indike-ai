'use client';

import { Plus, Trash2 } from 'lucide-react';
import { HelpTip } from '@/components/ui/HelpTip';
import { Badge, Button, Card, InputField, SelectField } from '@/components/ui/Primitives';
import type { ReferralThemeItem, WhatsappTemplate } from '@/types/domain';

interface SettingsWhatsappSectionProps {
  templates: WhatsappTemplate[];
  themes: ReferralThemeItem[];
  onChange: (next: WhatsappTemplate[]) => void;
}

/** Editable list of WhatsApp copywriting templates with active/inactive toggle, theme link, add & remove. */
export function SettingsWhatsappSection({
  templates,
  themes,
  onChange,
}: SettingsWhatsappSectionProps) {
  const activeCount = templates.filter((tpl) => tpl.enabled !== false).length;

  function handleAddTemplate() {
    const nextIndex = templates.length + 1;
    const created: WhatsappTemplate = {
      id: `tpl-${Date.now()}`,
      title: `Modelo ${nextIndex}`,
      body: 'Olá! Conheça o {OPERACAO} pelo meu convite exclusivo: {LINK}',
      enabled: true,
    };
    onChange([...templates, created]);
  }

  function handleRemoveTemplate(id: string) {
    if (templates.length <= 1) return;
    onChange(templates.filter((item) => item.id !== id));
  }

  function handleUpdateTemplate(
    index: number,
    patch: Partial<Pick<WhatsappTemplate, 'title' | 'body' | 'enabled' | 'themeId'>>,
  ) {
    const next = [...templates];
    next[index] = { ...next[index], ...patch };
    onChange(next);
  }

  return (
    <Card className="p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold">
              Modelos de Mensagens WhatsApp ({templates.length})
            </h3>
            <HelpTip
              title="Modelos de Mensagens WhatsApp"
              description="Textos prontos que aparecem no seu botão Meu Link e no Portal dos seus indicadores para compartilhar com 1 clique. O sistema troca {NOME}, {EMPRESA}, {OPERACAO} e {LINK} automaticamente."
              example="Desmarque a caixinha de um modelo para ocultá-lo dos indicadores sem precisar apagar."
            />
            <Badge tone="primary">
              {activeCount} de {templates.length} ativa(s) para indicadores
            </Badge>
          </div>
          <p className="text-xs text-[var(--color-text-muted)]">
            Marque ou desmarque a caixa no canto superior direito para exibir ou ocultar cada
            mensagem sem precisar apagar. Variáveis:{' '}
            <code className="font-mono">{'{OPERACAO}'}</code>,{' '}
            <code className="font-mono">{'{EMPRESA}'}</code>,{' '}
            <code className="font-mono">{'{LINK}'}</code> e{' '}
            <code className="font-mono">{'{NOME}'}</code>.
          </p>
        </div>
        <Button variant="secondary" onClick={handleAddTemplate}>
          <Plus className="h-4 w-4" />
          Adicionar modelo
        </Button>
      </div>

      <div className="grid gap-3">
        {templates.map((tpl, index) => {
          const isEnabled = tpl.enabled !== false;
          return (
            <div
              key={tpl.id}
              className={`rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-3.5 space-y-2.5 transition-opacity ${
                isEnabled ? 'opacity-100' : 'opacity-65'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div className={themes.length > 0 ? 'sm:col-span-2' : 'sm:col-span-3'}>
                    <InputField
                      label={`Título do modelo ${index + 1}`}
                      value={tpl.title}
                      onChange={(e) => handleUpdateTemplate(index, { title: e.target.value })}
                      required
                    />
                  </div>
                  {themes.length > 0 && (
                    <SelectField
                      label="Tema vinculado"
                      value={tpl.themeId ?? ''}
                      onChange={(e) =>
                        handleUpdateTemplate(index, {
                          themeId: e.target.value || undefined,
                        })
                      }
                    >
                      <option value="">Todos os temas (Geral)</option>
                      {themes.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label} {!t.enabled ? '(oculto)' : ''}
                        </option>
                      ))}
                    </SelectField>
                  )}
                </div>

                <div className="flex flex-col items-end gap-1.5 shrink-0 pt-0.5">
                  <label
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--color-text)] cursor-pointer select-none"
                    title="Exibir esta mensagem para os indicadores"
                  >
                    <span className="text-[11px] text-[var(--color-text-muted)]">
                      {isEnabled ? 'Ativa' : 'Oculta'}
                    </span>
                    <input
                      type="checkbox"
                      checked={isEnabled}
                      onChange={(e) =>
                        handleUpdateTemplate(index, { enabled: e.target.checked })
                      }
                      aria-label={`Ativar modelo ${tpl.title} para indicadores`}
                      className="h-5 w-5 accent-[var(--color-primary)] cursor-pointer"
                    />
                  </label>

                  {templates.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveTemplate(tpl.id)}
                      aria-label={`Remover modelo ${tpl.title}`}
                      className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-error)] hover:bg-[var(--color-error-soft)] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <textarea
                  rows={3}
                  maxLength={1000}
                  aria-label={`Texto do modelo ${index + 1}`}
                  value={tpl.body}
                  onChange={(e) => handleUpdateTemplate(index, { body: e.target.value })}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5 text-sm"
                  required
                />
                <p className="text-right text-[11px] text-[var(--color-text-muted)]">
                  {tpl.body.length}/1000 caracteres
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </Card>
  );
}
