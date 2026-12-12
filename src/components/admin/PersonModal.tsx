'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, Trash2 } from 'lucide-react';
import { Button, Card } from '@/components/ui/Primitives';
import { Modal } from '@/components/ui/Modal';
import { ShareLinkPanel } from '@/components/ui/ShareLinkPanel';
import { PersonSalesTab } from '@/components/admin/PersonSalesTab';
import { PersonAddressFields } from '@/components/admin/PersonAddressFields';
import { PersonFunnelSection } from '@/components/admin/PersonFunnelSection';
import { PersonIdentityFields } from '@/components/admin/PersonIdentityFields';
import { PersonMissingDataBar } from '@/components/admin/PersonMissingDataBar';
import { resolveActiveObjectives, SUGGESTED_TAGS } from '@/lib/constants';
import { resolveActiveThemes } from '@/lib/referralThemes';
import {
  formatCpf,
  formatDateTimeBr,
  formatPhone,
  isValidBrazilianPhone,
  isValidCep,
  isValidCpf,
  isValidEmail,
  isValidPin,
} from '@/lib/masks';
import type {
  BonusInstallmentRecord,
  FunnelStage,
  PersonAddress,
  PersonIntent,
  PersonRecord,
  SaleRecord,
  TenantRecord,
} from '@/types/domain';

