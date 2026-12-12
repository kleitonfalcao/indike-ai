import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { Card } from '@/components/ui/Primitives';
import { SUPPORT_MAILTO } from '@/lib/constants';

interface LegalPageLayoutProps {
  title: string;
  updatedAt: string;
  activePath: '/termos' | '/privacidade' | '/cookies' | '/faq';
  children: ReactNode;
}

const LEGAL_NAV = [
  { href: '/termos', label: 'Termos de Uso' },
  { href: '/privacidade', label: 'Privacidade (LGPD)' },
  { href: '/cookies', label: 'Política de Cookies' },
  { href: '/faq', label: 'Perguntas Frequentes (FAQ)' },
] as const;

/** Shared clean layout for Indike legal, LGPD, and FAQ pages. */
export function LegalPageLayout({
  title,
  updatedAt,
  activePath,
  children,
}: LegalPageLayoutProps) {
  return (
    <div className="min-h-screen bg-[var(--color-bg)]">
      <header className="border-b border-[var(--color-border)] bg-[var(--color-surface)]">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <Link href="/" aria-label="Ir para página inicial do Indike">
            <BrandLogo variant="wordmark" heightClass="h-8" priority />
          </Link>
          <Link
            href="/"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3.5 text-sm font-medium text-[var(--color-text)]"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao Indike
          </Link>
        </div>

        <nav
          aria-label="Documentos legais e ajuda"
          className="mx-auto flex max-w-4xl overflow-x-auto gap-1 px-4"
        >
          {LEGAL_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`inline-flex shrink-0 min-h-[44px] items-center border-b-2 px-3.5 text-xs sm:text-sm font-medium ${
                activePath === item.href
                  ? 'border-[var(--color-primary)] text-[var(--color-primary)]'
                  : 'border-transparent text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8 space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text)]">
            {title}
          </h1>
          <p className="text-xs text-[var(--color-text-muted)]">
            Última atualização: {updatedAt} · Conformidade LGPD (Lei nº 13.709/2018)
          </p>
        </div>

        <Card className="p-6 sm:p-8 space-y-6 text-sm leading-relaxed text-[var(--color-text)]">
          {children}
        </Card>
      </main>

      <footer className="border-t border-[var(--color-border)] bg-[var(--color-surface)] py-5 text-center text-xs text-[var(--color-text-muted)] px-4 space-y-1.5">
        <p>
          © {new Date().getFullYear()} Indike · Plataforma independente de gestão de indicações —
          não é MMN e não substitui administradoras de consórcio.
        </p>
        <p>
          Precisa de ajuda?{' '}
          <a href={SUPPORT_MAILTO} className="font-medium text-[var(--color-primary)] underline">
            Suporte
          </a>
        </p>
      </footer>
    </div>
  );
}
