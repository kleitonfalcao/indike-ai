'use client';

import {
  CalendarPlus,
  CheckCircle2,
  Clock,
  Eye,
  MapPin,
  PauseCircle,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import { formatCurrency, formatDateBr, formatPhone } from '@/lib/masks';
import type { AdminTenantOverview, PlanStatus } from '@/types/domain';

const STATUS_BADGE: Record<
  PlanStatus,
  { label: string; tone: 'success' | 'primary' | 'warning' | 'error' }
> = {
  active: { label: 'Ativo (Anual)', tone: 'success' },
  trial: { label: 'Trial', tone: 'primary' },
  expired: { label: 'Expirado', tone: 'warning' },
  suspended: { label: 'Suspenso', tone: 'error' },
};

interface SuperAdminTenantCardProps {
  item: AdminTenantOverview;
  isBusy: boolean;
  onInspect: (tenant: AdminTenantOverview) => void;
  onEdit: (tenant: AdminTenantOverview) => void;
  onQuickAction: (
    tenant: AdminTenantOverview,
    action: 'activate_year' | 'extend_trial_7d' | 'extend_trial_30d' | 'suspend',
    successMessage: string,
  ) => void;
}

/** Single consultant row card inside Super Admin console with click-to-inspect X-Ray and quick actions. */
export function SuperAdminTenantCard({
  item,
  isBusy,
  onInspect,
  onEdit,
  onQuickAction,
}: SuperAdminTenantCardProps) {
  const badge = STATUS_BADGE[item.subscription.status];

  return (
    <Card className="w-full min-w-0 overflow-hidden px-4 py-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
      <button
        type="button"
        onClick={() => onInspect(item)}
        className="w-full min-w-0 flex-1 space-y-1.5 text-left cursor-pointer group"
        title="Clique para abrir o Raio-X completo do consultor"
      >
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <span className="text-sm font-semibold text-[var(--color-text)] group-hover:text-[var(--color-primary)] break-words">
            {item.name}
          </span>
          <Badge tone={badge.tone}>{badge.label}</Badge>
          {item.subscription.daysRemaining > 0 && (
            <Badge tone="neutral">
              <Clock className="h-3 w-3" /> {item.subscription.daysRemaining}d
            </Badge>
          )}
          {item.owner_city && item.owner_state && (
            <Badge tone="neutral">
              <MapPin className="h-3 w-3" /> {item.owner_city}/{item.owner_state}
            </Badge>
          )}
          <code className="text-[11px] font-mono text-[var(--color-text-muted)] break-all">
            {item.slug}
          </code>
          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--color-primary)] opacity-85 group-hover:opacity-100">
            <Eye className="h-3 w-3" /> Raio-X
          </span>
        </div>
        <p className="text-xs leading-relaxed text-[var(--color-text-muted)] break-words lg:truncate">
          <strong className="text-[var(--color-text)]">{item.owner_name}</strong> ·{' '}
          {item.owner_email}
          {item.owner_phone ? ` · ${formatPhone(item.owner_phone)}` : ''} · Vence{' '}
          <strong className="text-[var(--color-text)]">
            {formatDateBr(item.plan_expires_at)}
          </strong>
          {item.last_payment_at ? ` · Pago ${formatDateBr(item.last_payment_at)}` : ''}
          {' · '}Rede: <strong>{item.people_count}</strong> · Vendas:{' '}
          <strong>{item.sales_count}</strong> ({formatCurrency(item.sales_volume)})
        </p>
        {item.billing_notes && (
          <p className="text-xs text-[var(--color-primary)] break-words lg:truncate">
            Obs.: {item.billing_notes}
          </p>
        )}
      </button>

      <div className="grid grid-cols-3 sm:flex sm:flex-wrap lg:flex-nowrap items-center gap-1.5 w-full lg:w-auto shrink-0">
        <Button
          variant="primary"
          className="px-2.5 sm:px-3 text-xs whitespace-nowrap"
          disabled={isBusy}
          title="Ativar ou renovar plano anual (+365 dias)"
          onClick={() =>
            onQuickAction(
              item,
              'activate_year',
              `Plano anual (+365 dias) ativado para ${item.name}.`,
            )
          }
        >
          <CheckCircle2 className="h-3.5 w-3.5" />
          +1 Ano
        </Button>
        <Button
          variant="secondary"
          className="px-2.5 sm:px-3 text-xs whitespace-nowrap"
          disabled={isBusy}
          title="Adicionar 30 dias de degustação"
          onClick={() =>
            onQuickAction(
              item,
              'extend_trial_30d',
              `+30 dias de degustação liberados para ${item.name}.`,
            )
          }
        >
          <CalendarPlus className="h-3.5 w-3.5" />
          +30d
        </Button>
        <Button
          variant="secondary"
          className="px-2.5 sm:px-3 text-xs whitespace-nowrap"
          disabled={isBusy}
          title="Adicionar 7 dias de teste"
          onClick={() =>
            onQuickAction(
              item,
              'extend_trial_7d',
              `+7 dias de teste adicionados para ${item.name}.`,
            )
          }
        >
          +7d
        </Button>
        <Button
          variant="secondary"
          className={`px-2.5 sm:px-3 text-xs whitespace-nowrap ${
            item.subscription.status === 'suspended' ? 'col-span-3 sm:col-span-1' : ''
          }`}
          disabled={isBusy}
          onClick={() => onEdit(item)}
        >
          Editar
        </Button>
        {item.subscription.status !== 'suspended' && (
          <Button
            variant="danger"
            className="col-span-2 sm:col-span-1 px-2.5 sm:px-3 text-xs whitespace-nowrap"
            disabled={isBusy}
            onClick={() =>
              onQuickAction(item, 'suspend', `Acesso de ${item.name} suspenso.`)
            }
          >
            <PauseCircle className="h-3.5 w-3.5" />
            Suspender
          </Button>
        )}
      </div>
    </Card>
  );
}
