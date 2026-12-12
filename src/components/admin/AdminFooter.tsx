'use client';

import { useState } from 'react';
import Link from 'next/link';
import { BookOpen, HelpCircle } from 'lucide-react';
import { HelpGuideModal } from '@/components/ui/HelpGuideModal';
import { SUPPORT_MAILTO } from '@/lib/constants';

interface AdminFooterProps {
  tenantName: string;
}

/** Dashboard footer with quick help modals, FAQ, and LGPD legal links. */
export function AdminFooter({ tenantName }: AdminFooterProps) {
  const [modalMode, setModalMode] = useState<'overview' | 'guide' | null>(null);

  return (
    <>
      <footer className="mt-10 border-t border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto max-w-6xl space-y-3 px-4 py-5 text-xs text-[var(--color-text-muted)]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="font-medium text-[var(--color-text)]">
              {tenantName} · Gestão de Indicações e Prospecção Contínua
            </span>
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
                Guia do Sistema
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-3">
            <p>
              © {new Date().getFullYear()} Indike · Ferramenta independente de gestão de indicações
              (não é MMN e não substitui administradoras de consórcio).
            </p>
            <nav aria-label="Links legais e ajuda" className="flex flex-wrap items-center gap-4">
              <Link href="/faq" target="_blank" rel="noopener noreferrer" className="hover:underline">
                FAQ
              </Link>
              <Link href="/termos" target="_blank" rel="noopener noreferrer" className="hover:underline">
                Termos de Uso
              </Link>
              <Link href="/privacidade" target="_blank" rel="noopener noreferrer" className="hover:underline">
                Privacidade (LGPD)
              </Link>
              <Link href="/cookies" target="_blank" rel="noopener noreferrer" className="hover:underline">
                Cookies
              </Link>
              <a href={SUPPORT_MAILTO} className="font-medium text-[var(--color-primary)] hover:underline">
                Suporte
              </a>
            </nav>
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
