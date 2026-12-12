'use client';

import { useMemo, useState, type FormEvent } from 'react';
import {
  Database,
  Layers,
  MessageSquare,
  RotateCcw,
  Save,
  Sliders,
  Users,
} from 'lucide-react';
import { Badge, Button, Card, InputField, SelectField } from '@/components/ui/Primitives';
import { SettingsBackupSection } from '@/components/admin/SettingsBackupSection';
import { SettingsObjectivesSection } from '@/components/admin/SettingsObjectivesSection';
import { SettingsStructureSection } from '@/components/admin/SettingsStructureSection';
import { SettingsWhatsappSection } from '@/components/admin/SettingsWhatsappSection';
import { DEFAULT_CREDIT_OBJECTIVES, SUGGESTED_TAGS } from '@/lib/constants';
import type {
  BonusRuleMode,
  TenantRecord,
  TenantSettings,
  VisibleKpis,
} from '@/types/domain';

interface SettingsViewProps {
  tenant: TenantRecord;
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

type SettingsSubTab = 'general' | 'structure' | 'catalog' | 'whatsapp' | 'backup';

const SUB_TABS: Array<{ id: SettingsSubTab; label: string; icon: typeof Sliders }> = [
  { id: 'general', label: 'Geral & Bônus', icon: Sliders },
  { id: 'structure', label: 'Papéis & Campos', icon: Users },
  { id: 'catalog', label: 'Modalidades & Tags', icon: Layers },
  { id: 'whatsapp', label: 'Mensagens', icon: MessageSquare },
  { id: 'backup', label: 'Backup', icon: Database },
];

const KPI_LABELS: Record<keyof VisibleKpis, string> = {
  registrations: 'Indicações Registradas',
  salesCount: 'Geraram Venda',
  salesVolume: 'Volume de Venda Efetuada (R$)',
  bonusPending: 'Bonificação a Pagar (R$)',
  bonusPaid: 'Bonificação Já Paga (R$)',
  promotedConsultants: 'Promovidos a Consultores',
};

/** Tabbed White-Label settings with sticky unsaved-changes bar for mobile and desktop. */
export function SettingsView({ tenant, onRefresh, onToast }: SettingsViewProps) {
  const [activeSubTab, setActiveSubTab] = useState<SettingsSubTab>('general');
  const [name, setName] = useState(tenant.name);
  const [settings, setSettings] = useState<TenantSettings>(tenant.settings);
  const [isSaving, setIsSaving] = useState(false);

  const hasUnsavedChanges = useMemo(
    () =>
      name !== tenant.name ||
      JSON.stringify(settings) !== JSON.stringify(tenant.settings),
    [name, settings, tenant.name, tenant.settings],
  );

  function handleDiscard() {
    setName(tenant.name);
    setSettings(tenant.settings);
    onToast('Alterações descartadas.');
  }

  async function saveChanges() {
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

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void saveChanges();
  }

  return (
    <div className="space-y-5 pb-20">
      {/* Sub-tabs bar + Quick Save header */}
      <Card className="p-3 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-[var(--color-text)]">Ajustes da Operação</h2>
            {hasUnsavedChanges && <Badge tone="warning">Alterações pendentes</Badge>}
          </div>
          {activeSubTab !== 'backup' && (
            <Button
              type="button"
              onClick={() => void saveChanges()}
              disabled={isSaving || !hasUnsavedChanges}
            >
              <Save className="h-4 w-4" />
              {isSaving ? 'Salvando...' : 'Salvar ajustes'}
            </Button>
          )}
        </div>

        <nav
          aria-label="Seções de ajustes"
          className="flex gap-1.5 overflow-x-auto pb-0.5"
        >
          {SUB_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id)}
                className={`inline-flex shrink-0 min-h-[44px] items-center gap-2 rounded-[var(--radius-md)] px-3.5 text-xs sm:text-sm font-medium border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[var(--color-primary)] text-[var(--color-text-inverse)] border-transparent'
                    : 'bg-[var(--color-surface-elevated)] text-[var(--color-text)] border-[var(--color-border)]'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </Card>

      {activeSubTab === 'backup' ? (
        <SettingsBackupSection onRefresh={onRefresh} onToast={onToast} />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {activeSubTab === 'general' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card className="p-5 space-y-4">
                  <h3 className="text-base font-semibold">Identidade White-Label</h3>
                  <InputField
                    label="Nome da operação / clube (variável {OPERACAO})"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    hint="Exibido no painel, no link público (?ref=ID) e onde você usar {OPERACAO}."
                    required
                  />
                  <InputField
                    label="Empresa / Administradora representada (variável {EMPRESA})"
                    placeholder="Ex.: Ademicon, Porto Seguro, Rodobens..."
                    value={settings.companyName ?? ''}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, companyName: e.target.value }))
                    }
                    hint="Opcional. Usada nas mensagens prontas via {EMPRESA}. Se vazio, usa o nome da operação."
                  />
                  <label className="flex items-start gap-2.5 rounded-[var(--radius-md)] bg-[var(--color-surface-elevated)] p-3 text-xs text-[var(--color-text-muted)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.showRootReferrerName !== false}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          showRootReferrerName: e.target.checked,
                        }))
                      }
                      className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary)]"
                    />
                    <span>
                      <strong className="text-[var(--color-text)] block">
                        Mostrar meu primeiro nome na abertura do meu link raiz (?ref=)
                      </strong>
                      Quando desmarcado, quem abre o seu link principal vê apenas o nome da
                      operação (ideal para campanhas institucionais). Os links dos seus indicadores
                      continuam mostrando o primeiro nome deles.
                    </span>
                  </label>
                </Card>

                <Card className="p-5 space-y-4">
                  <div>
                    <h3 className="text-base font-semibold">Regra Geral de Bonificação (Padrão)</h3>
                    <p className="text-xs text-[var(--color-text-muted)]">
                      Pré-selecionada automaticamente em toda nova venda — você continua podendo personalizar uma a uma.
                    </p>
                  </div>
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
                        settings.defaultBonus.mode === 'fixed'
                          ? 'Valor padrão (R$)'
                          : 'Percentual (%)'
                      }
                      type="number"
                      step="0.01"
                      min="0"
                      value={String(settings.defaultBonus.value)}
                      onChange={(e) =>
                        setSettings((prev) => ({
                          ...prev,
                          defaultBonus: {
                            ...prev.defaultBonus,
                            value: Number(e.target.value) || 0,
                          },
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

              <Card className="p-5 space-y-3">
                <h3 className="text-base font-semibold">Visibilidade dos KPIs no Dashboard</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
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
          )}

          {activeSubTab === 'structure' && (
            <SettingsStructureSection
              roles={settings.roles}
              customFields={settings.customFields}
              onRolesChange={(roles) => setSettings((prev) => ({ ...prev, roles }))}
              onCustomFieldsChange={(customFields) =>
                setSettings((prev) => ({ ...prev, customFields }))
              }
            />
          )}

          {activeSubTab === 'catalog' && (
            <SettingsObjectivesSection
              objectives={settings.creditObjectives ?? DEFAULT_CREDIT_OBJECTIVES}
              tags={settings.availableTags ?? [...SUGGESTED_TAGS]}
              onObjectivesChange={(nextObjectives) =>
                setSettings((prev) => ({ ...prev, creditObjectives: nextObjectives }))
              }
              onTagsChange={(nextTags) =>
                setSettings((prev) => ({ ...prev, availableTags: nextTags }))
              }
            />
          )}

          {activeSubTab === 'whatsapp' && (
            <SettingsWhatsappSection
              templates={settings.whatsappTemplates}
              onChange={(nextTemplates) =>
                setSettings((prev) => ({ ...prev, whatsappTemplates: nextTemplates }))
              }
            />
          )}
        </form>
      )}

      {/* Sticky save bar whenever there are unsaved changes (even across sub-tabs) */}
      {hasUnsavedChanges && (
        <div
          role="region"
          aria-label="Salvar alterações pendentes"
          className="sticky bottom-3 z-30 rounded-[var(--radius-lg)] border border-[var(--color-primary)] bg-[var(--color-surface)] p-3.5 flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-xs sm:text-sm font-medium text-[var(--color-text)]">
            Você tem alterações não salvas nos ajustes.
          </p>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button
              type="button"
              variant="secondary"
              onClick={handleDiscard}
              disabled={isSaving}
              className="flex-1 sm:flex-none"
            >
              <RotateCcw className="h-4 w-4" />
              Descartar
            </Button>
            <Button
              type="button"
              onClick={() => void saveChanges()}
              disabled={isSaving}
              className="flex-1 sm:flex-none"
            >
              <Save className="h-4 w-4" />
              {isSaving ? 'Salvando...' : 'Salvar ajustes'}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
