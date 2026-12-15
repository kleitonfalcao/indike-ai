'use client';

import { useEffect, useRef, useState } from 'react';
import { HelpCircle, X } from 'lucide-react';

interface HelpTipProps {
  title: string;
  description: string;
  example?: string;
}

/** Compact "?" button beside section titles that opens a plain-language help popover on click/tap. */
export function HelpTip({ title, description, example }: HelpTipProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    function handleOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <div ref={wrapperRef} className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`Ajuda sobre ${title}`}
        aria-expanded={open}
        title={`Para que serve: ${title}`}
        className="inline-flex h-7 w-7 items-center justify-center rounded-[var(--radius-full)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-text-muted)] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] cursor-pointer transition-colors"
      >
        <HelpCircle className="h-3.5 w-3.5" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={`Ajuda: ${title}`}
          className="absolute left-0 top-9 z-40 w-72 max-w-[calc(100vw-2.5rem)] rounded-[var(--radius-md)] border border-[var(--color-primary)] bg-[var(--color-surface)] p-3.5 text-left space-y-1.5"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs font-semibold text-[var(--color-text)]">{title}</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar ajuda"
              className="text-[var(--color-text-muted)] hover:text-[var(--color-text)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="text-xs leading-relaxed text-[var(--color-text-muted)]">{description}</p>
          {example && (
            <p className="rounded-[var(--radius-sm)] bg-[var(--color-surface-elevated)] px-2.5 py-1.5 text-[11px] text-[var(--color-text)]">
              <strong>Exemplo:</strong> {example}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
