'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  KeyRound,
  Moon,
  Sparkles,
  Sun,
} from 'lucide-react';
import { Badge, Button, Card, InputField, SelectField } from '@/components/ui/Primitives';
import { PasswordField } from '@/components/ui/PasswordField';
import { BrandLogo } from '@/components/ui/BrandLogo';
import {
  PublicCaptureSuccess,
  type RegistrationResult,
} from '@/components/public/PublicCaptureSuccess';
import { PublicInfoModals } from '@/components/public/PublicInfoModals';
import { PublicIntentCards } from '@/components/public/PublicIntentCards';
import { useTheme } from '@/components/ui/ThemeProvider';
import { CREDIT_RANGES } from '@/lib/constants';
import {
  matchObjectiveForTheme,
  PURCHASE_WINDOW_OPTIONS,
  resolveReferralTheme,
} from '@/lib/referralThemes';
import {
  formatPhone,
  formatPin,
  isValidBrazilianPhone,
  isValidPin,
} from '@/lib/masks';
import type { PersonIntent, PublicReferrerInfo } from '@/types/domain';

interface PublicCaptureViewProps {
  referrer: PublicReferrerInfo;
  initialTema?: string;
}

/** Frictionless ?ref=CODE public capture with intent bifurcation and 4-digit PIN. */
export function PublicCaptureView({ referrer, initialTema }: PublicCaptureViewProps) {
  const { theme, toggleTheme } = useTheme();
  const activeTheme = resolveReferralTheme(initialTema);
  const [intent, setIntent] = useState<PersonIntent>('buyer');
  const [infoModal, setInfoModal] = useState<PersonIntent | null>(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [pixKey, setPixKey] = useState('');
  const [pin, setPin] = useState('');
  const [interestGoal, setInterestGoal] = useState<string>(() =>
    matchObjectiveForTheme(referrer.creditObjectives, activeTheme),
  );
  const [creditRange, setCreditRange] = useState<string>(CREDIT_RANGES[2]);
  const [purchaseWindow, setPurchaseWindow] = useState<string>(PURCHASE_WINDOW_OPTIONS[0]);
  const [lgpdConsent, setLgpdConsent] = useState(true);
  const [honeypot, setHoneypot] = useState('');

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<RegistrationResult | null>(null);

  function validateField(field: string, value: string): string {
    if (field === 'fullName' && value.trim().length < 3) {
      return 'Informe seu nome completo.';
    }
    if (field === 'phone' && !isValidBrazilianPhone(value)) {
      return 'Informe um WhatsApp válido com DDD: (00) 00000-0000.';
    }
    if (field === 'pin' && !isValidPin(value)) {
      return 'O PIN deve ter exatamente 4 números (ex.: 1234).';
    }
    return '';
  }

  function handleBlur(field: string, value: string) {
    const message = validateField(field, value);
    setErrors((prev) => ({ ...prev, [field]: message }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setSubmitError('');

    const nextErrors: Record<string, string> = {
      fullName: validateField('fullName', fullName),
      phone: validateField('phone', phone),
      pin: validateField('pin', pin),
    };
    if (!lgpdConsent) {
      nextErrors.lgpd = 'Confirme o consentimento para continuar.';
    }
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/v1/public/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ref: referrer.referrerCode,
          intent,
          full_name: fullName.trim(),
          phone,
          pix_key: pixKey.trim(),
          pin,
          interest_goal: intent === 'buyer' ? interestGoal : null,
          credit_range: intent === 'buyer' ? creditRange : null,
          purchase_window: intent === 'buyer' ? purchaseWindow : null,
          lgpd_consent: lgpdConsent,
          website: honeypot,
        }),
      });
      const json = await response.json();
      if (!response.ok) {
        setSubmitError(json.error || 'Não foi possível concluir seu cadastro.');
        return;
      }
      setResult(json.data as RegistrationResult);
    } catch {
      setSubmitError('Falha de conexão. Tente novamente em instantes.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="min-h-screen bg-[var(--color-bg)] px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-xl space-y-6">
        <header className="flex items-center justify-between gap-3">
          <div>
            <BrandLogo variant="wordmark" tenantName={referrer.tenantName} heightClass="h-8" priority />
            <p className="mt-1 text-xs text-[var(--color-text-muted)]">
              Convite exclusivo · Clube de Vantagens
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/portal?ref=${encodeURIComponent(referrer.referrerCode)}`}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs font-medium text-[var(--color-text)] hover:bg-[var(--color-surface-elevated)]"
            >
              <KeyRound className="h-4 w-4" />
              Já tenho PIN
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Alternar tema claro ou escuro"
              className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {result ? (
          <PublicCaptureSuccess result={result} />
        ) : (
          <section className="space-y-5">
            <div className="space-y-2">
              {referrer.referrerFirstName ? (
                <>
                  <Badge tone="primary">
                    Convite exclusivo de {referrer.referrerFirstName}
                    {activeTheme.id !== 'geral' ? ` · ${activeTheme.label}` : ''}
                  </Badge>
                  <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text)]">
                    {referrer.referrerFirstName} {activeTheme.headline}
                  </h1>
                  <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
                    {activeTheme.subtitle}
                  </p>
                </>
              ) : (
                <>
                  <Badge tone="primary">
                    Convite exclusivo · {referrer.tenantName}
                    {activeTheme.id !== 'geral' ? ` · ${activeTheme.label}` : ''}
                  </Badge>
                  <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text)]">
                    {activeTheme.id !== 'geral'
                      ? `Planeje seu objetivo de ${activeTheme.label.toLowerCase()} sem juros bancários`
                      : 'Planeje seu patrimônio ou transforme indicações em renda extra'}
                  </h1>
                  <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
                    {activeTheme.subtitle}
                  </p>
                </>
              )}
            </div>

            <PublicIntentCards
              intent={intent}
              onSelectIntent={setIntent}
              onOpenInfo={setInfoModal}
            />

            <Card className="p-5 sm:p-6">
              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                {/* Invisible anti-spam honeypot */}
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  className="hidden"
                  aria-hidden="true"
                />

                <InputField
                  label="Nome completo *"
                  placeholder="Ex.: Maria Aparecida Silva"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  onBlur={() => handleBlur('fullName', fullName)}
                  error={errors.fullName}
                  autoComplete="name"
                  required
                />

                <InputField
                  label="WhatsApp *"
                  type="tel"
                  inputMode="tel"
                  placeholder="(11) 99999-9999"
                  value={phone}
                  onChange={(e) => setPhone(formatPhone(e.target.value))}
                  onBlur={() => handleBlur('phone', phone)}
                  error={errors.phone}
                  autoComplete="tel"
                  required
                />

                <PasswordField
                  label="PIN de acesso (apenas 4 números) *"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="Ex.: 1234"
                  value={pin}
                  onChange={(e) => setPin(formatPin(e.target.value))}
                  onBlur={() => handleBlur('pin', pin)}
                  hint="É só um PIN curto de 4 números — não precisa criar senha grande. Usado para recuperar seu link depois."
                  revealLabel="Mostrar PIN"
                  hideLabel="Ocultar PIN"
                  error={errors.pin}
                  required
                />

                {intent === 'referrer' && (
                  <InputField
                    label="Chave Pix (opcional — pode informar depois no seu portal)"
                    placeholder="CPF, e-mail, telefone ou chave aleatória"
                    value={pixKey}
                    onChange={(e) => setPixKey(e.target.value)}
                  />
                )}

                {intent === 'buyer' && (
                  <div className="space-y-4 rounded-[var(--radius-md)] bg-[var(--color-surface-elevated)] p-4">
                    <SelectField
                      label="Qual modalidade de consórcio ou crédito você busca?"
                      value={interestGoal}
                      onChange={(e) => setInterestGoal(e.target.value)}
                    >
                      {referrer.creditObjectives.map((goal) => (
                        <option key={goal} value={goal}>
                          {goal}
                        </option>
                      ))}
                    </SelectField>

                    <div className="space-y-2">
                      <p className="text-sm font-medium text-[var(--color-text)]">
                        Faixa de crédito desejada
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {CREDIT_RANGES.map((range) => (
                          <button
                            key={range}
                            type="button"
                            onClick={() => setCreditRange(range)}
                            className={`min-h-[44px] rounded-[var(--radius-full)] px-3.5 text-xs font-medium border cursor-pointer ${
                              creditRange === range
                                ? 'bg-[var(--color-secondary)] text-[var(--color-text-inverse)] border-transparent'
                                : 'bg-[var(--color-surface)] text-[var(--color-text)] border-[var(--color-border)]'
                            }`}
                          >
                            {range}
                          </button>
                        ))}
                      </div>
                    </div>
                    <SelectField
                      label="Qual seu prazo / cenário atual?"
                      value={purchaseWindow}
                      onChange={(e) => setPurchaseWindow(e.target.value)}
                    >
                      {PURCHASE_WINDOW_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </SelectField>
                  </div>
                )}

                <label className="flex items-start gap-3 text-xs text-[var(--color-text-muted)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={lgpdConsent}
                    onChange={(e) => setLgpdConsent(e.target.checked)}
                    className="mt-0.5 h-5 w-5 accent-[var(--color-primary)]"
                  />
                  <span>
                    Autorizo o uso do meu contato para gestão das minhas indicações, bonificações e
                    simulação solicitada, de acordo com a{' '}
                    <Link
                      href="/privacidade"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[var(--color-primary)] underline"
                    >
                      Política de Privacidade (LGPD)
                    </Link>{' '}
                    e os{' '}
                    <Link
                      href="/termos"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-medium text-[var(--color-primary)] underline"
                    >
                      Termos de Uso
                    </Link>
                    .
                  </span>
                </label>
                {errors.lgpd && (
                  <p role="alert" className="text-xs text-[var(--color-error)]">
                    {errors.lgpd}
                  </p>
                )}

                {submitError && (
                  <div
                    role="alert"
                    className="rounded-[var(--radius-md)] bg-[var(--color-error-soft)] px-4 py-3 text-sm text-[var(--color-error)]"
                  >
                    {submitError}
                    <SelectField
                      label="Qual seu prazo / cenário atual?"
                      value={purchaseWindow}
                      onChange={(e) => setPurchaseWindow(e.target.value)}
                    >
                      {PURCHASE_WINDOW_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </SelectField>
                  </div>
                )}

                <Button type="submit" fullWidth disabled={isSubmitting}>
                  <Sparkles className="h-4 w-4" />
                  {isSubmitting
                    ? 'Gerando seu link exclusivo...'
                    : intent === 'buyer'
                      ? 'Solicitar simulação e gerar meu link'
                      : 'Gerar meu link de indicação agora'}
                </Button>
              </form>
            </Card>
          </section>
        )}
      </div>

      <PublicInfoModals
        openModal={infoModal}
        tenantName={referrer.tenantName}
        companyName={referrer.companyName}
        creditObjectives={referrer.creditObjectives}
        onClose={() => setInfoModal(null)}
        onChooseIntent={(chosen) => setIntent(chosen)}
      />
    </main>
  );
}
