'use client';

import { useCallback, useEffect, useState } from 'react';
import { ArchiveRestore, RotateCcw } from 'lucide-react';
import { Button, Card, EmptyState } from '@/components/ui/Primitives';
import { Modal } from '@/components/ui/Modal';
import { formatDateTimeBr, formatPhone } from '@/lib/masks';

interface ArchivedPersonItem {
  id: string;
  referral_code: string;
  full_name: string;
  phone: string;
  role_name: string;
  deleted_at: string;
}

interface ArchivedPeopleModalProps {
  open: boolean;
  onClose: () => void;
  onRestored: () => Promise<void>;
  onToast: (message: string) => void;
}

/** Lists soft-deleted (archived) participants and restores them with 1 click. */
export function ArchivedPeopleModal({
  open,
  onClose,
  onRestored,
  onToast,
}: ArchivedPeopleModalProps) {
  const [items, setItems] = useState<ArchivedPersonItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');

  const loadArchived = useCallback(async () => {
    setIsLoading(true);
    setError('');
    try {
      const response = await fetch('/api/v1/people?archived=true&limit=200');
      const json = await response.json();
      if (!response.ok) {
        setError(json.error || 'Erro ao carregar arquivados.');
        return;
      }
      setItems((json.data?.items ?? []) as ArchivedPersonItem[]);
    } catch {
      setError('Falha de conexão ao buscar arquivados.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) loadArchived();
  }, [open, loadArchived]);

  async function handleRestore(person: ArchivedPersonItem) {
    setBusyId(person.id);
    setError('');
    try {
      const response = await fetch(`/api/v1/people/${person.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ restore: true }),
      });
      const json = await response.json();
      if (!response.ok) {
        setError(json.error || 'Não foi possível restaurar.');
        return;
      }
      await loadArchived();
      await onRestored();
      onToast(`${person.full_name} foi restaurado(a) para sua rede.`);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Pessoas Arquivadas"
      subtitle="Cadastros arquivados permanecem preservados no banco e podem ser restaurados a qualquer momento."
    >
      <div className="space-y-3">
        {error && (
          <div
            role="alert"
            className="rounded-[var(--radius-md)] bg-[var(--color-error-soft)] px-4 py-3 text-sm text-[var(--color-error)]"
          >
            {error}
          </div>
        )}

        {isLoading ? (
          <p className="py-6 text-center text-sm text-[var(--color-text-muted)]">
            Carregando arquivados...
          </p>
        ) : items.length === 0 ? (
          <EmptyState
            icon={<ArchiveRestore className="h-5 w-5" />}
            title="Nenhuma pessoa arquivada"
            description="Quando você arquivar algum cadastro, ele aparecerá aqui para consulta ou restauração."
          />
        ) : (
          <div className="space-y-2.5">
            {items.map((person) => (
              <Card
                key={person.id}
                className="p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <div>
                  <p className="text-sm font-semibold text-[var(--color-text)]">
                    {person.full_name}
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {formatPhone(person.phone)} · {person.referral_code} · Arquivado em{' '}
                    {formatDateTimeBr(person.deleted_at)}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  disabled={busyId === person.id}
                  onClick={() => handleRestore(person)}
                >
                  <RotateCcw className="h-4 w-4" />
                  {busyId === person.id ? 'Restaurando...' : 'Desarquivar'}
                </Button>
              </Card>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
