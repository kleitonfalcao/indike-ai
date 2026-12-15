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
import { Badge, Button, Card, InputField } from '@/components/ui/Primitives';
import { HelpTip } from '@/components/ui/HelpTip';
import { SettingsBackupSection } from '@/components/admin/SettingsBackupSection';
import { SettingsBonusCard } from '@/components/admin/SettingsBonusCard';
import { SettingsObjectivesSection } from '@/components/admin/SettingsObjectivesSection';
import { SettingsPresetCard } from '@/components/admin/SettingsPresetCard';
import { SettingsStructureSection } from '@/components/admin/SettingsStructureSection';
import { SettingsThemesSection } from '@/components/admin/SettingsThemesSection';
import { SettingsWhatsappSection } from '@/components/admin/SettingsWhatsappSection';
import {
  DEFAULT_CREDIT_OBJECTIVES,
  resolveActiveObjectives,
  SUGGESTED_TAGS,
} from '@/lib/constants';
import {
  buildBusinessPresetPatch,
  resolveConfiguredThemes,
} from '@/lib/referralThemes';
import type {
  BusinessPresetId,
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

const SUB_TABS: Array<{ id: SettingsSubTab; label: string; shortLabel: string; icon: typeof Sliders }> = [
  { id: 'general', label: 'Geral & Bônus', shortLabel: 'Geral', icon: Sliders },
  { id: 'structure', label: 'Papéis & Campos', shortLabel: 'Papéis', icon: Users },
  { id: 'catalog', label: 'Temas & Catálogo', shortLabel: 'Temas', icon: Layers },
  { id: 'whatsapp', label: 'Mensagens', shortLabel: 'Textos', icon: MessageSquare },
  { id: 'backup', label: 'Backup', shortLabel: 'Backup', icon: Database },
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

  const currentPreset: BusinessPresetId = settings.businessPreset ?? 'consorcio';
  const configuredThemes = resolveConfiguredThemes(settings.referralThemes, currentPreset);
  const activeObjectivesList = resolveActiveObjectives(settings.creditObjectives);

  function handleSelectPreset(nextPreset: BusinessPresetId) {
    if (nextPreset === currentPreset) return;
    const label =
      nextPreset === 'custom'
        ? 'Em Branco / Qualquer Negócio (neutro)'
        : 'Consórcio & Planejamento Patrimonial';
    const confirmed = window.confirm(
      `Aplicar o modelo "${label}"? Isso vai carregar modalidades, temas de link e mensagens padrão desse ramo. Nada será gravado no banco até você clicar em "Salvar ajustes".`,
    );
    if (!confirmed) return;
    setSettings((prev) => buildBusinessPresetPatch(nextPreset, prev));
    onToast(`Modelo "${label}" carregado. Revise e clique em Salvar ajustes.`);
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
          className="grid grid-cols-5 sm:flex gap-1 sm:gap-1.5"
        >
          {SUB_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSubTab(tab.id)}
                className={`inline-flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 min-h-[48px] sm:min-h-[40px] rounded-[var(--radius-md)] px-1 sm:px-3.5 text-[10px] sm:text-sm font-medium border transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[var(--color-primary)] text-[var(--color-text-inverse)] border-transparent'
                    : 'bg-[var(--color-surface-elevated)] text-[var(--color-text)] border-[var(--color-border)]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="sm:hidden leading-none truncate max-w-full">{tab.shortLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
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
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold">Identidade White-Label</h3>
                    <HelpTip
                      title="Identidade da sua Operação"
                      description="Define o nome do seu clube ({OPERACAO}) e da administradora que você representa ({EMPRESA}). Esses nomes preenchem automaticamente todas as mensagens prontas de WhatsApp e a tela do seu link."
                      example='Operação "Clube Falcão" + Empresa "Ademicon".'
                    />
                  </div>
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

                <SettingsBonusCard
                  defaultBonus={settings.defaultBonus}
                  onChange={(nextBonus) =>
                    setSettings((prev) => ({ ...prev, defaultBonus: nextBonus }))
                  }
                />
              </div>

              <Card className="p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-semibold">Visibilidade dos KPIs no Dashboard</h3>
                  <HelpTip
                    title="Cards do Dashboard"
                    description="Escolha quais dos 6 indicadores financeiros e de rede aparecem na sua tela inicial. Desmarque o que não quiser mostrar quando estiver apresentando o painel para alguém."
                  />
                </div>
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

              <SettingsPresetCard
                currentPreset={currentPreset}
                onSelectPreset={handleSelectPreset}
              />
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
            <div className="space-y-4">
              <SettingsThemesSection
                themes={configuredThemes}
                activeObjectives={activeObjectivesList}
                onChange={(nextThemes) =>
                  setSettings((prev) => ({ ...prev, referralThemes: nextThemes }))
                }
              />
              <SettingsObjectivesSection
                objectives={
                  settings.creditObjectives ??
                  (currentPreset === 'custom' ? [] : DEFAULT_CREDIT_OBJECTIVES)
                }
                tags={settings.availableTags ?? [...SUGGESTED_TAGS]}
                onObjectivesChange={(nextObjectives) =>
                  setSettings((prev) => ({ ...prev, creditObjectives: nextObjectives }))
                }
                onTagsChange={(nextTags) =>
                  setSettings((prev) => ({ ...prev, availableTags: nextTags }))
                }
              />
            </div>
          )}

          {activeSubTab === 'whatsapp' && (
            <SettingsWhatsappSection
              templates={settings.whatsappTemplates}
              themes={configuredThemes}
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
