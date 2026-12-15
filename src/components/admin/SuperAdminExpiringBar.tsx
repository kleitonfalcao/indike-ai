'use client';

import { AlertTriangle, ExternalLink, Eye } from 'lucide-react';
import { Card } from '@/components/ui/Primitives';
import { formatDateBr } from '@/lib/masks';
import { buildWhatsappShareUrl } from '@/lib/tree';
import type { AdminTenantOverview } from '@/types/domain';

interface SuperAdminExpiringBarProps {
  tenants: AdminTenantOverview[];
  onInspect: (tenant: AdminTenantOverview) => void;
}

const EXPIRING_WINDOW_DAYS = 15;

/** Highlight bar directly below Super Admin KPIs listing accounts expired or expiring within 15 days. */
export function SuperAdminExpiringBar({
  tenants,
  onInspect,
}: SuperAdminExpiringBarProps) {
  const urgent = tenants
    .filter(
      (t) =>
        t.subscription.status !== 'suspended' &&
        (t.subscription.status === 'expired' || t.subscription.daysRemaining <= EXPIRING_WINDOW_DAYS),
    )
    .sort((a, b) => a.subscription.daysRemaining - b.subscription.daysRemaining);

  if (urgent.length === 0) return null;

  return (
    <Card className="p-3.5 border-[var(--color-warning)] bg-[var(--color-warning-soft)] space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-[var(--color-warning)]">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            {urgent.length} conta(s) vencida(s) ou próxima(s) do vencimento (até {EXPIRING_WINDOW_DAYS} dias)
          </span>
        </div>
        <span className="text-[11px] text-[var(--color-text-muted)]">
          Clique no consultor para ver o Raio-X ou chame direto no WhatsApp
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        {urgent.map((t) => {
          const isExpired = t.subscription.status === 'expired' || t.subscription.daysRemaining <= 0;
          const statusText = isExpired
            ? `Vencida (${formatDateBr(t.plan_expires_at)})`
            : `Vence em ${t.subscription.daysRemaining}d (${formatDateBr(t.plan_expires_at)})`;
          const waMsg = `Olá ${t.owner_name.split(' ')[0]}! Passando para avisar que sua conta ${t.name} no Indike ${
            isExpired
              ? `expirou em ${formatDateBr(t.plan_expires_at)}`
              : `vence em ${t.subscription.daysRemaining} dia(s) (${formatDateBr(t.plan_expires_at)})`
          }. Quer ativar ou renovar o plano anual para continuar usando sem interrupção?`;

          return (
            <div
              key={t.id}
              className="flex flex-wrap items-center justify-between gap-2 w-full sm:w-auto rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 py-1.5 text-xs"
            >
              <button
                type="button"
                onClick={() => onInspect(t)}
                className="inline-flex flex-wrap items-center gap-1.5 text-left cursor-pointer hover:underline"
              >
                <Eye className="h-3.5 w-3.5 text-[var(--color-primary)] shrink-0" />
                <strong className="text-[var(--color-text)]">{t.owner_name}</strong>
                <span className="text-[var(--color-text-muted)]">({t.name})</span>
                <span className={isExpired ? 'font-semibold text-[var(--color-error)]' : 'font-semibold text-[var(--color-warning)]'}>
                  · {statusText}
                </span>
              </button>
              {t.owner_phone && (
                <a
                  href={buildWhatsappShareUrl(waMsg, t.owner_phone)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] bg-[var(--color-success-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-success)]"
                  title="Enviar aviso de renovação no WhatsApp"
                >
                  WhatsApp <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