interface PersonModalProps {
  open: boolean;
  person: PersonRecord | null;
  level: number;
  allPeople: PersonRecord[];
  sales: SaleRecord[];
  installments: BonusInstallmentRecord[];
  tenant: TenantRecord;
  onClose: () => void;
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

type ModalTab = 'profile' | 'sales' | 'share';

/** Create / Edit participant modal with Ficha, 1:N Sales & Bonuses, and Share Link tabs. */
export function PersonModal({
  open,
  person,
  level,
  allPeople,
  sales,
  installments,
  tenant,
  onClose,
  onRefresh,
  onToast,
}: PersonModalProps) {
  const isEditing = Boolean(person);
  const [tab, setTab] = useState<ModalTab>('profile');

  const [identity, setIdentity] = useState({
    fullName: '',
    phone: '',
    email: '',
    cpf: '',
    pixKey: '',
    pin: '',
    parentId: '',
    roleName: tenant.settings.roles[0] || 'Indicador',
  });
  const [funnel, setFunnel] = useState({
    intent: 'referrer' as PersonIntent,
    interestGoal: '',
    creditRange: '',
    funnelStage: 'new' as FunnelStage,
    contacted: false,
    nextFollowup: '',
    lossReason: '',
    tags: [] as string[],
    isPromoted: false,
    notes: '',
  });
  const [address, setAddress] = useState<PersonAddress>({});
  const [customData, setCustomData] = useState<Record<string, string | boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setTab('profile');
    setErrors({});
    setSubmitError('');

    if (person) {
      const hasRealPhone = Boolean(person.phone && !person.phone.startsWith('00000'));
      setIdentity({
        fullName: person.full_name,
        phone: hasRealPhone ? formatPhone(person.phone) : '',
        email: person.email ?? '',
        cpf: person.cpf ? formatCpf(person.cpf) : '',
        pixKey: person.pix_key ?? '',
        pin: '',
        parentId: person.parent_id ?? '',
        roleName: person.role_name,
      });
      setFunnel({
        intent: person.intent,
        interestGoal: person.interest_goal ?? '',
        creditRange: person.credit_range ?? '',
        funnelStage: person.funnel_stage,
        contacted: person.contacted,
        nextFollowup: person.next_followup_at ?? '',
        lossReason: person.loss_reason ?? '',
        tags: person.tags ?? [],
        isPromoted: person.is_promoted_consultant,
        notes: person.notes ?? '',
      });
      setAddress(person.address ?? {});
      setCustomData(person.custom_data ?? {});
    } else {
      setIdentity({
        fullName: '',
        phone: '',
        email: '',
        cpf: '',
        pixKey: '',
        pin: '',
        parentId: tenant.root_person_id ?? '',
        roleName: tenant.settings.roles[0] || 'Indicador',
      });
      setFunnel({
        intent: 'referrer',
        interestGoal: '',
        creditRange: '',
        funnelStage: 'new',
        contacted: false,
        nextFollowup: '',
        lossReason: '',
        tags: [],
        isPromoted: false,
        notes: '',
      });
      setAddress({});
      setCustomData({});
    }
  }, [open, person, tenant]);

  function validateForm(): boolean {
    const next: Record<string, string> = {};
    if (identity.fullName.trim().length < 2) next.fullName = 'Informe o nome completo.';
    if (
      (!person?.is_root && !isValidBrazilianPhone(identity.phone)) ||
      (person?.is_root && identity.phone.trim() && !isValidBrazilianPhone(identity.phone))
    ) {
      next.phone = 'Telefone inválido. Use formato (00) 00000-0000.';
    }
    if (identity.email.trim() && !isValidEmail(identity.email)) next.email = 'E-mail inválido.';
    if (identity.cpf.trim() && !isValidCpf(identity.cpf)) {
      next.cpf = 'CPF inválido (dígitos verificadores incorretos).';
    }
    if (identity.pin.trim() && !isValidPin(identity.pin)) {
      next.pin = 'O PIN deve ter exatamente 4 números.';
    }
    if (address.cep && !isValidCep(address.cep)) next.cep = 'CEP deve ter 8 números.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitError('');
    if (!validateForm()) return;

    setIsSaving(true);
    try {
      const response = await fetch(person ? `/api/v1/people/${person.id}` : '/api/v1/people', {
        method: person ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          parent_id: identity.parentId || null,
          full_name: identity.fullName.trim(),
          ...(person?.is_root && !identity.phone.trim()
            ? {}
            : { phone: identity.phone }),
          email: identity.email.trim() || null,
          cpf: identity.cpf.trim() || null,
          pix_key: identity.pixKey.trim() || null,
          pin: identity.pin.trim() || undefined,
          role_name: identity.roleName,
          intent: funnel.intent,
          interest_goal: funnel.interestGoal || null,
          credit_range: funnel.creditRange || null,
          funnel_stage: funnel.funnelStage,
          contacted: funnel.contacted,
          next_followup_at: funnel.nextFollowup || null,
          loss_reason: funnel.funnelStage === 'cold' ? funnel.lossReason || null : null,
          tags: funnel.tags,
          notes: funnel.notes.trim() || null,
          is_promoted_consultant: funnel.isPromoted,
          address,
          custom_data: customData,
        }),
      });
      const json = await response.json();
      if (!response.ok) {
        setSubmitError(json.error || 'Erro ao salvar cadastro.');
        return;
      }
      await onRefresh();
      onToast(person ? 'Cadastro atualizado.' : 'Novo cadastro criado.');
      onClose();
    } catch {
      setSubmitError('Erro de conexão ao salvar.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDismissDuplicateAlert() {
    if (!person) return;
    await fetch(`/api/v1/people/${person.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clear_duplicate_alert: true }),
    });
    await onRefresh();
    onToast('Alerta de duplicidade resolvido.');
  }

  async function handleArchivePerson() {
    if (!person || !window.confirm(`Arquivar ${person.full_name}?`)) return;
    const response = await fetch(`/api/v1/people/${person.id}`, { method: 'DELETE' });
    const json = await response.json();
    if (!response.ok) {
      setSubmitError(json.error || 'Não foi possível arquivar.');
      return;
    }
    await onRefresh();
    onToast('Cadastro arquivado.');
    onClose();
  }

  const personSales = person ? sales.filter((s) => s.buyer_person_id === person.id) : [];
  const beneficiary =
    person && person.parent_id
      ? allPeople.find((p) => p.id === person.parent_id) ?? null
      : null;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={person ? person.full_name : 'Novo Cadastro'}
      subtitle={
        person
          ? `${person.referral_code} · Nível ${level} · Cadastrado em ${formatDateTimeBr(person.created_at)}`
          : 'Adicione um novo indicador ou lead diretamente na árvore.'
      }
      maxWidthClass="max-w-3xl"
    >
      {isEditing && (
        <div className="mb-4 flex flex-wrap gap-2 border-b border-[var(--color-border)] pb-3">
          {(
            [
              ['profile', 'Ficha & Funil'],
              ['sales', `Vendas & Bônus (${personSales.length})`],
              ['share', 'Link & WhatsApp'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`min-h-[44px] rounded-[var(--radius-md)] px-3.5 text-sm font-medium border cursor-pointer ${
                tab === key
                  ? 'bg-[var(--color-primary)] text-[var(--color-text-inverse)] border-transparent'
                  : 'bg-[var(--color-surface-elevated)] text-[var(--color-text)] border-[var(--color-border)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {tab === 'profile' && (
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {person?.duplicate_alert && (
            <Card className="p-3.5 bg-[var(--color-warning-soft)] border-[var(--color-warning)] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs text-[var(--color-text)]">
                <AlertCircle className="h-4 w-4 text-[var(--color-warning)] shrink-0" />
                <span>
                  Tentativa de recadastro pelo link de{' '}
                  <strong>{person.duplicate_alert.attemptedByName}</strong>. Origem original mantida.
                </span>
              </div>
              <Button variant="secondary" onClick={handleDismissDuplicateAlert}>
                Marcar ciente
              </Button>
            </Card>
          )}

          {person && !person.is_root && (
            <PersonMissingDataBar person={person} referrer={beneficiary} onToast={onToast} />
          )}

          <PersonIdentityFields
            isEditing={isEditing}
            isRoot={Boolean(person?.is_root)}
            currentPersonId={person?.id ?? null}
            allPeople={allPeople}
            roles={tenant.settings.roles}
            values={identity}
            errors={errors}
            onChange={(patch) => setIdentity((prev) => ({ ...prev, ...patch }))}
          />

          <PersonFunnelSection
            isRoot={Boolean(person?.is_root)}
            promotedAt={person?.promoted_at ?? null}
            availableObjectives={resolveActiveObjectives(tenant.settings.creditObjectives)}
            availableTags={tenant.settings.availableTags ?? [...SUGGESTED_TAGS]}
            {...funnel}
            onChange={(patch) => setFunnel((prev) => ({ ...prev, ...patch }))}
          />

          <PersonAddressFields
            address={address}
            cepError={errors.cep}
            onAddressChange={setAddress}
            customFields={tenant.settings.customFields}
            customData={customData}
            onCustomDataChange={setCustomData}
          />

          {submitError && (
            <div
              role="alert"
              className="rounded-[var(--radius-md)] bg-[var(--color-error-soft)] px-4 py-3 text-sm text-[var(--color-error)]"
            >
              {submitError}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            {person && !person.is_root ? (
              <Button variant="danger" onClick={handleArchivePerson}>
                <Trash2 className="h-4 w-4" />
                Arquivar
              </Button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <Button variant="secondary" onClick={onClose}>
                Cancelar
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? 'Salvando...' : 'Salvar alterações'}
              </Button>
            </div>
          </div>
        </form>
      )}

      {tab === 'sales' && person && (
        <PersonSalesTab
          person={person}
          beneficiary={beneficiary}
          sales={personSales}
          installments={installments}
          defaultBonus={tenant.settings.defaultBonus}
          onRefresh={onRefresh}
          onToast={onToast}
        />
      )}

      {tab === 'share' && person && (
        <ShareLinkPanel
          referralCode={person.referral_code}
          ownerName={person.full_name.split(' ')[0] || 'Indicador'}
          tenantName={tenant.name}
          companyName={tenant.settings.companyName}
          themes={resolveActiveThemes(
            tenant.settings.referralThemes,
            tenant.settings.businessPreset ?? 'consorcio',
          )}
          templates={tenant.settings.whatsappTemplates}
          targetPhone={person.is_root ? undefined : person.phone}
        />
      )}
    </Modal>
  );
}
