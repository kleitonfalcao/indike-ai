'use client';

import { Plus, Trash2 } from 'lucide-react';
import { Button, Card, InputField } from '@/components/ui/Primitives';
import type { WhatsappTemplate } from '@/types/domain';

interface SettingsWhatsappSectionProps {
  templates: WhatsappTemplate[];
  onChange: (next: WhatsappTemplate[]) => void;
}

/** Editable list of WhatsApp copywriting templates with add & remove controls. */
export function SettingsWhatsappSection({
  templates,
  onChange,
}: SettingsWhatsappSectionProps) {
  function handleAddTemplate() {
    const nextIndex = templates.length + 1;
    const created: WhatsappTemplate = {
      id: `tpl-${Date.now()}`,
      title: `Modelo ${nextIndex}`,
      body: 'Olá! Conheça o {OPERACAO} pelo meu convite exclusivo: {LINK}',
    };
    onChange([...templates, created]);
  }

  function handleRemoveTemplate(id: string) {
    if (templates.length <= 1) return;
    onChange(templates.filter((item) => item.id !== id));
  }

  function handleUpdateTemplate(
    index: number,
    patch: Partial<Pick<WhatsappTemplate, 'title' | 'body'>>,
  ) {
    const next = [...templates];
    next[index] = { ...next[index], ...patch };
    onChange(next);
  }

  return (
    <Card className="p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold">
            Modelos de Mensagens WhatsApp ({templates.length})
          </h3>
          <p className="text-xs text-[var(--color-text-muted)]">
            Use as variáveis <code className="font-mono">{'{OPERACAO}'}</code>,{' '}
            <code className="font-mono">{'{EMPRESA}'}</code>,{' '}
            <code className="font-mono">{'{LINK}'}</code> e{' '}
            <code className="font-mono">{'{NOME}'}</code>. Limite de 1.000 caracteres por modelo.
          </p>
        </div>
        <Button variant="secondary" onClick={handleAddTemplate}>
          <Plus className="h-4 w-4" />
          Adicionar modelo
        </Button>
      </div>

      <div className="grid gap-3">
        {templates.map((tpl, index) => (
          <div
            key={tpl.id}
            className="rounded-[var(--radius-md)] bg-[var(--color-surface-elevated)] p-3.5 space-y-2.5"
          >
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <InputField
                  label={`Título do modelo ${index + 1}`}
                  value={tpl.title}
                  onChange={(e) => handleUpdateTemplate(index, { title: e.target.value })}
                  required
                />
              </div>
              {templates.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveTemplate(tpl.id)}
                  aria-label={`Remover modelo ${tpl.title}`}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-error)] hover:bg-[var(--color-error-soft)] cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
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
        ))}
      </div>
    </Card>
  );
}
