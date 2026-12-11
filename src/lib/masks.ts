/**
 * Brazilian document/contact masks, sanitizers, and mathematical validators.
 */

/** Strip all non-digit characters from a string. */
export function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

/** Format a Brazilian phone/WhatsApp number as (00) 00000-0000 or (00) 0000-0000. */
export function formatPhone(raw: string): string {
  const digits = onlyDigits(raw).slice(0, 11);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

/** Validate Brazilian phone number (10 or 11 digits with valid DDD 11-99). */
export function isValidBrazilianPhone(raw: string): boolean {
  const digits = onlyDigits(raw);
  if (digits.length !== 10 && digits.length !== 11) return false;
  const ddd = Number(digits.slice(0, 2));
  if (ddd < 11 || ddd > 99) return false;
  if (/^(\d)\1+$/.test(digits)) return false;
  if (digits.length === 11 && digits[2] !== '9') return false;
  return true;
}

/** Format a Brazilian CPF as 000.000.000-00. */
export function formatCpf(raw: string): string {
  const digits = onlyDigits(raw).slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) {
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  }
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
}

function calcCpfDigit(digits: string, length: number): number {
  let sum = 0;
  for (let i = 0; i < length; i += 1) {
    sum += Number(digits[i]) * (length + 1 - i);
  }
  const remainder = (sum * 10) % 11;
  return remainder === 10 ? 0 : remainder;
}

/** Validate a Brazilian CPF mathematically using both check digits. */
export function isValidCpf(raw: string): boolean {
  const digits = onlyDigits(raw);
  if (digits.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(digits)) return false;
  const firstCheck = calcCpfDigit(digits, 9);
  const secondCheck = calcCpfDigit(digits, 10);
  return firstCheck === Number(digits[9]) && secondCheck === Number(digits[10]);
}

/** Format a Brazilian postal code (CEP) as 00000-000. */
export function formatCep(raw: string): string {
  const digits = onlyDigits(raw).slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
}

/** Validate a Brazilian CEP (8 digits). */
export function isValidCep(raw: string): boolean {
  return onlyDigits(raw).length === 8;
}

/** Keep up to 4 numeric digits for the referrer PIN. */
export function formatPin(raw: string): string {
  return onlyDigits(raw).slice(0, 4);
}

/** Check if PIN has exactly 4 numeric digits. */
export function isValidPin(raw: string): boolean {
  return /^\d{4}$/.test(raw);
}

/** Validate standard email format. */
export function isValidEmail(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());
}

/** Format a numeric amount in Brazilian Real (R$). */
export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(Number.isFinite(value) ? value : 0);
}

/** Format ISO date (YYYY-MM-DD or timestamp) to DD/MM/YYYY. */
export function formatDateBr(iso: string | null | undefined): string {
  if (!iso) return '—';
  const datePart = iso.slice(0, 10);
  const [year, month, day] = datePart.split('-');
  if (!year || !month || !day) return '—';
  return `${day}/${month}/${year}`;
}

/** Format ISO timestamp to DD/MM/YYYY HH:mm. */
export function formatDateTimeBr(iso: string | null | undefined): string {
  if (!iso) return '—';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(parsed);
}
