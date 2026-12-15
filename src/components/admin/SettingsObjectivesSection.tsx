'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { HelpTip } from '@/components/ui/HelpTip';
import { Button, Card, InputField } from '@/components/ui/Primitives';
import type { CreditObjectiveItem } from '@/types/domain';

interface SettingsObjectivesSectionProps {
  objectives: CreditObjectiveItem[];
  tags: string[];
  onObjectivesChange: (next: CreditObjectiveItem[]) => void;
  onTagsChange: (next: string[]) => void;
}

/** White-Label manager for Credit Objectives (checkboxes + add/remove) and Global Tags. */
export function SettingsObjectivesSection({
  objectives,
  tags,
  onObjectivesChange,
  onTagsChange,
}: SettingsObjectivesSectionProps) {
  const [newObjective, setNewObjective] = useState('');
  const [newTag, setNewTag] = useState('');

  function toggleObjective(id: string) {
    onObjectivesChange(
      objectives.map((item) =>
        item.id === id ? { ...item, enabled: !item.enabled } : item,
      ),
    );
  }

  function addObjective() {
    const clean = newObjective.trim();
    if (!clean) return;
    onObjectivesChange([
      ...objectives,
      { id: `obj-${Date.now()}`, label: clean, enabled: true },
    ]);
    setNewObjective('');
  }

  function removeObjective(id: string) {
    if (objectives.length <= 1) return;
    onObjectivesChange(objectives.filter((item) => item.id !== id));
  }

  function addTag() {
    const clean = newTag.trim();
    if (!clean || tags.includes(clean)) {
      setNewTag('');
      return;
    }
    onTagsChange([...tags, clean].slice(0, 50));
    setNewTag('');
  }

  function removeTag(tag: string) {
    onTagsChange(tags.filter((t) => t !== tag));
  }

  return (
    <div className="space-y-4">
      <Card className="p-5 space-y-4">
        <div>
          <div className="flex items-center gap-1.5">
            <h3 className="text-base font-semibold">
              Modalidades de Consórcio &amp; Crédito (Ativar / Personalizar)
            </h3>
            <HelpTip
              title="Modalidades de Consórcio & Crédito"
              description="Define quais opções o cliente vê ao escolher o que deseja simular no seu link público. Você pode desmarcar modalidades que não trabalha ou criar novas."
              example="Ex.: desmarque Náutico se você atua só com Imóveis e Veículos."
            />
          </div>
          <p className="text-xs text-[var(--color-text-muted)]">
            Marque com checkbox quais modalidades aparecem no seu link público, na ficha de cadastro e nos filtros de Campanha.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1">
            <InputField
              label="Adicionar nova modalidade"
              placeholder="Ex.: Consórcio de Embarcações, Capital de Giro..."
              value={newObjective}
              onChange={(e) => setNewObjective(e.target.value)}
            />
          </div>
          <div className="sm:self-end">
            <Button variant="secondary" onClick={addObjective} className="w-full sm:w-auto">
              <Plus className="h-4 w-4" /> Adicionar
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 border-t border-[var(--color-border)] pt-3">
          {objectives.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-[var(--radius-md)] bg-[var(--color-surface-elevated)] px-3 py-2"
            >
              <label className="flex items-center gap-2.5 text-xs font-medium text-[var(--color-text)] cursor-pointer flex-1">
                <input
                  type="checkbox"
                  checked={item.enabled}
                  onChange={() => toggleObjective(item.id)}
                  className="h-5 w-5 shrink-0 accent-[var(--color-primary)]"
                />
                <span>{item.label}</span>
              </label>
              {objectives.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeObjective(item.id)}
                  aria-label={`Remover ${item.label}`}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-error)] hover:bg-[var(--color-error-soft)] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-5 space-y-4">
        <div>
          <div className="flex items-center gap-1.5">
            <h3 className="text-base font-semibold">Etiquetas (Tags) de Segmentação</h3>
            <HelpTip
              title="Etiquetas (Tags)"
              description="Rótulos rápidos para classificar pessoas na ficha (ex.: Investidor, Carta Alta, Indicação Quente) e depois filtrar essas pessoas de uma vez na aba Rede ou em Campanhas / Lotes."
              example="Depois de adicionar tags aqui, clique em Salvar ajustes no topo."
            />
          </div>
          <p className="text-xs text-[var(--color-text-muted)]">
            Crie tags padronizadas para organizar clientes na ficha e filtrar campanhas em lotes.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1">
            <InputField
              label="Nova etiqueta"
              placeholder="Ex.: Investidor, Carta Alta, Indicação Quente..."
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
            />
          </div>
          <div className="sm:self-end">
            <Button variant="secondary" onClick={addTag} className="w-full sm:w-auto">
              <Plus className="h-4 w-4" /> Adicionar
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-full)] bg-[var(--color-surface-elevated)] border border-[var(--color-border)] px-3 py-1.5 text-xs font-medium"
            >
              #{tag}
              <button
                type="button"
                onClick={() => removeTag(tag)}
                aria-label={`Remover etiqueta ${tag}`}
                className="text-[var(--color-error)] cursor-pointer"
              >
                ×
              </button>
            </span>
          ))}
        </div>
      </Card>
    </div>
  );
}
