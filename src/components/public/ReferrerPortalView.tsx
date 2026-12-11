'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, KeyRound, Moon, Sun, Users, Wallet } from 'lucide-react';
import { Badge, Button, Card, InputField } from '@/components/ui/Primitives';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { ShareLinkPanel } from '@/components/ui/ShareLinkPanel';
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
              <div className="flex items-center justify-between gap-2">
                <div>
                  <Badge tone="primary">{summary.tenantName}</Badge>
                  <h1 className="mt-2 text-xl font-bold text-[var(--color-text)]">
                    Olá, {summary.firstName}
                  </h1>
                </div>
                <Button variant="secondary" onClick={() => setSummary(null)}>
                  Sair
                </Button>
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
            </Card>

            <ShareLinkPanel
              referralCode={summary.referralCode}
              ownerName={summary.firstName}
              tenantName={summary.tenantName}
              companyName={summary.companyName}
              templates={summary.whatsappTemplates}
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

              <InputField
                label="PIN de 4 números"
                type="password"
                inputMode="numeric"
                maxLength={4}
                placeholder="Ex.: 1234"
                value={pin}
                onChange={(e) => setPin(formatPin(e.target.value))}
                hint="Apenas os 4 números criados no seu cadastro."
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
          </Card>
        )}
      </div>
    </main>
  );
}
