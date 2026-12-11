'use client';

import { useState } from 'react';
import { BookOpen, HelpCircle } from 'lucide-react';
import { HelpGuideModal } from '@/components/ui/HelpGuideModal';

interface AdminFooterProps {
  tenantName: string;
}

/** Clean dashboard footer with quick links to "Como funciona" and the System Feature Map guide. */
export function AdminFooter({ tenantName }: AdminFooterProps) {
  const [modalMode, setModalMode] = useState<'overview' | 'guide' | null>(null);

  return (
    <>
      <footer className="mt-10 border-t border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 text-xs text-[var(--color-text-muted)]">
          <span>{tenantName} · Gestão de Indicações e Prospecção Contínua</span>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => setModalMode('overview')}
              className="inline-flex min-h-[40px] items-center gap-1.5 font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
            >
              <HelpCircle className="h-4 w-4" />
              Como funciona o Indike
            </button>
            <button
              type="button"
              onClick={() => setModalMode('guide')}
              className="inline-flex min-h-[40px] items-center gap-1.5 font-medium text-[var(--color-text)] hover:underline cursor-pointer"
            >
              <BookOpen className="h-4 w-4" />
              Guia do Sistema (Mapa de Funcionalidades)
            </button>
          </div>
        </div>
      </footer>

      <HelpGuideModal
        open={modalMode !== null}
        initialMode={modalMode ?? 'overview'}
        onClose={() => setModalMode(null)}
      />
    </>
  );
}
