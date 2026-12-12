'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Gift,
  KeyRound,
  Moon,
  Sparkles,
  Sun,
  TrendingUp,
} from 'lucide-react';
import { Button, Card, InputField, SelectField } from '@/components/ui/Primitives';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ShareLinkPanel } from '@/components/ui/ShareLinkPanel';
import { useTheme } from '@/components/ui/ThemeProvider';
import { CREDIT_RANGES } from '@/lib/constants';
import {
  formatPhone,
  formatPin,
  isValidBrazilianPhone,
  isValidPin,
} from '@/lib/masks';
import type {
  PersonIntent,
  PublicReferrerInfo,
  WhatsappTemplate,
} from '@/types/domain';

interface PublicCaptureViewProps {
  referrer: PublicReferrerInfo;
}

interface RegistrationResult {
  referralCode: string;
  firstName: string;
  tenantName: string;
  companyName?: string;
  isDuplicate: boolean;
  whatsappTemplates: WhatsappTemplate[];
}

/** Frictionless ?ref=CODE public capture with intent bifurcation and 4-digit PIN. */
export function PublicCaptureView({ referrer }: PublicCaptureViewProps) {
  const { theme, toggleTheme } = useTheme();
  const [intent, setIntent] = useState<PersonIntent>('referrer');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [pixKey, setPixKey] = useState('');
  const [pin, setPin] = useState('');
  const [interestGoal, setInterestGoal] = useState<string>(referrer.creditObjectives[0] ?? '');
  const [creditRange, setCreditRange] = useState<string>(CREDIT_RANGES[2]);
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
          <section className="space-y-5">
            <Card className="p-6 space-y-3">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-7 w-7 shrink-0 text-[var(--color-success)]" />
                <div>
                  <h1 className="text-xl font-bold text-[var(--color-text)]">
                    {result.isDuplicate
                      ? `Bem-vindo de volta, ${result.firstName}!`
                      : `Pronto, ${result.firstName}! Seu link está ativo.`}
                  </h1>
                  <p className="text-sm text-[var(--color-text-muted)]">
                    {result.isDuplicate
                      ? 'Seu WhatsApp já estava cadastrado. Mantivemos seu código original.'
                      : 'Compartilhe com conhecidos no WhatsApp e ganhe bônus direto no Pix quando a venda fechar.'}
                  </p>
                </div>
              </div>
              <p className="rounded-[var(--radius-md)] bg-[var(--color-surface-elevated)] px-3.5 py-2.5 text-xs text-[var(--color-text-muted)]">
                Guarde seu <strong className="text-[var(--color-text)]">PIN de 4 dígitos</strong>: você pode voltar em{' '}
                <Link href="/portal" className="underline">
                  Área do Indicador
                </Link>{' '}
                a qualquer momento para pegar este link e acompanhar suas bonificações.
              </p>
            </Card>

            <ShareLinkPanel
              referralCode={result.referralCode}
              ownerName={result.firstName}
              tenantName={result.tenantName}
              companyName={result.companyName}
              templates={result.whatsappTemplates}
            />
          </section>
        ) : (
          <section className="space-y-5">
            <div className="space-y-2">
              <h1 className="text-2xl font-bold tracking-tight text-[var(--color-text)]">
                Como você quer participar do {referrer.tenantName}?
              </h1>
              <p className="text-sm text-[var(--color-text-muted)]">
                Escolha uma opção abaixo. Leva menos de 30 segundos.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Objetivo do cadastro">
              <button
                type="button"
                role="radio"
                aria-checked={intent === 'referrer'}
                onClick={() => setIntent('referrer')}
                className={`flex flex-col items-start gap-2 rounded-[var(--radius-lg)] border p-4 text-left transition-colors cursor-pointer ${
                  intent === 'referrer'
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]'
                    : 'border-[var(--color-border)] bg-[var(--color-surface)]'
                }`}
              >
                <Gift className="h-5 w-5 text-[var(--color-primary)]" />
                <span className="text-sm font-semibold text-[var(--color-text)]">
                  Quero apenas indicar e ganhar bônus
                </span>
                <span className="text-xs text-[var(--color-text-muted)]">
                  Gere seu link agora e receba bônus direto no Pix por cada venda indicada.
                </span>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={intent === 'buyer'}
                onClick={() => setIntent('buyer')}
                className={`flex flex-col items-start gap-2 rounded-[var(--radius-lg)] border p-4 text-left transition-colors cursor-pointer ${
                  intent === 'buyer'
                    ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]'
                    : 'border-[var(--color-border)] bg-[var(--color-surface)]'
                }`}
              >
                <TrendingUp className="h-5 w-5 text-[var(--color-primary)]" />
                <span className="text-sm font-semibold text-[var(--color-text)]">
                  Tenho interesse em simular consórcio
                </span>
                <span className="text-xs text-[var(--color-text-muted)]">
                  Receba atendimento prioritário e também ganhe seu próprio link de indicação.
                </span>
              </button>
            </div>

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

                <InputField
                  label="PIN de acesso (apenas 4 números) *"
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="Ex.: 1234"
                  value={pin}
                  onChange={(e) => setPin(formatPin(e.target.value))}
                  onBlur={() => handleBlur('pin', pin)}
                  hint="É só um PIN curto de 4 números — não precisa criar senha grande. Usado para recuperar seu link depois."
                  error={errors.pin}
                  required
                />

                <InputField
                  label="Chave Pix (opcional — pode informar depois)"
                  placeholder="CPF, e-mail, telefone ou chave aleatória"
                  value={pixKey}
                  onChange={(e) => setPixKey(e.target.value)}
                />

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
    </main>
  );
}
