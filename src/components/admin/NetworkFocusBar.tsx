'use client';

import { ArrowLeft, ChevronRight, GitFork } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import type { PersonRecord } from '@/types/domain';

interface NetworkFocusBarProps {
  focusPerson: PersonRecord;
  focusGlobalLevel: number;
  descendantsCount: number;
  trail: PersonRecord[];
  onSelectPerson: (personId: string | null) => void;
}

/** Active sub-tree focus banner with clickable breadcrumb trail and return-to-root button. */
export function NetworkFocusBar({
  focusPerson,
  focusGlobalLevel,
  descendantsCount,
  trail,
  onSelectPerson,
}: NetworkFocusBarProps) {
  return (
    <Card className="p-3.5 border-[var(--color-primary)] bg-[var(--color-primary-soft)] flex flex-wrap items-center justify-between gap-3">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-1 text-xs text-[var(--color-text-muted)]">
          <button
            type="button"
            onClick={() => onSelectPerson(null)}
            className="font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
          >
            Minha Raiz
          </button>
          {trail
            .filter((node) => !node.is_root)
            .map((node) => (
              <span key={node.id} className="inline-flex items-center gap-1">
                <ChevronRight className="h-3.5 w-3.5" />
                {node.id === focusPerson.id ? (
                  <strong className="text-[var(--color-text)]">{node.full_name}</strong>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSelectPerson(node.id)}
                    className="font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
                  >
                    {node.full_name}
                  </button>
                )}
              </span>
            ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--color-text)]">
            <GitFork className="h-4 w-4 text-[var(--color-primary)]" />
            Linha de {focusPerson.full_name}
          </span>
          <Badge tone="primary">+{descendantsCount} na rede</Badge>
          <span className="text-xs text-[var(--color-text-muted)]">
            Linha 1 aqui = Nível {focusGlobalLevel + 1} geral · Todos os filtros aplicados a esta
            linha
          </span>
        </div>
      </div>

      <Button type="button" variant="secondary" onClick={() => onSelectPerson(null)}>
        <ArrowLeft className="h-4 w-4" />
        Voltar para minha raiz
      </Button>
    </Card>
  );
}
