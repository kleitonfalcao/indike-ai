'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Primitives';
import { Modal } from '@/components/ui/Modal';
import type { AdminTenantOverview, PlanStatus } from '@/types/domain';

interface SuperAdminEditModalProps {
  tenant: AdminTenantOverview | null;
  isBusy: boolean;
  onClose: () => void;
  onSave: (payload: {
    plan_status: PlanStatus;
    plan_expires_at: string;
    billing_notes: string;
  }) => Promise<void>;
}

/** Modal to customize a consultant's subscription status, expiration date, and billing notes. */
export function SuperAdminEditModal({
  tenant,
  isBusy,
  onClose,
  onSave,
}: SuperAdminEditModalProps) {
  const [status, setStatus] = useState<PlanStatus>('active');
  const [expiryDate, setExpiryDate] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!tenant) return;
    setStatus(tenant.subscription.status);
    setExpiryDate(tenant.plan_expires_at.slice(0, 10));
    setNotes(tenant.billing_notes ?? '');
  }, [tenant]);

  return (
    <Modal
      open={Boolean(tenant)}
      onClose={onClose}
      title={tenant ? `Editar assinatura — ${tenant.name}` : 'Editar assinatura'}
      subtitle={tenant?.owner_email}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="admin-status" className="text-sm font-medium">
              Status do plano
            </label>
            <select
              id="admin-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as PlanStatus)}
              className="min-h-[44px] rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm"
            >
              <option value="active">Ativo (Anual)</option>
              <option value="trial">Trial (Teste)</option>
              <option value="expired">Expirado</option>
              <option value="suspended">Suspenso</option>
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="admin-expiry" className="text-sm font-medium">
              Válido até
            </label>
            <input
              id="admin-expiry"
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="min-h-[44px] rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="admin-notes" className="text-sm font-medium">
            Anotação de pagamento (Pix, valor, data)
          </label>
          <textarea
            id="admin-notes"
            rows={3}
            placeholder="Ex.: Pix R$ 297 recebido em 11/12/2026 — Plano Anual"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] p-3 text-sm"
          />
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            disabled={isBusy}
            onClick={() =>
              onSave({
                plan_status: status,
                plan_expires_at: expiryDate,
                billing_notes: notes,
              })
            }
          >
            Salvar alterações
          </Button>
        </div>
      </div>
    </Modal>
  );
}
