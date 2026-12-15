'use client';

import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { HelpTip } from '@/components/ui/HelpTip';
import { Button, Card, InputField, SelectField } from '@/components/ui/Primitives';
import type { CustomFieldDefinition, CustomFieldType } from '@/types/domain';

interface SettingsStructureSectionProps {
  roles: string[];
  customFields: CustomFieldDefinition[];
  onRolesChange: (roles: string[]) => void;
  onCustomFieldsChange: (fields: CustomFieldDefinition[]) => void;
}

/** Manages custom participant roles (nomenclaturas) and extra form fields. */
export function SettingsStructureSection({
  roles,
  customFields,
  onRolesChange,
  onCustomFieldsChange,
}: SettingsStructureSectionProps) {
  const [newRole, setNewRole] = useState('');
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldType, setNewFieldType] = useState<CustomFieldType>('text');
  const [newFieldOptions, setNewFieldOptions] = useState('');

  function addRole() {
    const clean = newRole.trim();
    if (!clean || roles.includes(clean)) return;
    onRolesChange([...roles, clean]);
    setNewRole('');
  }

  function removeRole(role: string) {
    if (roles.length <= 1) return;
    onRolesChange(roles.filter((item) => item !== role));
  }

  function addCustomField() {
    const label = newFieldLabel.trim();
    if (!label) return;
    const options =
      newFieldType === 'select'
        ? newFieldOptions
            .split(',')
            .map((o) => o.trim())
            .filter(Boolean)
        : undefined;
    onCustomFieldsChange([
      ...customFields,
      { id: `cf-${Date.now()}`, label, type: newFieldType, options },
    ]);
    setNewFieldLabel('');
    setNewFieldOptions('');
  }

  function removeCustomField(id: string) {
    onCustomFieldsChange(customFields.filter((f) => f.id !== id));
  }

  return (
    <div className="space-y-4">
      <Card className="p-5 space-y-4">
        <div>
          <div className="flex items-center gap-1.5">
            <h3 className="text-base font-semibold">Nomenclaturas dos Níveis / Papéis</h3>
            <HelpTip
              title="Nomenclaturas / Papéis"
              description="São os títulos que você pode atribuir a cada pessoa dentro da sua árvore (ex.: Indicador, Parceiro Ouro, Embaixador). Serve apenas para organizar visualmente a sua rede."
              example="Após adicionar ou remover um papel, clique em Salvar ajustes no topo."
            />
          </div>
          <p className="text-xs text-[var(--color-text-muted)]">
            Defina os títulos disponíveis ao cadastrar ou editar pessoas na sua árvore (ex.: Indicador, Parceiro, Embaixador).
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1">
            <InputField
              label="Novo papel"
              placeholder="Ex.: Parceiro Ouro, Licenciado"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
            />
          </div>
          <div className="sm:self-end">
            <Button variant="secondary" onClick={addRole} className="w-full sm:w-auto">
              <Plus className="h-4 w-4" /> Adicionar
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {roles.map((role) => (
            <span
              key={role}
              className="inline-flex items-center gap-1.5 rounded-[var(--radius-full)] bg-[var(--color-surface-elevated)] border border-[var(--color-border)] px-3 py-1.5 text-xs font-medium"
            >
              {role}
              {roles.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeRole(role)}
                  aria-label={`Remover ${role}`}
                  className="text-[var(--color-error)] cursor-pointer pl-1"
                >
                  ×
                </button>
              )}
            </span>
          ))}
        </div>
      </Card>

      <Card className="p-5 space-y-4">
        <div>
          <div className="flex items-center gap-1.5">
            <h3 className="text-base font-semibold">Construtor de Campos Extras nas Fichas</h3>
            <HelpTip
              title="Campos Extras nas Fichas"
              description="Permite criar anotações padronizadas que passam a aparecer em todas as fichas de clientes na aba Rede (ex.: Profissão, Instagram, Renda Estimada)."
              example="Ideal para informações extras que só a sua operação acompanha."
            />
          </div>
          <p className="text-xs text-[var(--color-text-muted)]">
            Crie informações adicionais que aparecem automaticamente em todas as fichas de cadastro.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <InputField
            label="Nome do campo"
            placeholder="Ex.: Instagram, Profissão"
            value={newFieldLabel}
            onChange={(e) => setNewFieldLabel(e.target.value)}
          />
          <SelectField
            label="Tipo"
            value={newFieldType}
            onChange={(e) => setNewFieldType(e.target.value as CustomFieldType)}
          >
            <option value="text">Texto</option>
            <option value="checkbox">Checkbox (Sim/Não)</option>
            <option value="select">Lista de Seleção</option>
          </SelectField>
          {newFieldType === 'select' ? (
            <InputField
              label="Opções (separadas por vírgula)"
              placeholder="Ex.: Indicação, Evento, Instagram"
              value={newFieldOptions}
              onChange={(e) => setNewFieldOptions(e.target.value)}
            />
          ) : (
            <div className="hidden sm:block" />
          )}
          <Button variant="secondary" onClick={addCustomField} className="w-full sm:w-auto">
            <Plus className="h-4 w-4" /> Criar campo
          </Button>
        </div>

        {customFields.length > 0 && (
          <div className="divide-y divide-[var(--color-border)] border-t border-[var(--color-border)]">
            {customFields.map((field) => (
              <div key={field.id} className="flex items-center justify-between py-2.5 text-sm">
                <span>
                  <strong>{field.label}</strong> ({field.type}
                  {field.options?.length ? `: ${field.options.join(', ')}` : ''})
                </span>
                <button
                  type="button"
                  onClick={() => removeCustomField(field.id)}
                  aria-label={`Remover campo ${field.label}`}
                  className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-error)] hover:bg-[var(--color-error-soft)] cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
