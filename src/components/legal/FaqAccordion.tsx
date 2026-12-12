'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

export interface FaqItem {
  question: string;
  answer: string;
}

/** Accessible expandable FAQ accordion list. */
export function FaqAccordion({ items }: { items: FaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="divide-y divide-[var(--color-border)] rounded-[var(--radius-md)] border border-[var(--color-border)]">
      {items.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <div key={item.question}>
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-surface-elevated)] cursor-pointer"
            >
              <span>{item.question}</span>
              {isOpen ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-[var(--color-primary)]" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" />
              )}
            </button>
            {isOpen && (
              <div className="px-4 pb-4 text-sm text-[var(--color-text-muted)] leading-relaxed">
                {item.answer}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
