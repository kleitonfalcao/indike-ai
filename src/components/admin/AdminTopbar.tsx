'use client';

import {
  HelpCircle,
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
import { Badge, Button } from '@/components/ui/Primitives';
import { BrandLogo } from '@/components/ui/BrandLogo';
import type { ThemeMode } from '@/lib/design-system';
import type { DailyAlertsSummary } from '@/components/admin/TodayAlertsBar';

export type AdminTab = 'dashboard' | 'network' | 'payouts' | 'campaigns' | 'settings' | 'help';

interface AdminTopbarProps {
  tenantName: string;
  networkCount: number;
  activeTab: AdminTab;
  searchQuery: string;
  theme: ThemeMode;
  dailyAlerts: DailyAlertsSummary;
  onSearchChange: (value: string) => void;
  onTabChange: (tab: AdminTab) => void;
  onNewPerson: () => void;
  onOpenMyLink: () => void;
  onToggleTheme: () => void;
  onLogout: () => void;
}

/** Sticky consultant panel header with contextual search, quick actions, and tab badges. */
export function AdminTopbar({
  tenantName,
  networkCount,
  activeTab,
  searchQuery,
  theme,
  dailyAlerts,
  onSearchChange,
  onTabChange,
  onNewPerson,
  onOpenMyLink,
  onToggleTheme,
  onLogout,
}: AdminTopbarProps) {
  const placeholder =
    activeTab === 'payouts'
      ? 'Buscar em Pagamentos (indicador, comprador, Pix)...'
      : activeTab === 'campaigns'
        ? 'Buscar em Campanhas / Lotes...'
        : activeTab === 'dashboard'
          ? 'Buscar na Fila do Dashboard...'
          : 'Buscar Nome, Telefone, E-mail, CPF ou ID...';

  const tabs = [
    [
      'dashboard',
      'Dashboard',
      'Painel',
      LayoutDashboard,
      dailyAlerts.dueFollowupsCount + dailyAlerts.uncontactedBuyersCount,
      'warning',
      false,
    ],
    ['network', `Rede (${networkCount})`, 'Rede', Network, 0, 'neutral', false],
    ['payouts', 'Pagamentos', 'Pix', Wallet, dailyAlerts.totalUrgentPayouts, 'error', false],
    ['campaigns', 'Campanhas / Lotes', 'Lotes', Megaphone, 0, 'neutral', false],
    ['settings', 'Ajustes', 'Ajustes', Settings, 0, 'neutral', false],
    ['help', 'Ajuda & Treinamento', 'Ajuda', HelpCircle, 0, 'neutral', true],
  ] as const;

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[var(--color-surface)]">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="hidden sm:inline-flex">
            <BrandLogo variant="wordmark" tenantName={tenantName} heightClass="h-7" priority />
          </span>
          <span className="inline-flex sm:hidden">
            <BrandLogo variant="icon" tenantName={tenantName} heightClass="h-8" priority />
          </span>
          <Badge tone="primary">Painel</Badge>
        </div>

        <div className="order-3 sm:order-2 w-full sm:w-auto sm:flex-1 sm:max-w-md relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
          <input
            type="search"
            aria-label="Pesquisar na aba atual"
            placeholder={placeholder}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="min-h-[44px] w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] pl-9 pr-3 text-sm text-[var(--color-text)]"
          />
        </div>

        <div className="order-2 sm:order-3 flex items-center gap-2">
          <Button variant="primary" onClick={onNewPerson}>
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Novo Cadastro</span>
          </Button>
          <Button variant="secondary" onClick={onOpenMyLink}>
            <Link2 className="h-4 w-4" />
            <span className="hidden sm:inline">Meu Link</span>
          </Button>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label="Alternar tema claro ou escuro"
            className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={onLogout}
            aria-label="Sair do painel"
            className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>

      <nav
        aria-label="Navegação do painel"
        className="mx-auto max-w-6xl grid grid-cols-6 sm:flex sm:items-center gap-0.5 sm:gap-1 px-1.5 sm:px-4"
      >
        {tabs.map(([tabKey, label, shortLabel, Icon, alertCount, tone, iconOnlyDesktop]) => (
          <button
            key={tabKey}
            type="button"
            onClick={() => onTabChange(tabKey)}
            aria-label={label}
            title={label}
            className={`relative inline-flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-2 min-h-[48px] sm:min-h-[44px] border-b-2 px-1 ${
              iconOnlyDesktop ? 'sm:px-3 sm:ml-auto' : 'sm:px-4'
            } text-[10px] sm:text-sm font-medium cursor-pointer transition-colors ${
              activeTab === tabKey
                ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="sm:hidden leading-none truncate max-w-full">{shortLabel}</span>
            {!iconOnlyDesktop && <span className="hidden sm:inline">{label}</span>}
            {alertCount > 0 && (
              <>
                <span
                  className={`sm:hidden absolute top-1 right-1.5 min-w-[16px] h-4 rounded-full px-1 text-[9px] font-bold flex items-center justify-center ${
                    tone === 'error'
                      ? 'bg-[var(--color-error)] text-white'
                      : 'bg-[var(--color-warning)] text-white'
                  }`}
                >
                  {alertCount}
                </span>
                <span className="hidden sm:inline-flex">
                  <Badge tone={tone === 'error' ? 'error' : 'warning'}>{alertCount}</Badge>
                </span>
              </>
            )}
          </button>
        ))}
      </nav>
    </header>
  );
}
