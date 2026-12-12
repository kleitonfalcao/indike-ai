import type { Metadata } from 'next';
import Link from 'next/link';
import { KeyRound, ShieldCheck } from 'lucide-react';
import { createSupabaseAdminClient } from '@/lib/supabase/server';
import { DEFAULT_TENANT_SETTINGS, resolveActiveObjectives, SUPPORT_MAILTO } from '@/lib/constants';
import { resolveActiveThemes } from '@/lib/referralThemes';
import { PublicCaptureView } from '@/components/public/PublicCaptureView';
import { HowItWorksTrigger } from '@/components/public/HowItWorksTrigger';
import { Badge, Card } from '@/components/ui/Primitives';
import { BrandLogo } from '@/components/ui/BrandLogo';
import type { PublicReferrerInfo, TenantSettings } from '@/types/domain';

interface HomePageProps {
  searchParams: Promise<{ ref?: string; tema?: string }>;
}

async function fetchPublicReferrer(ref: string): Promise<PublicReferrerInfo | null> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return null;
  }
  try {
    const admin = createSupabaseAdminClient();
    const { data: person } = await admin
      .from('people')
      .select('id, tenant_id, referral_code, full_name, is_root')
      .eq('referral_code', ref.trim().toUpperCase())
      .is('deleted_at', null)
      .maybeSingle();

    if (!person) return null;

    const { data: tenant } = await admin
      .from('tenants')
      .select('id, name, settings')
      .eq('id', person.tenant_id)
      .is('deleted_at', null)
      .maybeSingle();

    if (!tenant) return null;
    const settings = (tenant.settings as TenantSettings | null) ?? DEFAULT_TENANT_SETTINGS;
    const businessPreset = settings.businessPreset ?? 'consorcio';
    const rawFirstName = (person.full_name ?? '').trim().split(/\s+/)[0] || '';
    const canShowName = !person.is_root || settings.showRootReferrerName !== false;

    return {
      tenantName: tenant.name,
      companyName: settings.companyName ?? '',
      businessPreset,
      referrerCode: person.referral_code,
      referrerFirstName: canShowName && rawFirstName ? rawFirstName : undefined,
      creditObjectives:
        businessPreset === 'custom' && Array.isArray(settings.creditObjectives)
          ? settings.creditObjectives.filter((o) => o.enabled).map((o) => o.label)
          : resolveActiveObjectives(settings.creditObjectives),
      referralThemes: resolveActiveThemes(settings.referralThemes, businessPreset),
      whatsappTemplates: settings.whatsappTemplates ?? DEFAULT_TENANT_SETTINGS.whatsappTemplates,
    };
  } catch {
    return null;
  }
}

export async function generateMetadata({ searchParams }: HomePageProps): Promise<Metadata> {
  const { ref } = await searchParams;
  if (!ref) {
    return {
      title: 'Indike — Clube de Vantagens & Árvore de Prospecção',
      description: 'Prospecção contínua e bonificação direta por indicação.',
    };
  }

  const info = await fetchPublicReferrer(ref);
  if (!info) {
    return { title: 'Indike — Convite não encontrado' };
  }

  const title = `${info.tenantName} — Clube de Vantagens & Indicações`;
  const description = `Convite exclusivo para participar do ${info.tenantName}: indique conhecidos e ganhe bônus direto no Pix ou faça uma simulação sem compromisso.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
      images: [{ url: '/brand/indike-og.png', width: 1200, height: 630, alt: info.tenantName }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/brand/indike-og.png'],
    },
  };
}

export default async function HomePage({ searchParams }: HomePageProps) {
  const { ref, tema } = await searchParams;

  if (ref) {
    const info = await fetchPublicReferrer(ref);
    if (info) {
      return <PublicCaptureView referrer={info} initialTema={tema} />;
    }

    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--color-bg)] p-4">
        <Card className="max-w-md w-full p-6 text-center space-y-4">
          <Badge tone="warning">Link inválido</Badge>
          <h1 className="text-xl font-bold text-[var(--color-text)]">
            Código de indicação não encontrado
          </h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            Verifique se o link foi copiado por completo ou peça um novo convite para quem te indicou.
          </p>
          <div className="flex flex-col gap-2 pt-2">
            <Link
              href="/portal"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 text-sm font-medium text-[var(--color-text-inverse)]"
            >
              Já tenho cadastro (PIN 4 dígitos)
            </Link>
            <Link
              href="/login"
              className="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-4 text-sm font-medium text-[var(--color-text)]"
            >
              Acesso do Consultor
            </Link>
          </div>
        </Card>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--color-bg)] px-4 py-10">
      <div className="max-w-lg w-full space-y-6">
        <Card className="p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <BrandLogo variant="wordmark" heightClass="h-9" priority />
            <Badge tone="primary">Clube de Vantagens</Badge>
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text)]">
              Rede de Indicações &amp; Clube de Vantagens
            </h1>
            <p className="text-sm sm:text-base text-[var(--color-text-muted)]">
              Mapeie a origem de cada contato, acompanhe seu funil comercial e controle suas bonificações.
            </p>
          </div>

          <div className="grid gap-3 pt-2">
            <Link
              href="/login"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-3 text-sm font-medium text-[var(--color-text-inverse)] hover:bg-[var(--color-primary-hover)]"
            >
              <ShieldCheck className="h-4 w-4" />
              Acessar Painel do Consultor
            </Link>
            <Link
              href="/portal"
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-4 py-3 text-sm font-medium text-[var(--color-text)]"
            >
              <KeyRound className="h-4 w-4" />
              Sou Indicador (Entrar com PIN de 4 dígitos)
            </Link>
            <HowItWorksTrigger />
          </div>
        </Card>

        <footer className="space-y-2 text-center text-xs text-[var(--color-text-muted)]">
          <nav aria-label="Links institucionais e LGPD" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <Link href="/faq" className="hover:underline">
              Perguntas Frequentes (FAQ)
            </Link>
            <Link href="/termos" className="hover:underline">
              Termos de Uso
            </Link>
            <Link href="/privacidade" className="hover:underline">
              Privacidade (LGPD)
            </Link>
            <Link href="/cookies" className="hover:underline">
              Cookies
            </Link>
            <a href={SUPPORT_MAILTO} className="font-medium text-[var(--color-primary)] hover:underline">
              Suporte
            </a>
          </nav>
          <p>© {new Date().getFullYear()} Indike · Plataforma independente de gestão de indicações.</p>
        </footer>
      </div>
    </main>
  );
}
