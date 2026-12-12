'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, Copy, KeyRound, Moon, Sun, UserCheck, Users, Wallet } from 'lucide-react';
import { Badge, Button, Card, InputField } from '@/components/ui/Primitives';
import { PasswordField } from '@/components/ui/PasswordField';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ShareLinkPanel } from '@/components/ui/ShareLinkPanel';
import { ReferrerProfileSection } from '@/components/public/ReferrerProfileSection';
import { useTheme } from '@/components/ui/ThemeProvider';
import {
  formatCurrency,
  formatPhone,
  formatPin,
  isValidBrazilianPhone,
  isValidPin,
} from '@/lib/masks';
import type { ReferrerPortalSummary } from '@/types/domain';

interface ReferrerPortalViewProps {
  initialRef?: string;
}

/** Referrer self-service portal using WhatsApp + 4-digit PIN. */
export function ReferrerPortalView({ initialRef }: ReferrerPortalViewProps) {
  const { theme, toggleTheme } = useTheme();
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [summary, setSummary] = useState<ReferrerPortalSummary | null>(null);
  const [openProfileSignal, setOpenProfileSignal] = useState(0);
  const [showAllReferrals, setShowAllReferrals] = useState(false);
  const [showPinHelp, setShowPinHelp] = useState(false);
  const [helpName, setHelpName] = useState('');
  const [copiedHelpMsg, setCopiedHelpMsg] = useState(false);

  async function handleCopyPinRequest() {
    const cleanName = helpName.trim() || '(informe seu nome aqui)';
    const cleanPhone = phone.trim() || '(informe seu WhatsApp aqui)';
    const msg = [
      'Oi! Esqueci meu PIN de 4 dígitos para entrar na Área do Indicador do Indike.',
      `• Nome: ${cleanName}`,
      `• WhatsApp cadastrado: ${cleanPhone}`,
      'Pode redefinir um novo PIN pra mim na minha ficha, por favor?',
    ].join('\n');
    try {
      await navigator.clipboard.writeText(msg);
      setCopiedHelpMsg(true);
      setTimeout(() => setCopiedHelpMsg(false), 2500);
    } catch {
      setCopiedHelpMsg(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (!isValidBrazilianPhone(phone)) {
      setError('Informe um WhatsApp válido com DDD.');
      return;
    }
    if (!isValidPin(pin)) {
      setError('Informe seu PIN numérico de 4 dígitos.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/v1/public/portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, pin, ref: initialRef }),
      });
      const json = await response.json();
      if (!response.ok) {
        setError(json.error || 'Não foi possível localizar seu cadastro.');
        return;
      }
      setSummary(json.data as ReferrerPortalSummary);
    } catch {
      setError('Erro de conexão. Tente novamente.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[var(--color-bg)] px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-xl space-y-6">
        <header className="flex items-center justify-between">
          <Link
            href={initialRef ? `/?ref=${encodeURIComponent(initialRef)}` : '/'}
            className="inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[var(--color-text)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Alternar tema"
            className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </header>

        {summary ? (
          <section className="space-y-5">
            <Card className="p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Badge tone="primary">{summary.tenantName}</Badge>
                  <h1 className="mt-2 text-xl font-bold text-[var(--color-text)]">
                    Olá, {summary.firstName}
                  </h1>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => setOpenProfileSignal((n) => n + 1)}
                  >
                    <UserCheck className="h-4 w-4 text-[var(--color-primary)]" />
                    Meus Dados
                  </Button>
                  <Button variant="secondary" onClick={() => setSummary(null)}>
                    Sair
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-elevated)] p-3.5">
                  <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
                    <Users className="h-3.5 w-3.5" />
                    Indicados diretos
                  </div>
                  <p className="mt-1 text-xl font-bold text-[var(--color-text)]">
                    {summary.directReferralsCount}
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    +{summary.totalNetworkCount} na sua árvore
                  </p>
                </div>

                <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-elevated)] p-3.5">
                  <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-muted)]">
                    <Wallet className="h-3.5 w-3.5" />
                    Bônus a receber
                  </div>
                  <p className="mt-1 text-xl font-bold text-[var(--color-primary)]">
                    {formatCurrency(summary.pendingBonusTotal)}
                  </p>
                  <p className="text-xs text-[var(--color-success)]">
                    Já pago: {formatCurrency(summary.paidBonusTotal)}
                  </p>
                </div>
              </div>

              {summary.directReferrals.length > 0 && (
                <div className="space-y-2 border-t border-[var(--color-border)] pt-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                      Andamento das suas indicações ({summary.directReferrals.length})
                    </p>
                    <span className="text-[11px] text-[var(--color-text-muted)]">
                      Privado · apenas 1º nome e etapa
                    </span>
                  </div>
                  <div className="divide-y divide-[var(--color-border)] rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)]">
                    {(showAllReferrals
                      ? summary.directReferrals
                      : summary.directReferrals.slice(0, 5)
                    ).map((item, idx) => (
                      <div
                        key={`${item.firstName}-${item.createdAt}-${idx}`}
                        className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-[var(--color-text)]">
                          {item.firstName}
                        </span>
                        <Badge tone={item.hasSale ? 'success' : 'neutral'}>
                          {item.stageLabel}
                        </Badge>
                      </div>
                    ))}
                  </div>
                  {summary.directReferrals.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setShowAllReferrals((prev) => !prev)}
                      className="text-xs font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
                    >
                      {showAllReferrals
                        ? 'Mostrar menos'
                        : `Ver todas (${summary.directReferrals.length})`}
                    </button>
                  )}
                </div>
              )}
            </Card>

            <ShareLinkPanel
              referralCode={summary.referralCode}
              ownerName={summary.firstName}
              tenantName={summary.tenantName}
              companyName={summary.companyName}
              themes={summary.referralThemes}
              templates={summary.whatsappTemplates}
            />

            <ReferrerProfileSection
              authPhone={phone}
              authPin={pin}
              initialRef={initialRef}
              profile={summary.profile}
              pendingBonusTotal={summary.pendingBonusTotal}
              openSignal={openProfileSignal}
              onUpdated={(updated) =>
                setSummary((prev) =>
                  prev
                    ? {
                        ...prev,
                        firstName: updated.firstName,
                        hasPixKey: updated.hasPixKey,
                        profile: updated.profile,
                      }
                    : prev,
                )
              }
            />
          </section>
        ) : (
          <Card className="p-6 space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <BrandLogo variant="wordmark" heightClass="h-8" priority />
                <div className="flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                  <KeyRound className="h-5 w-5" />
                </div>
              </div>
              <h1 className="text-xl font-bold text-[var(--color-text)]">
                Área do Indicador
              </h1>
              <p className="text-sm text-[var(--color-text-muted)]">
                Informe seu WhatsApp e seu PIN de 4 números para recuperar seu link exclusivo e acompanhar seus bônus.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <InputField
                label="WhatsApp cadastrado"
                type="tel"
                inputMode="tel"
                placeholder="(11) 99999-9999"
                value={phone}
                onChange={(e) => setPhone(formatPhone(e.target.value))}
                required
              />

              <PasswordField
                label="PIN de 4 números"
                inputMode="numeric"
                maxLength={4}
                placeholder="Ex.: 1234"
                value={pin}
                onChange={(e) => setPin(formatPin(e.target.value))}
                hint="Apenas os 4 números criados no seu cadastro."
                revealLabel="Mostrar PIN"
                hideLabel="Ocultar PIN"
                required
              />

              {error && (
                <div
                  role="alert"
                  className="rounded-[var(--radius-md)] bg-[var(--color-error-soft)] px-4 py-3 text-sm text-[var(--color-error)]"
                >
                  {error}
                </div>
              )}

              <Button type="submit" fullWidth disabled={isLoading}>
                {isLoading ? 'Verificando...' : 'Acessar meu link e bônus'}
              </Button>
            </form>

            <div className="border-t border-[var(--color-border)] pt-3 text-center space-y-3">
              <button
                type="button"
                onClick={() => setShowPinHelp((prev) => !prev)}
                className="min-h-[40px] text-xs font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
              >
                {showPinHelp ? 'Ocultar ajuda de PIN' : 'Esqueci meu PIN de 4 números'}
              </button>

              {showPinHelp && (
                <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-3.5 text-left text-xs text-[var(--color-text-muted)] space-y-3">
                  <div className="space-y-1">
                    <p className="text-[var(--color-text)] font-medium">
                      Como redefinir seu PIN em segundos:
                    </p>
                    <p className="leading-relaxed">
                      Por segurança (LGPD), informe seu nome e WhatsApp abaixo para gerar a
                      mensagem já preenchida e enviar ao seu consultor. Ele define um novo PIN na
                      sua ficha em instantes.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <InputField
                      label="Seu nome"
                      placeholder="Ex.: Maria Silva"
                      value={helpName}
                      onChange={(e) => setHelpName(e.target.value)}
                    />
                    <InputField
                      label="Seu WhatsApp cadastrado"
                      type="tel"
                      inputMode="tel"
                      placeholder="(11) 99999-9999"
                      value={phone}
                      onChange={(e) => setPhone(formatPhone(e.target.value))}
                    />
                  </div>

                  <Button
                    type="button"
                    variant="secondary"
                    fullWidth
                    onClick={handleCopyPinRequest}
                  >
                    {copiedHelpMsg ? (
                      <>
                        <Check className="h-4 w-4 text-[var(--color-success)]" />
                        Mensagem copiada com seus dados! Cole no WhatsApp
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copiar mensagem pronta para o consultor
                      </>
                    )}
                  </Button>
                </div>
              )}
            </div>
          </Card>
        )}
      </div>
    </main>
  );
}
