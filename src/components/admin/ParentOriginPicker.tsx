'use client';

import { useMemo, useState } from 'react';
import { Check, ChevronDown, Search } from 'lucide-react';
import { formatPhone } from '@/lib/masks';
import type { PersonRecord } from '@/types/domain';

interface ParentOriginPickerProps {
  value: string;
  currentPersonId: string | null;
  allPeople: PersonRecord[];
  onChange: (parentId: string) => void;
}

/** Alphabetically sorted searchable dropdown to pick a person's parent origin in large trees. */
export function ParentOriginPicker({
  value,
  currentPersonId,
  allPeople,
  onChange,
}: ParentOriginPickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const sortedCandidates = useMemo(() => {
    return allPeople
      .filter((candidate) => candidate.id !== currentPersonId)
      .sort((a, b) => {
        if (a.is_root && !b.is_root) return -1;
        if (!a.is_root && b.is_root) return 1;
        return a.full_name.localeCompare(b.full_name, 'pt-BR', { sensitivity: 'base' });
      });
  }, [allPeople, currentPersonId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const digits = q.replace(/\D/g, '');
    if (!q) return sortedCandidates;
    return sortedCandidates.filter(
      (c) =>
        c.full_name.toLowerCase().includes(q) ||
        c.referral_code.toLowerCase().includes(q) ||
        (digits.length >= 2 && c.phone.includes(digits)),
    );
  }, [sortedCandidates, query]);

  const selected = sortedCandidates.find((c) => c.id === value) ?? null;

  return (
    <div className="relative flex flex-col gap-1.5">
      <span className="text-sm font-medium text-[var(--color-text)]">
        Origem (Indicado por)
      </span>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3.5 text-left text-sm text-[var(--color-text)] cursor-pointer"
      >
        <span className="truncate">
          {selected
            ? `${selected.full_name}${selected.is_root ? ' (Raiz)' : ''}`
            : 'Selecione quem indicou...'}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-[var(--color-text-muted)]" />
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-40 mt-1 rounded-[var(--radius-md)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] p-2 space-y-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--color-text-muted)]" />
            <input
              type="search"
              autoFocus
              placeholder="Pesquisar nome, código ou telefone..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="min-h-[40px] w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-bg)] pl-8 pr-2.5 text-xs"
            />
          </div>

          <div className="max-h-56 overflow-y-auto divide-y divide-[var(--color-border)]">
            {filtered.length === 0 ? (
              <p className="py-3 text-center text-xs text-[var(--color-text-muted)]">
                Nenhuma pessoa encontrada.
              </p>
            ) : (
              filtered.map((candidate) => {
                const isSelected = candidate.id === value;
                return (
                  <button
                    key={candidate.id}
                    type="button"
                    onClick={() => {
                      onChange(candidate.id);
                      setOpen(false);
                      setQuery('');
                    }}
                    className={`flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left text-xs hover:bg-[var(--color-surface-elevated)] cursor-pointer ${
                      isSelected ? 'bg-[var(--color-primary-soft)] font-semibold' : ''
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[var(--color-text)]">
                        {candidate.full_name} {candidate.is_root ? '(Raiz)' : ''}
                      </p>
                      <p className="truncate text-[11px] text-[var(--color-text-muted)]">
                        {candidate.referral_code}
                        {!candidate.is_root ? ` · ${formatPhone(candidate.phone)}` : ''}
                      </p>
                    </div>
                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
