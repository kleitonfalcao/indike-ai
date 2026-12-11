'use client';

import { useState } from 'react';
import { HelpCircle } from 'lucide-react';
import { HelpGuideModal } from '@/components/ui/HelpGuideModal';

/** Client button on the public home card to open the "Como funciona" popup. */
export function HowItWorksTrigger() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-transparent px-4 py-2 text-sm font-medium text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] cursor-pointer"
      >
        <HelpCircle className="h-4 w-4" />
        Como funciona o Indike?
      </button>
      <HelpGuideModal open={open} initialMode="overview" onClose={() => setOpen(false)} />
    </>
  );
}
