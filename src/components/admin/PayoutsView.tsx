'use client';

import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Search,
  Wallet,
} from 'lucide-react';
import { Badge, Button, Card, EmptyState } from '@/components/ui/Primitives';
import { formatCurrency, formatDateBr } from '@/lib/masks';
import { roundMoney } from '@/lib/bonus';
import type {
  BonusInstallmentRecord,
  PersonRecord,
  SaleRecord,
} from '@/types/domain';

type PayoutFilter = 'pending' | 'due_now' | 'paid' | 'all';

interface PayoutsViewProps {
  people: PersonRecord[];
  sales: SaleRecord[];
  installments: BonusInstallmentRecord[];
  globalSearchQuery?: string;
  onOpenPerson: (person: PersonRecord) => void;
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

/** Chronological bonus payouts queue ordered by due date with 1-click Copy Pix & Mark Paid. */
export function PayoutsView({
  people,
  sales,
  installments,
  globalSearchQuery = '',
  onOpenPerson,
  onRefresh,
  onToast,
}: PayoutsViewProps) {
  const [filter, setFilter] = useState<PayoutFilter>('pending');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const todayIso = new Date().toISOString().slice(0, 10);
  const currentMonthPrefix = todayIso.slice(0, 7);

  const personById = useMemo(() => new Map(people.map((p) => [p.id, p])), [people]);
  const saleById = useMemo(() => new Map(sales.map((s) => [s.id, s])), [sales]);

  const enrichedRows = useMemo(() => {
    return installments
      .filter((inst) => !inst.is_cancelled)
      .map((inst) => {
        const sale = saleById.get(inst.sale_id);
        const buyer = sale ? personById.get(sale.buyer_person_id) : undefined;
        const beneficiary = inst.beneficiary_person_id
          ? personById.get(inst.beneficiary_person_id)
          : undefined;
        const dueIso = inst.due_date.slice(0, 10);
        const isOverdue = !inst.is_paid && dueIso < todayIso;
        const isDueToday = !inst.is_paid && dueIso === todayIso;
        const isDueThisMonth = !inst.is_paid && dueIso.slice(0, 7) <= currentMonthPrefix;
        return { inst, sale, buyer, beneficiary, dueIso, isOverdue, isDueToday, isDueThisMonth };
      })
      .sort((a, b) => a.dueIso.localeCompare(b.dueIso));
  }, [installments, saleById, personById, todayIso, currentMonthPrefix]);

  const totals = useMemo(() => {
    let overdue = 0;
    let thisMonth = 0;
    let pending = 0;
    let paid = 0;
    for (const row of enrichedRows) {
      const amt = Number(row.inst.amount) || 0;
      if (row.inst.is_paid) {
        paid += amt;
      } else {
        pending += amt;
        if (row.isOverdue) overdue += amt;
        if (row.dueIso.slice(0, 7) === currentMonthPrefix) thisMonth += amt;
      }
    }
    return {
      overdue: roundMoney(overdue),
      thisMonth: roundMoney(thisMonth),
      pending: roundMoney(pending),
      paid: roundMoney(paid),
    };
  }, [enrichedRows, currentMonthPrefix]);

  const filtered = useMemo(() => {
    const q = (search.trim() || globalSearchQuery.trim()).toLowerCase();
    return enrichedRows.filter((row) => {
      if (filter === 'pending' && row.inst.is_paid) return false;
      if (filter === 'due_now' && !row.isDueThisMonth) return false;
      if (filter === 'paid' && !row.inst.is_paid) return false;
      if (!q) return true;
      return (
        (row.beneficiary?.full_name ?? '').toLowerCase().includes(q) ||
        (row.buyer?.full_name ?? '').toLowerCase().includes(q) ||
        (row.beneficiary?.pix_key ?? '').toLowerCase().includes(q)
      );
    });
  }, [enrichedRows, filter, search, globalSearchQuery]);

  async function handleTogglePaid(inst: BonusInstallmentRecord) {
    setBusyId(inst.id);
    try {
      const response = await fetch(`/api/v1/installments/${inst.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_paid: !inst.is_paid }),
      });
      if (!response.ok) {
        onToast('Erro ao atualizar pagamento da parcela.');
        return;
      }
      await onRefresh();
      onToast(!inst.is_paid ? 'Pagamento confirmado com sucesso!' : 'Parcela reaberta como pendente.');
    } finally {
      setBusyId(null);
    }
  }

  async function copyPix(id: string, pixKey: string) {
    try {
      await navigator.clipboard.writeText(pixKey);
      setCopiedId(id);
      onToast('Chave Pix copiada.');
      window.setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 1800);
    } catch {
      onToast('Não foi possível copiar o Pix.');
    }
  }

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-4">
          <p className="text-xs text-[var(--color-text-muted)]">Atrasados</p>
          <p className="mt-1 text-xl font-bold text-[var(--color-error)]">
            {formatCurrency(totals.overdue)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[var(--color-text-muted)]">Vence este Mês</p>
          <p className="mt-1 text-xl font-bold text-[var(--color-warning)]">
            {formatCurrency(totals.thisMonth)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[var(--color-text-muted)]">Total a Pagar</p>
          <p className="mt-1 text-xl font-bold text-[var(--color-primary)]">
            {formatCurrency(totals.pending)}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-[var(--color-text-muted)]">Total Já Pago</p>
          <p className="mt-1 text-xl font-bold text-[var(--color-success)]">
            {formatCurrency(totals.paid)}
          </p>
        </Card>
      </section>

      <Card className="p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-1.5 sm:gap-2">
          {(
            [
              ['pending', 'A Pagar (Por Data)', 'A Pagar'],
              ['due_now', 'Atrasados + Este Mês', 'Urgentes / Mês'],
              ['paid', 'Já Pagos', 'Já Pagos'],
              ['all', 'Todos', 'Todos'],
            ] as const
          ).map(([key, label, shortLabel]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`min-h-[40px] sm:min-h-[34px] rounded-[var(--radius-md)] sm:rounded-[var(--radius-full)] px-3 text-xs font-medium border cursor-pointer ${
                filter === key
                  ? 'bg-[var(--color-primary)] text-[var(--color-text-inverse)] border-transparent'
                  : 'bg-[var(--color-surface-elevated)] text-[var(--color-text)] border-[var(--color-border)]'
              }`}
            >
              <span className="sm:hidden">{shortLabel}</span>
              <span className="hidden sm:inline">{label}</span>
            </button>
          ))}
        </div>

        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]" />
          <input
            type="search"
            placeholder="Filtrar indicador, comprador ou Pix..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-h-[44px] w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg)] pl-9 pr-3 text-sm"
          />
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Wallet className="h-5 w-5" />}
          title="Nenhuma parcela neste filtro"
          description="Quando houver vendas com bonificação gerada, as parcelas aparecerão aqui em ordem de vencimento."
        />
      ) : (
        <div className="grid gap-3">
          {filtered.map((row) => (
            <Card
              key={row.inst.id}
              className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                row.inst.is_paid
                  ? 'bg-[var(--color-success-soft)] border-[var(--color-success)]'
                  : row.isOverdue
                    ? 'border-[var(--color-error)]'
                    : ''
              }`}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-[var(--color-text)]">
                    {row.beneficiary?.full_name ?? 'Indicador'}
                  </span>
                  <Badge tone={row.inst.is_paid ? 'success' : 'primary'}>
                    {formatCurrency(Number(row.inst.amount))}
                  </Badge>
                  <Badge tone="neutral">
                    Parcela {row.inst.installment_number}/{row.inst.total_installments}
                  </Badge>
                  {row.isOverdue && (
                    <Badge tone="error">
                      <AlertTriangle className="h-3 w-3" /> Atrasado
                    </Badge>
                  )}
                  {row.isDueToday && (
                    <Badge tone="warning">
                      <Clock className="h-3 w-3" /> Vence hoje
                    </Badge>
                  )}
                  {row.inst.is_paid && (
                    <Badge tone="success">
                      <CheckCircle2 className="h-3 w-3" /> Pago em {formatDateBr(row.inst.paid_at)}
                    </Badge>
                  )}
                </div>

                <p className="text-xs text-[var(--color-text-muted)]">
                  Vencimento: <strong className="text-[var(--color-text)]">{formatDateBr(row.dueIso)}</strong> ·
                  Venda de: {row.buyer?.full_name ?? '—'} · Chave Pix:{' '}
                  <strong className="font-mono text-[var(--color-text)]">
                    {row.beneficiary?.pix_key || 'Não informada'}
                  </strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {row.beneficiary?.pix_key && (
                  <Button
                    variant="secondary"
                    onClick={() => copyPix(row.inst.id, row.beneficiary?.pix_key ?? '')}
                  >
                    {copiedId === row.inst.id ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                    {copiedId === row.inst.id ? 'Copiado' : 'Copiar Pix'}
                  </Button>
                )}

                <Button
                  variant={row.inst.is_paid ? 'secondary' : 'primary'}
                  disabled={busyId === row.inst.id}
                  onClick={() => handleTogglePaid(row.inst)}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {busyId === row.inst.id
                    ? 'Salvando...'
                    : row.inst.is_paid
                      ? 'Desmarcar'
                      : 'Marcar Pago'}
                </Button>

                {row.buyer && (
                  <Button variant="ghost" onClick={() => row.buyer && onOpenPerson(row.buyer)}>
                    Ver ficha
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
