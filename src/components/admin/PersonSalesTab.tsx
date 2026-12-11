'use client';

import { useState } from 'react';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import { SaleCreateForm } from '@/components/admin/SaleCreateForm';
import { SALE_STATUS_LABELS } from '@/lib/constants';
import { formatCurrency, formatDateBr } from '@/lib/masks';
import type {
  BonusInstallmentRecord,
  DefaultBonusSettings,
  PersonRecord,
  SaleRecord,
  SaleStatus,
} from '@/types/domain';

interface PersonSalesTabProps {
  person: PersonRecord;
  beneficiary: PersonRecord | null;
  sales: SaleRecord[];
  installments: BonusInstallmentRecord[];
  defaultBonus: DefaultBonusSettings;
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

/** Multi-sale (1:N) & 1x-12x bonus installment manager inside a person's card. */
export function PersonSalesTab({
  person,
  beneficiary,
  sales,
  installments,
  defaultBonus,
  onRefresh,
  onToast,
}: PersonSalesTabProps) {
  const [showForm, setShowForm] = useState(sales.length === 0);

  const isBeneficiaryActive = Boolean(
    beneficiary && !beneficiary.is_root && !beneficiary.is_promoted_consultant,
  );

  async function handleToggleInstallment(inst: BonusInstallmentRecord) {
    const response = await fetch(`/api/v1/installments/${inst.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_paid: !inst.is_paid }),
    });
    if (response.ok) {
      await onRefresh();
      onToast(!inst.is_paid ? 'Parcela marcada como paga.' : 'Parcela reaberta como pendente.');
    }
  }

  async function handleDueDateChange(instId: string, dueDate: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) return;
    const response = await fetch(`/api/v1/installments/${instId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ due_date: dueDate }),
    });
    if (response.ok) {
      await onRefresh();
      onToast('Vencimento atualizado.');
    }
  }

  async function handleSaleStatusChange(saleId: string, status: SaleStatus) {
    const response = await fetch(`/api/v1/sales/${saleId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (response.ok) {
      await onRefresh();
      onToast('Status da cota atualizado.');
    }
  }

  async function handleDeleteSale(saleId: string) {
    if (!window.confirm('Arquivar esta venda e suas parcelas?')) return;
    const response = await fetch(`/api/v1/sales/${saleId}`, { method: 'DELETE' });
    if (response.ok) {
      await onRefresh();
      onToast('Venda arquivada.');
    }
  }

  return (
    <div className="space-y-4">
      <Card className="p-4 bg-[var(--color-surface-elevated)] space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
          Beneficiário direto (Regra 1 para 1)
        </p>
        {isBeneficiaryActive && beneficiary ? (
          <p className="text-sm text-[var(--color-text)]">
            <strong>{beneficiary.full_name}</strong> ({beneficiary.referral_code}) · Pix:{' '}
            <span className="font-mono text-xs">{beneficiary.pix_key || 'não informada'}</span>
          </p>
        ) : (
          <p className="text-sm text-[var(--color-text-muted)]">
            {beneficiary?.is_promoted_consultant && !beneficiary.is_root
              ? `${beneficiary.full_name} foi promovido(a) a Consultor Oficial — novas vendas não geram bônus externo.`
              : 'Indicação direta da Raiz (sem bônus externo a pagar).'}
          </p>
        )}
      </Card>

      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-[var(--color-text)]">
          Vendas / Cartas registradas ({sales.length})
        </h3>
        <Button variant="secondary" onClick={() => setShowForm((v) => !v)}>
          <Plus className="h-4 w-4" />
          {showForm ? 'Ocultar formulário' : 'Nova venda / carta'}
        </Button>
      </div>

      {showForm && (
        <SaleCreateForm
          buyerId={person.id}
          beneficiary={beneficiary}
          defaultBonus={defaultBonus}
          onCreated={async () => {
            setShowForm(false);
            await onRefresh();
            onToast('Venda registrada e parcelas geradas com sucesso.');
          }}
        />
      )}

      <div className="space-y-3">
        {sales.map((sale) => {
          const saleInst = installments
            .filter((i) => i.sale_id === sale.id)
            .sort((a, b) => a.installment_number - b.installment_number);
          const paidCount = saleInst.filter((i) => i.is_paid).length;

          return (
            <Card key={sale.id} className="p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-base font-bold text-[var(--color-text)]">
                      {formatCurrency(Number(sale.credit_value))}
                    </span>
                    <Badge
                      tone={
                        sale.status === 'paid_off'
                          ? 'success'
                          : sale.status === 'cancelled'
                            ? 'error'
                            : sale.status === 'paused'
                              ? 'warning'
                              : 'primary'
                      }
                    >
                      {SALE_STATUS_LABELS[sale.status]}
                    </Badge>
                  </div>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Venda em {formatDateBr(sale.sale_date)} · Bônus total:{' '}
                    <strong>{formatCurrency(Number(sale.bonus_total))}</strong> ({paidCount}/
                    {saleInst.length} pagas)
                  </p>
                  {sale.notes && (
                    <p className="mt-1 text-xs text-[var(--color-text-muted)]">{sale.notes}</p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <select
                    aria-label="Status da venda"
                    value={sale.status}
                    onChange={(e) => handleSaleStatusChange(sale.id, e.target.value as SaleStatus)}
                    className="min-h-[44px] rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-2.5 text-xs"
                  >
                    <option value="active">Ativa</option>
                    <option value="paused">Inadimplente / Pausada</option>
                    <option value="cancelled">Cancelada (estorna pendentes)</option>
                    <option value="paid_off">Quitada</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => handleDeleteSale(sale.id)}
                    aria-label="Arquivar venda"
                    className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] text-[var(--color-error)] hover:bg-[var(--color-error-soft)] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {saleInst.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 border-t border-[var(--color-border)] pt-3">
                  {saleInst.map((inst) => (
                    <div
                      key={inst.id}
                      className={`flex items-center justify-between gap-2 rounded-[var(--radius-md)] border p-2.5 text-xs ${
                        inst.is_cancelled
                          ? 'opacity-50 border-[var(--color-border)] bg-[var(--color-surface-elevated)]'
                          : inst.is_paid
                            ? 'border-[var(--color-success)] bg-[var(--color-success-soft)]'
                            : 'border-[var(--color-border)] bg-[var(--color-surface)]'
                      }`}
                    >
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={inst.is_paid}
                          disabled={inst.is_cancelled}
                          onChange={() => handleToggleInstallment(inst)}
                          className="h-5 w-5 accent-[var(--color-success)]"
                        />
                        <div>
                          <span className="font-semibold text-[var(--color-text)]">
                            {inst.installment_number}/{inst.total_installments} ·{' '}
                            {formatCurrency(Number(inst.amount))}
                          </span>
                          {inst.is_paid && (
                            <span className="ml-1.5 inline-flex items-center gap-0.5 text-[var(--color-success)]">
                              <CheckCircle2 className="h-3 w-3" /> Paga
                            </span>
                          )}
                          {inst.is_cancelled && (
                            <span className="ml-1.5 text-[var(--color-error)]">Cancelada</span>
                          )}
                        </div>
                      </label>
                      <input
                        type="date"
                        aria-label={`Vencimento parcela ${inst.installment_number}`}
                        value={inst.due_date.slice(0, 10)}
                        disabled={inst.is_cancelled}
                        onChange={(e) => handleDueDateChange(inst.id, e.target.value)}
                        className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-surface)] px-1.5 py-1 text-xs"
                      />
                    </div>
                  ))}
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
