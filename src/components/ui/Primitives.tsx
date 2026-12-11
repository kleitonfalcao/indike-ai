import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'error';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  fullWidth?: boolean;
}

const BUTTON_STYLES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--color-primary)] text-[var(--color-text-inverse)] hover:bg-[var(--color-primary-hover)] border border-transparent',
  secondary:
    'bg-[var(--color-surface-elevated)] text-[var(--color-text)] hover:bg-[var(--color-border)] border border-[var(--color-border)]',
  ghost:
    'bg-transparent text-[var(--color-text)] hover:bg-[var(--color-surface-elevated)] border border-transparent',
  danger:
    'bg-[var(--color-error-soft)] text-[var(--color-error)] hover:opacity-90 border border-[var(--color-border)]',
};

/** Accessible button meeting 44px minimum touch target with design-system tokens. */
export function Button({
  variant = 'primary',
  fullWidth = false,
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-[var(--radius-md)] text-sm font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${BUTTON_STYLES[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    />
  );
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

/** Accessible labeled text input with inline validation error and hint. */
export function InputField({ label, error, hint, id, className = '', ...props }: FieldProps) {
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={inputId} className="text-sm font-medium text-[var(--color-text)]">
        {label}
      </label>
      <input
        id={inputId}
        className={`min-h-[44px] w-full rounded-[var(--radius-md)] bg-[var(--color-surface)] px-3.5 py-2 text-base text-[var(--color-text)] border ${
          error ? 'border-[var(--color-error)]' : 'border-[var(--color-border)]'
        } placeholder:text-[var(--color-text-muted)] ${className}`}
        aria-invalid={Boolean(error)}
        {...props}
      />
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

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
  children: ReactNode;
}

/** Accessible labeled select control using centralized tokens. */
export function SelectField({ label, error, id, className = '', children, ...props }: SelectProps) {
  const selectId = id ?? label.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={selectId} className="text-sm font-medium text-[var(--color-text)]">
        {label}
      </label>
      <select
        id={selectId}
        className={`min-h-[44px] w-full rounded-[var(--radius-md)] bg-[var(--color-surface)] px-3.5 py-2 text-base text-[var(--color-text)] border ${
          error ? 'border-[var(--color-error)]' : 'border-[var(--color-border)]'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && (
        <span role="alert" className="text-xs text-[var(--color-error)]">
          {error}
        </span>
      )}
    </div>
  );
}

const BADGE_STYLES: Record<BadgeTone, string> = {
  neutral: 'bg-[var(--color-surface-elevated)] text-[var(--color-text-muted)]',
  primary: 'bg-[var(--color-primary-soft)] text-[var(--color-primary)]',
  success: 'bg-[var(--color-success-soft)] text-[var(--color-success)]',
  warning: 'bg-[var(--color-warning-soft)] text-[var(--color-warning)]',
  error: 'bg-[var(--color-error-soft)] text-[var(--color-error)]',
};

/** Compact semantic status pill. */
export function Badge({
  tone = 'neutral',
  children,
  className = '',
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-[var(--radius-full)] px-2.5 py-0.5 text-xs font-medium ${BADGE_STYLES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/** Flat elevated surface container (no box-shadow per GOLDCODE Rule 5.2). */
export function Card({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-[var(--radius-lg)] bg-[var(--color-surface)] border border-[var(--color-border)] ${className}`}
    >
      {children}
    </div>
  );
}

/** Accessible empty state block with icon, message, and optional CTA. */
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-[var(--radius-lg)] bg-[var(--color-surface)] border border-[var(--color-border)] p-8 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-[var(--radius-full)] bg-[var(--color-surface-elevated)] text-[var(--color-text-muted)]">
        {icon}
      </div>
      <div className="space-y-1 max-w-md">
        <h3 className="text-base font-semibold text-[var(--color-text)]">{title}</h3>
        <p className="text-sm text-[var(--color-text-muted)]">{description}</p>
      </div>
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}
