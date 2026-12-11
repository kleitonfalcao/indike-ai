'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Link2,
  LogOut,
  Megaphone,
  Moon,
  Network,
  Plus,
  Search,
  Settings,
  Sun,
  Wallet,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Modal } from '@/components/ui/Modal';
import { ShareLinkPanel } from '@/components/ui/ShareLinkPanel';
import { useTheme } from '@/components/ui/ThemeProvider';
import { AdminFooter } from '@/components/admin/AdminFooter';
import { BatchExtractorView } from '@/components/admin/BatchExtractorView';
import { DashboardOverview } from '@/components/admin/DashboardOverview';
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
import type {
  BonusInstallmentRecord,
  PersonRecord,
  SaleRecord,
  TenantRecord,
} from '@/types/domain';

type AdminTab = 'dashboard' | 'network' | 'payouts' | 'campaigns' | 'settings';

/** Main consultant admin shell: global topbar, search, modals, and 3 operational tabs. */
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
      {/* Global Topbar */}
      <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline-flex">
              <BrandLogo variant="wordmark" tenantName={tenant.name} heightClass="h-7" priority />
            </span>
            <span className="inline-flex sm:hidden">
              <BrandLogo variant="icon" tenantName={tenant.name} heightClass="h-8" priority />
            </span>
            <Badge tone="primary">Painel</Badge>
          </div>

          <div className="order-3 sm:order-2 w-full sm:w-auto sm:flex-1 sm:max-w-md relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
            <input
              type="search"
              aria-label="Pesquisar por Nome, Telefone, E-mail, CPF ou ID"
              placeholder="Buscar Nome, Telefone, E-mail, CPF ou ID..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (e.target.value.trim() && activeTab !== 'network') {
                  setActiveTab('network');
                }
              }}
              className="min-h-[44px] w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] pl-9 pr-3 text-sm text-[var(--color-text)]"
            />
          </div>

          <div className="order-2 sm:order-3 flex items-center gap-2">
            <Button variant="primary" onClick={openNewPerson}>
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Novo Cadastro</span>
            </Button>
            <Button variant="secondary" onClick={() => setMyLinkOpen(true)}>
              <Link2 className="h-4 w-4" />
              <span className="hidden sm:inline">Meu Link</span>
            </Button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Alternar tema claro ou escuro"
              className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sair do painel"
              className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav aria-label="Navegação do painel" className="mx-auto flex max-w-6xl overflow-x-auto gap-1 px-4">
          {(
            [
              [
                'dashboard',
                'Dashboard',
                LayoutDashboard,
                dailyAlerts.dueFollowupsCount + dailyAlerts.uncontactedBuyersCount,
                'warning',
              ],
              ['network', `Rede (${Math.max(0, people.length - 1)})`, Network, 0, 'neutral'],
              ['payouts', 'Pagamentos', Wallet, dailyAlerts.totalUrgentPayouts, 'error'],
              ['campaigns', 'Campanhas / Lotes', Megaphone, 0, 'neutral'],
              ['settings', 'Ajustes', Settings, 0, 'neutral'],
            ] as const
          ).map(([tabKey, label, Icon, alertCount, tone]) => (
            <button
              key={tabKey}
              type="button"
              onClick={() => setActiveTab(tabKey)}
              className={`inline-flex shrink-0 min-h-[44px] items-center gap-2 border-b-2 px-4 text-sm font-medium cursor-pointer ${
                activeTab === tabKey
                  ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                  : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
              {alertCount > 0 && (
                <Badge tone={tone === 'error' ? 'error' : 'warning'}>{alertCount}</Badge>
              )}
            </button>
          ))}
        </nav>
      </header>

      {/* Main Content */}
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
            onOpenPerson={openEditPerson}
            onGoToPayouts={() => setActiveTab('payouts')}
          />
        )}

        {activeTab === 'network' && (
          <NetworkView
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
            onOpenPerson={openEditPerson}
            onRefresh={loadAll}
            onToast={showToast}
          />
        )}

        {activeTab === 'campaigns' && (
          <BatchExtractorView
            people={people}
            tenant={tenant}
            onRefresh={loadAll}
            onToast={showToast}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView tenant={tenant} onRefresh={loadAll} onToast={showToast} />
        )}
      </main>

      {/* Person Create/Edit Modal */}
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

      {/* Consultant Root Link Modal */}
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
            templates={tenant.settings.whatsappTemplates}
          />
        ) : (
          <p className="text-sm text-[var(--color-text-muted)]">Link raiz indisponível.</p>
        )}
      </Modal>

      <AdminFooter tenantName={tenant.name} />

      {/* Live Toast */}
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
