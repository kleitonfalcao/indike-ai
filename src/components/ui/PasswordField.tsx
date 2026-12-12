'use client';

import { useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface PasswordFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  error?: string;
  hint?: string;
  revealLabel?: string;
  hideLabel?: string;
}

/** Accessible password/PIN input with show/hide eye toggle button (44x44px touch target). */
export function PasswordField({
  label,
  error,
  hint,
  id,
  className = '',
  revealLabel = 'Mostrar senha',
  hideLabel = 'Ocultar senha',
  ...props
}: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium text-[var(--color-text)]">
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          id={inputId}
          type={isVisible ? 'text' : 'password'}
          className={`min-h-[44px] w-full rounded-[var(--radius-md)] bg-[var(--color-surface)] pl-3.5 pr-12 py-2 text-base text-[var(--color-text)] border ${
            error ? 'border-[var(--color-error)]' : 'border-[var(--color-border)]'
          } placeholder:text-[var(--color-text-muted)] ${className}`}
          aria-invalid={Boolean(error)}
          {...props}
        />
        <button
          type="button"
          onClick={() => setIsVisible((prev) => !prev)}
          aria-label={isVisible ? hideLabel : revealLabel}
          aria-pressed={isVisible}
          className="absolute right-0 flex h-11 w-11 items-center justify-center rounded-r-[var(--radius-md)] text-[var(--color-text-muted)] hover:text-[var(--color-text)] cursor-pointer"
        >
          {isVisible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
      {hint && !error && (
        <span className="text-xs text-[var(--color-text-muted)]">{hint}</span>
      )}
      {error && (
        <span role="alert" className="text-xs text-[var(--color-error)]">
          {error}
        </span>
      )}
    </div>
  );
}
