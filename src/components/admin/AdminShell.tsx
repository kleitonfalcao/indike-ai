'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Card } from '@/components/ui/Primitives';
import { Modal } from '@/components/ui/Modal';
import { ShareLinkPanel } from '@/components/ui/ShareLinkPanel';
import { useTheme } from '@/components/ui/ThemeProvider';
import { AdminFooter } from '@/components/admin/AdminFooter';
import { AdminTopbar, type AdminTab } from '@/components/admin/AdminTopbar';
import { BatchExtractorView } from '@/components/admin/BatchExtractorView';
import { ConsultantOnboardingModal } from '@/components/admin/ConsultantOnboardingModal';
import { DashboardOverview } from '@/components/admin/DashboardOverview';
import { HelpCenterView } from '@/components/admin/HelpCenterView';
import { NetworkView } from '@/components/admin/NetworkView';
import { PayoutsView } from '@/components/admin/PayoutsView';
import { PersonModal } from '@/components/admin/PersonModal';
import { SettingsView } from '@/components/admin/SettingsView';
import {
  SubscriptionBanner,
  SubscriptionLockScreen,
} from '@/components/admin/SubscriptionBanner';
import { computeDailyAlerts } from '@/components/admin/TodayAlertsBar';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { computeLevelsMap } from '@/lib/tree';
import { resolveActiveThemes } from '@/lib/referralThemes';
import type {
  BonusInstallmentRecord,
  PersonRecord,
  SaleRecord,
  TenantRecord,
} from '@/types/domain';

