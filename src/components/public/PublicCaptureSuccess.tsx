'use client';

import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/ui/Primitives';
import { ShareLinkPanel } from '@/components/ui/ShareLinkPanel';
import type { ReferralThemeItem, WhatsappTemplate } from '@/types/domain';

export interface RegistrationResult {
  referralCode: string;
  firstName: string;
  tenantName: string;
  companyName?: string;
  isDuplicate: boolean;
  referralThemes?: ReferralThemeItem[];
  whatsappTemplates: WhatsappTemplate[];
}

interface PublicCaptureSuccessProps {
  result: RegistrationResult;
}

/** Confirmation view shown immediately after ?ref=CODE public registration. */
export function PublicCaptureSuccess({ result }: PublicCaptureSuccessProps) {
  return (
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
          Guarde seu <strong className="text-[var(--color-text)]">PIN de 4 dígitos</strong>: você
          pode voltar em{' '}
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
        themes={result.referralThemes}
        templates={result.whatsappTemplates}
      />
    </section>
  );
}
