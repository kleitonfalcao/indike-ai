'use client';

import { AlertTriangle, ExternalLink, Lock, LogOut } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { formatDateBr, formatPhone } from '@/lib/masks';
import { buildWhatsappShareUrl } from '@/lib/tree';
import type { SubscriptionSummary, TenantRecord } from '@/types/domain';

function buildRenewalWhatsappUrl(tenant: TenantRecord): string | null {
  const phone = process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP?.trim();
  if (!phone) return null;
  const lines = [
    'Olá! Gostaria de ativar ou renovar o *Plano Anual do Indike*.',
    '',
    `• *Nome:* ${tenant.ownerName || 'Não informado'}`,
    `• *E-mail de acesso:* ${tenant.ownerEmail || 'Não informado'}`,
    `• *Telefone:* ${tenant.ownerPhone ? formatPhone(tenant.ownerPhone) : 'Não informado'}`,
    `• *Operação:* ${tenant.name}`,
    `• *Código da conta:* ${tenant.slug}`,
  ];
  return buildWhatsappShareUrl(lines.join('\n'), phone);
}

interface SubscriptionBannerProps {
  tenant: TenantRecord;
  subscription: SubscriptionSummary;
}

/** Subtle top warning banner when consultant is in trial/degustação or within 15 days of expiration. */
export function SubscriptionBanner({ tenant, subscription }: SubscriptionBannerProps) {
  if (tenant.isSuperAdmin || subscription.isBlocked) return null;
  if (subscription.status !== 'trial' && !subscription.isExpiringSoon) return null;

  const waUrl = buildRenewalWhatsappUrl(tenant);
  const label =
    subscription.status === 'trial'
      ? `Período de degustação / trial: restam ${subscription.daysRemaining} dia(s) (vence em ${formatDateBr(subscription.expiresAt)}).`
      : `Seu plano anual vence em ${subscription.daysRemaining} dia(s) (${formatDateBr(subscription.expiresAt)}).`;

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--color-warning)] bg-[var(--color-warning-soft)] px-4 py-3 text-sm">
      <div className="flex items-center gap-2 text-[var(--color-text)]">
        <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--color-warning)]" />
        <span>{label}</span>
      </div>
      {waUrl && (
        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-3.5 text-xs font-medium text-[var(--color-text-inverse)] hover:bg-[var(--color-primary-hover)]"
        >
          Ativar / Renovar Plano Anual
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}
    </div>
  );
}

interface SubscriptionLockScreenProps {
  tenant: TenantRecord;
  subscription: SubscriptionSummary;
  onLogout: () => void;
}

/** Clean renewal wall shown when a consultant's plan is expired or suspended. */
export function SubscriptionLockScreen({
  tenant,
  subscription,
  onLogout,
}: SubscriptionLockScreenProps) {
  const waUrl = buildRenewalWhatsappUrl(tenant);
  const isSuspended = subscription.status === 'suspended';

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--color-bg)] px-4 py-8">
      <Card className="max-w-lg w-full p-6 sm:p-8 space-y-5">
        <div className="flex items-center justify-between gap-3">
          <BrandLogo variant="wordmark" tenantName={tenant.name} heightClass="h-8" priority />
          <Badge tone={isSuspended ? 'error' : 'warning'}>
            {isSuspended ? 'Acesso suspenso' : 'Plano expirado'}
          </Badge>
        </div>

        <div className="space-y-2">
          <div className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-warning-soft)] text-[var(--color-warning)]">
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-bold text-[var(--color-text)]">
            {isSuspended
              ? 'Seu acesso ao painel está temporariamente suspenso'
              : 'Seu período de acesso no Indike venceu'}
          </h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            Vencimento registrado em <strong>{formatDateBr(subscription.expiresAt)}</strong>. Seus
            dados, sua árvore e novos cadastros recebidos pelo seu link continuam preservados —
            basta ativar ou renovar o <strong>Plano Anual</strong> para liberar o painel na hora.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 pt-2">
          {waUrl ? (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-3 text-sm font-medium text-[var(--color-text-inverse)] hover:bg-[var(--color-primary-hover)]"
            >
              Renovar Plano Anual pelo WhatsApp
              <ExternalLink className="h-4 w-4" />
            </a>
          ) : (
            <p className="rounded-[var(--radius-md)] bg-[var(--color-surface-elevated)] p-3 text-xs text-[var(--color-text-muted)]">
              Entre em contato com o administrador do Indike para renovar seu plano anual.
            </p>
          )}
          <Button variant="secondary" fullWidth onClick={onLogout}>
            <LogOut className="h-4 w-4" />
            Sair da conta
          </Button>
        </div>
      </Card>
    </main>
  );
}
