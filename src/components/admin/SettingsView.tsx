'use client';

import { useState, type FormEvent } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { Button, Card, InputField, SelectField } from '@/components/ui/Primitives';
import { SettingsBackupSection } from '@/components/admin/SettingsBackupSection';
import type {
  BonusRuleMode,
  CustomFieldType,
  TenantRecord,
  TenantSettings,
  VisibleKpis,
} from '@/types/domain';

interface SettingsViewProps {
  tenant: TenantRecord;
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

const KPI_LABELS: Record<keyof VisibleKpis, string> = {
  registrations: 'Indicações Registradas',
  salesCount: 'Geraram Venda',
  salesVolume: 'Volume de Venda Efetuada (R$)',
  bonusPending: 'Bonificação a Pagar (R$)',
  bonusPaid: 'Bonificação Já Paga (R$)',
  promotedConsultants: 'Promovidos a Consultores',
};

/** White-Label configuration: branding, bonus defaults, roles, custom fields, KPIs, and copies. */
export function SettingsView({ tenant, onRefresh, onToast }: SettingsViewProps) {
  const [name, setName] = useState(tenant.name);
  const [settings, setSettings] = useState<TenantSettings>(tenant.settings);
  const [newRole, setNewRole] = useState('');
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldType, setNewFieldType] = useState<CustomFieldType>('text');
  const [newFieldOptions, setNewFieldOptions] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  async function handleSaveAll(event: FormEvent) {
    event.preventDefault();
    setIsSaving(true);
    try {
      const response = await fetch('/api/v1/tenant', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim() || 'Indike', settings }),
      });
      if (!response.ok) {
        onToast('Erro ao salvar ajustes.');
        return;
      }
      await onRefresh();
      onToast('Ajustes salvos com sucesso.');
    } finally {
      setIsSaving(false);
    }
  }

  function addRole() {
    const clean = newRole.trim();
    if (!clean || settings.roles.includes(clean)) return;
    setSettings((prev) => ({ ...prev, roles: [...prev.roles, clean] }));
    setNewRole('');
  }

  function removeRole(role: string) {
    if (settings.roles.length <= 1) return;
    setSettings((prev) => ({
      ...prev,
      roles: prev.roles.filter((item) => item !== role),
    }));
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
    setSettings((prev) => ({
      ...prev,
      customFields: [
        ...prev.customFields,
        { id: `cf-${Date.now()}`, label, type: newFieldType, options },
      ],
    }));
    setNewFieldLabel('');
    setNewFieldOptions('');
  }

  function removeCustomField(id: string) {
    setSettings((prev) => ({
      ...prev,
      customFields: prev.customFields.filter((f) => f.id !== id),
    }));
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSaveAll} className="space-y-6">
        {/* Identity & Default Bonus Rule */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="p-5 space-y-4">
            <h3 className="text-base font-semibold">Identidade White-Label</h3>
            <InputField
              label="Nome da operação / clube"
              value={name}
              onChange={(e) => setName(e.target.value)}
              hint="Exibido no painel, no link público (?ref=ID) e nas mensagens de WhatsApp."
              required
            />
          </Card>

          <Card className="p-5 space-y-4">
            <h3 className="text-base font-semibold">Regra Geral de Bonificação</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <SelectField
                label="Modo padrão"
                value={settings.defaultBonus.mode}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    defaultBonus: {
                      ...prev.defaultBonus,
                      mode: e.target.value as BonusRuleMode,
                    },
                  }))
                }
              >
                <option value="fixed">Valor Fixo (R$)</option>
                <option value="percent_sale">% sobre a Carta</option>
                <option value="percent_commission">% sobre a Comissão (10x)</option>
              </SelectField>
              <InputField
                label={
                  settings.defaultBonus.mode === 'fixed' ? 'Valor padrão (R$)' : 'Percentual (%)'
                }
                type="number"
                step="0.01"
                min="0"
                value={String(settings.defaultBonus.value)}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    defaultBonus: { ...prev.defaultBonus, value: Number(e.target.value) || 0 },
                  }))
                }
              />
              <SelectField
                label="Parcelamento padrão"
                value={String(settings.defaultBonus.defaultInstallments)}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    defaultBonus: {
                      ...prev.defaultBonus,
                      defaultInstallments: Number(e.target.value),
                    },
                  }))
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
                value={String(settings.defaultBonus.defaultCommissionRate)}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    defaultBonus: {
                      ...prev.defaultBonus,
                      defaultCommissionRate: Number(e.target.value) || 0,
                    },
                  }))
                }
              />
            </div>
          </Card>
        </div>

        {/* Roles & KPI Visibility */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="p-5 space-y-4">
            <h3 className="text-base font-semibold">Nomenclaturas dos Níveis / Papéis</h3>
            <div className="flex gap-2">
              <div className="flex-1">
                <InputField
                  label="Novo papel"
                  placeholder="Ex.: Parceiro Ouro, Licenciado"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value)}
                />
              </div>
              <div className="self-end">
                <Button variant="secondary" onClick={addRole}>
                  <Plus className="h-4 w-4" /> Adicionar
                </Button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {settings.roles.map((role) => (
                <span
                  key={role}
                  className="inline-flex items-center gap-1.5 rounded-[var(--radius-full)] bg-[var(--color-surface-elevated)] border border-[var(--color-border)] px-3 py-1.5 text-xs font-medium"
                >
                  {role}
                  {settings.roles.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeRole(role)}
                      aria-label={`Remover ${role}`}
                      className="text-[var(--color-error)] cursor-pointer"
                    >
                      ×
                    </button>
                  )}
                </span>
              ))}
            </div>
          </Card>

          <Card className="p-5 space-y-3">
            <h3 className="text-base font-semibold">Visibilidade dos KPIs no Dashboard</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(Object.keys(KPI_LABELS) as Array<keyof VisibleKpis>).map((key) => (
                <label key={key} className="flex items-center gap-2.5 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.visibleKpis[key]}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        visibleKpis: { ...prev.visibleKpis, [key]: e.target.checked },
                      }))
                    }
                    className="h-5 w-5 accent-[var(--color-primary)]"
                  />
                  {KPI_LABELS[key]}
                </label>
              ))}
            </div>
          </Card>
        </div>

        {/* Custom Extra Fields Builder */}
        <Card className="p-5 space-y-4">
          <h3 className="text-base font-semibold">Construtor de Campos Extras nas Fichas</h3>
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
              <div />
            )}
            <Button variant="secondary" onClick={addCustomField}>
              <Plus className="h-4 w-4" /> Criar campo
            </Button>
          </div>

          {settings.customFields.length > 0 && (
            <div className="divide-y divide-[var(--color-border)] border-t border-[var(--color-border)]">
              {settings.customFields.map((field) => (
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

        {/* Editable 3 WhatsApp Copywriting Templates */}
        <Card className="p-5 space-y-4">
          <div>
            <h3 className="text-base font-semibold">
              Modelos de Mensagens WhatsApp (Copywriting)
            </h3>
            <p className="text-xs text-[var(--color-text-muted)]">
              Use as variáveis <code className="font-mono">{'{NOME}'}</code>,{' '}
              <code className="font-mono">{'{LINK}'}</code> e{' '}
              <code className="font-mono">{'{OPERACAO}'}</code>.
            </p>
          </div>
          <div className="grid gap-3">
            {settings.whatsappTemplates.map((tpl, index) => (
              <div
                key={tpl.id}
                className="rounded-[var(--radius-md)] bg-[var(--color-surface-elevated)] p-3.5 space-y-2"
              >
                <InputField
                  label={`Título do modelo ${index + 1}`}
                  value={tpl.title}
                  onChange={(e) => {
                    const next = [...settings.whatsappTemplates];
                    next[index] = { ...tpl, title: e.target.value };
                    setSettings((prev) => ({ ...prev, whatsappTemplates: next }));
                  }}
                />
                <textarea
                  rows={2}
                  aria-label={`Texto do modelo ${index + 1}`}
                  value={tpl.body}
                  onChange={(e) => {
                    const next = [...settings.whatsappTemplates];
                    next[index] = { ...tpl, body: e.target.value };
                    setSettings((prev) => ({ ...prev, whatsappTemplates: next }));
                  }}
                  className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5 text-sm"
                />
              </div>
            ))}
          </div>
        </Card>

        <div className="flex justify-end">
          <Button type="submit" disabled={isSaving}>
            <Save className="h-4 w-4" />
            {isSaving ? 'Salvando ajustes...' : 'Salvar todos os ajustes'}
          </Button>
        </div>
      </form>

      <SettingsBackupSection onRefresh={onRefresh} onToast={onToast} />
    </div>
  );
}