/** Main consultant admin shell orchestrating tabs, modals, and live data refresh. */
export function AdminShell() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [tenant, setTenant] = useState<TenantRecord | null>(null);
  const [people, setPeople] = useState<PersonRecord[]>([]);
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [installments, setInstallments] = useState<BonusInstallmentRecord[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [toast, setToast] = useState('');

  const [personModalOpen, setPersonModalOpen] = useState(false);
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);
  const [myLinkOpen, setMyLinkOpen] = useState(false);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => setToast((curr) => (curr === message ? '' : curr)), 3000);
  }, []);

  const loadAll = useCallback(async () => {
    setLoadError('');
    try {
      const tenantRes = await fetch('/api/v1/tenant');
      if (tenantRes.status === 401) {
        router.replace('/login');
        return;
      }
      if (!tenantRes.ok) {
        setLoadError('Não foi possível carregar os dados do painel.');
        return;
      }

      const tenantJson = await tenantRes.json();
      const loadedTenant = tenantJson.data as TenantRecord;
      setTenant(loadedTenant);

      if (loadedTenant.subscription?.isBlocked) {
        setPeople([]);
        setSales([]);
        setInstallments([]);
        return;
      }

      const [peopleRes, salesRes] = await Promise.all([
        fetch('/api/v1/people?limit=500'),
        fetch('/api/v1/sales?limit=500'),
      ]);

      if (!peopleRes.ok || !salesRes.ok) {
        setLoadError('Não foi possível carregar os dados da rede.');
        return;
      }

      const [peopleJson, salesJson] = await Promise.all([
        peopleRes.json(),
        salesRes.json(),
      ]);

      setPeople((peopleJson.data?.items ?? []) as PersonRecord[]);
      setSales((salesJson.data?.sales ?? []) as SaleRecord[]);
      setInstallments((salesJson.data?.installments ?? []) as BonusInstallmentRecord[]);
    } catch {
      setLoadError('Erro de conexão ao carregar o painel.');
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const levelsMap = useMemo(() => computeLevelsMap(people), [people]);
  const dailyAlerts = useMemo(
    () => computeDailyAlerts(people, installments),
    [people, installments],
  );
  const rootPerson = useMemo(
    () => people.find((p) => p.is_root || p.id === tenant?.root_person_id) ?? null,
    [people, tenant],
  );
  const needsConsultantProfile = useMemo(() => {
    if (!rootPerson || tenant?.isSuperAdmin || tenant?.subscription?.isBlocked) return false;
    const digits = (rootPerson.phone ?? '').replace(/\D/g, '');
    const hasPhone = digits.length >= 10 && !digits.startsWith('00000');
    const hasLocation =
      Boolean(rootPerson.address?.city?.trim()) && Boolean(rootPerson.address?.state?.trim());
    return !hasPhone || !hasLocation;
  }, [rootPerson, tenant]);
  const selectedPerson = useMemo(
    () => (selectedPersonId ? people.find((p) => p.id === selectedPersonId) ?? null : null),
    [people, selectedPersonId],
  );

  function openNewPerson() {
    setSelectedPersonId(null);
    setPersonModalOpen(true);
  }

  function openEditPerson(person: PersonRecord) {
    setSelectedPersonId(person.id);
    setPersonModalOpen(true);
  }

  async function handleLogout() {
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
    } finally {
      router.replace('/login');
    }
  }

  if (isLoading) {
    return (
      <main className="min-h-screen bg-[var(--color-bg)] p-4 sm:p-8">
        <div className="mx-auto max-w-6xl space-y-4">
          <div className="h-14 rounded-[var(--radius-lg)] bg-[var(--color-surface)] border border-[var(--color-border)] animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-28 rounded-[var(--radius-lg)] bg-[var(--color-surface)] border border-[var(--color-border)] animate-pulse"
              />
            ))}
          </div>
        </div>
      </main>
    );
  }

  if (loadError || !tenant) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--color-bg)] p-4">
        <Card className="max-w-md w-full p-6 text-center space-y-4">
          <h1 className="text-lg font-bold">Erro ao abrir o painel</h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            {loadError || 'Verifique sua conexão com o Supabase e tente novamente.'}
          </p>
          <Button onClick={loadAll} fullWidth>
            Tentar novamente
          </Button>
        </Card>
      </main>
    );
  }

  if (tenant.subscription?.isBlocked) {
    return (
      <SubscriptionLockScreen
        tenant={tenant}
        subscription={tenant.subscription}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      <AdminTopbar
        tenantName={tenant.name}
        networkCount={Math.max(0, people.length - 1)}
        activeTab={activeTab}
        searchQuery={searchQuery}
        theme={theme}
        dailyAlerts={dailyAlerts}
        onSearchChange={setSearchQuery}
        onTabChange={setActiveTab}
        onNewPerson={openNewPerson}
        onOpenMyLink={() => setMyLinkOpen(true)}
        onToggleTheme={toggleTheme}
        onLogout={handleLogout}
      />

      <main className="mx-auto max-w-6xl px-4 py-6">
        {tenant.subscription && (
          <SubscriptionBanner tenant={tenant} subscription={tenant.subscription} />
        )}

        {activeTab === 'dashboard' && (
          <DashboardOverview
            people={people}
            sales={sales}
            installments={installments}
            visibleKpis={tenant.settings.visibleKpis}
            dailyAlerts={dailyAlerts}
            searchQuery={searchQuery}
            onOpenPerson={openEditPerson}
            onGoToPayouts={() => setActiveTab('payouts')}
            onRefresh={loadAll}
            onToast={showToast}
          />
        )}

        {activeTab === 'network' && (
          <NetworkView
            tenantName={tenant.name}
            people={people}
            sales={sales}
            installments={installments}
            searchQuery={searchQuery}
            onOpenPerson={openEditPerson}
            onRefresh={loadAll}
            onToast={showToast}
          />
        )}

        {activeTab === 'payouts' && (
          <PayoutsView
            people={people}
            sales={sales}
            installments={installments}
            globalSearchQuery={searchQuery}
            onOpenPerson={openEditPerson}
            onRefresh={loadAll}
            onToast={showToast}
          />
        )}

        {activeTab === 'campaigns' && (
          <BatchExtractorView
            people={people}
            tenant={tenant}
            searchQuery={searchQuery}
            onRefresh={loadAll}
            onToast={showToast}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView tenant={tenant} onRefresh={loadAll} onToast={showToast} />
        )}

        {activeTab === 'help' && (
          <HelpCenterView
            onGoToTab={setActiveTab}
            onOpenMyLink={() => setMyLinkOpen(true)}
          />
        )}
      </main>

      <PersonModal
        open={personModalOpen}
        person={selectedPerson}
        level={selectedPerson ? levelsMap.get(selectedPerson.id) ?? 0 : 1}
        allPeople={people}
        sales={sales}
        installments={installments}
        tenant={tenant}
        onClose={() => setPersonModalOpen(false)}
        onRefresh={loadAll}
        onToast={showToast}
      />

      <Modal
        open={myLinkOpen}
        onClose={() => setMyLinkOpen(false)}
        title="Meu Link Raiz & Mensagens"
        subtitle="Compartilhe seu link principal para iniciar novas ramificações na sua árvore."
      >
        {rootPerson ? (
          <ShareLinkPanel
            referralCode={rootPerson.referral_code}
            ownerName={rootPerson.full_name.split(' ')[0] || 'Consultor'}
            tenantName={tenant.name}
            companyName={tenant.settings.companyName}
            themes={resolveActiveThemes(
              tenant.settings.referralThemes,
              tenant.settings.businessPreset ?? 'consorcio',
            )}
            templates={tenant.settings.whatsappTemplates}
          />
        ) : (
          <p className="text-sm text-[var(--color-text-muted)]">Link raiz indisponível.</p>
        )}
      </Modal>

      <AdminFooter tenantName={tenant.name} />

      {needsConsultantProfile && rootPerson && (
        <ConsultantOnboardingModal
          rootPerson={rootPerson}
          onCompleted={async () => {
            await loadAll();
            showToast('Perfil de consultor atualizado! Bem-vindo ao Indike.');
          }}
        />
      )}

      {toast && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 rounded-[var(--radius-md)] bg-[var(--color-secondary)] px-4 py-3 text-sm font-medium text-[var(--color-text-inverse)]"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
