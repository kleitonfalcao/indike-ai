'use client';

import {
  CheckCircle2,
  Circle,
  ExternalLink,
  MailCheck,
  MapPin,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Badge, Button } from '@/components/ui/Primitives';
import {
  formatCep,
  formatCurrency,
  formatDateBr,
  formatDateTimeBr,
  formatPhone,
} from '@/lib/masks';
import { buildWhatsappShareUrl } from '@/lib/tree';
import type { AdminTenantOverview } from '@/types/domain';

interface SuperAdminDetailModalProps {
  tenant: AdminTenantOverview | null;
  onClose: () => void;
  onEdit: (tenant: AdminTenantOverview) => void;
}

function daysSince(iso: string | null): string {
  if (!iso) return 'Nunca entrou';
  const diff = Math.floor((Date.now() - Date.parse(iso)) / 86400_000);
  if (diff <= 0) return 'Hoje';
  if (diff === 1) return 'Há 1 dia';
  return `Há ${diff} dias`;
}

/** LGPD-compliant subscriber X-Ray modal showing consultant profile + anonymized usage metrics only. */
export function SuperAdminDetailModal({
  tenant,
  onClose,
  onEdit,
}: SuperAdminDetailModalProps) {
  if (!tenant) return null;

  const addr = tenant.owner_address;
  const fullAddress = [
    addr?.street ? `${addr.street}${addr.number ? `, ${addr.number}` : ''}` : '',
    addr?.neighborhood || '',
    tenant.owner_city && tenant.owner_state ? `${tenant.owner_city} / ${tenant.owner_state}` : '',
    addr?.cep ? `CEP ${formatCep(addr.cep)}` : '',
  ]
    .filter(Boolean)
    .join(' · ');

  const checklist = [
    { label: 'Perfil completo (WhatsApp + Cidade/UF)', done: tenant.profile_complete },
    { label: 'E-mail validado', done: Boolean(tenant.email_confirmed_at) },
    { label: 'Configurou empresa ou operação', done: Boolean(tenant.company_name || tenant.name !== 'Indike') },
    { label: 'Cadastrou 1ª indicação', done: tenant.people_count > 0 },
    { label: 'Registrou 1ª venda', done: tenant.sales_count > 0 },
  ];

  const supportMsg = `Olá ${tenant.owner_name.split(' ')[0]}! Aqui é o suporte do Indike. Tudo bem com sua operação ${tenant.name}?`;

  return (
    <Modal
      open={Boolean(tenant)}
      onClose={onClose}
      title={`Raio-X · ${tenant.owner_name}`}
      subtitle={`${tenant.name} · Código ${tenant.slug}${tenant.root_referral_code ? ` · Link ${tenant.root_referral_code}` : ''}`}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <section className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
              1. Perfil do Consultor
            </h3>
            <div className="flex flex-wrap gap-1.5">
              <Badge tone={tenant.email_confirmed_at ? 'success' : 'warning'}>
                <MailCheck className="h-3 w-3" />
                {tenant.email_confirmed_at ? 'E-mail validado' : 'E-mail pendente'}
              </Badge>
              <Badge tone="neutral">
                {tenant.business_preset === 'custom' ? 'Modo Em Branco' : 'Consórcio'}
              </Badge>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-2 text-xs">
            <p>
              <span className="text-[var(--color-text-muted)]">E-mail:</span>{' '}
              <strong className="text-[var(--color-text)]">{tenant.owner_email}</strong>
            </p>
            <p>
              <span className="text-[var(--color-text-muted)]">Administradora:</span>{' '}
              <strong className="text-[var(--color-text)]">{tenant.company_name || 'Não informada'}</strong>
            </p>
            <p className="flex items-center gap-1.5">
              <Phone className="h-3.5 w-3.5 text-[var(--color-primary)] shrink-0" />
              {tenant.owner_phone ? (
                <strong className="text-[var(--color-text)]">{formatPhone(tenant.owner_phone)}</strong>
              ) : (
                <span className="text-[var(--color-warning)]">WhatsApp ainda não informado</span>
              )}
            </p>
            <p className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-[var(--color-primary)] shrink-0" />
              {fullAddress ? (
                <span className="text-[var(--color-text)]">{fullAddress}</span>
              ) : (
                <span className="text-[var(--color-warning)]">Endereço ainda não informado</span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[var(--color-text-muted)]">
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--color-success)]" />
              LGPD:{' '}
              {tenant.lgpd_accepted_at
                ? `Aceito em ${formatDateTimeBr(tenant.lgpd_accepted_at)} (v${tenant.terms_version ?? '1'})`
                : 'Cadastro anterior ao registro de versão'}
            </span>
            {tenant.owner_phone && (
              <a
                href={buildWhatsappShareUrl(supportMsg, tenant.owner_phone)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-[var(--radius-md)] bg-[var(--color-success-soft)] px-2.5 py-1 text-xs font-medium text-[var(--color-success)]"
              >
                Chamar no WhatsApp <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </section>

        <section className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
              2. Saúde da Conta & Ativação
            </h3>
            <span className="text-xs text-[var(--color-text-muted)]">
              Último acesso: <strong className="text-[var(--color-text)]">{daysSince(tenant.last_sign_in_at)}</strong>
              {tenant.last_sign_in_at ? ` (${formatDateTimeBr(tenant.last_sign_in_at)})` : ''}
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-1.5 text-xs">
            {checklist.map((step) => (
              <div key={step.label} className="flex items-center gap-2">
                {step.done ? (
                  <CheckCircle2 className="h-4 w-4 text-[var(--color-success)] shrink-0" />
                ) : (
                  <Circle className="h-4 w-4 text-[var(--color-text-muted)] shrink-0" />
                )}
                <span className={step.done ? 'text-[var(--color-text)]' : 'text-[var(--color-text-muted)]'}>
                  {step.label}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
              3. Raio-X Anonimizado da Rede (LGPD)
            </h3>
            <span className="text-[11px] text-[var(--color-text-muted)]">
              Apenas totais agregados — zero dados pessoais de leads
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-elevated)] p-2.5">
              <p className="text-[var(--color-text-muted)]">Rede ativa</p>
              <p className="text-base font-bold">{tenant.people_count}</p>
              <p className="text-[11px] text-[var(--color-text-muted)]">
                +{tenant.people_last_7d} (7d) · +{tenant.people_last_30d} (30d)
              </p>
            </div>
            <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-elevated)] p-2.5">
              <p className="text-[var(--color-text-muted)]">Profundidade</p>
              <p className="text-base font-bold">
                {tenant.max_tree_level > 0 ? `Nível ${tenant.max_tree_level}` : '—'}
              </p>
              <p className="text-[11px] text-[var(--color-text-muted)]">
                Geladeira: {tenant.cold_count} · Formados: {tenant.promoted_count}
              </p>
            </div>
            <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-elevated)] p-2.5">
              <p className="text-[var(--color-text-muted)]">Vendas Totais</p>
              <p className="text-base font-bold">{tenant.sales_count}</p>
              <p className="text-[11px] text-[var(--color-text-muted)]">
                {formatCurrency(tenant.sales_volume)}
              </p>
            </div>
            <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-elevated)] p-2.5">
              <p className="text-[var(--color-text-muted)]">Vendas (30d)</p>
              <p className="text-base font-bold">{tenant.sales_last_30d_count}</p>
              <p className="text-[11px] text-[var(--color-text-muted)]">
                {formatCurrency(tenant.sales_last_30d_volume)}
              </p>
            </div>
          </div>

          {tenant.level_breakdown.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-[var(--color-text-muted)]">Por linha:</span>
              {tenant.level_breakdown.map((lvl) => (
                <Badge key={lvl.level} tone="neutral">
                  N{lvl.level}: {lvl.count}
                </Badge>
              ))}
            </div>
          )}

          <p className="text-[11px] text-[var(--color-text-muted)]">
            Configuração ativa: <strong>{tenant.active_templates_count}</strong> mensagens WhatsApp ·{' '}
            <strong>{tenant.active_themes_count}</strong> temas de link · Conta criada em{' '}
            <strong>{formatDateBr(tenant.created_at)}</strong>.
          </p>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--color-border)]">
          <div className="text-xs text-[var(--color-text-muted)]">
            Vence em <strong className="text-[var(--color-text)]">{formatDateBr(tenant.plan_expires_at)}</strong>
            {tenant.last_payment_at ? ` · Último pagamento ${formatDateBr(tenant.last_payment_at)}` : ''}
          </div>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                onClose();
                onEdit(tenant);
              }}
            >
              Editar assinatura
            </Button>
            <Button variant="primary" onClick={onClose}>
              Fechar
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
