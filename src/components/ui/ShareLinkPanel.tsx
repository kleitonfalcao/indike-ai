'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, ExternalLink, QrCode, Share2 } from 'lucide-react';
import { Button, Card } from '@/components/ui/Primitives';
import {
  buildReferralUrl,
  buildWhatsappShareUrl,
  renderWhatsappTemplate,
} from '@/lib/tree';
import type { WhatsappTemplate } from '@/types/domain';

interface ShareLinkPanelProps {
  referralCode: string;
  ownerName: string;
  tenantName: string;
  companyName?: string;
  templates: WhatsappTemplate[];
  targetPhone?: string;
  compact?: boolean;
}

/** Reusable referral link + QR Code + high-conversion WhatsApp copy templates. */
export function ShareLinkPanel({
  referralCode,
  ownerName,
  tenantName,
  companyName,
  templates,
  targetPhone,
  compact = false,
}: ShareLinkPanelProps) {
  const [origin, setOrigin] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showQr, setShowQr] = useState(!compact);
  const [qrSvg, setQrSvg] = useState('');

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const referralUrl = buildReferralUrl(
    origin || process.env.NEXT_PUBLIC_APP_URL || 'https://indike.vercel.app',
    referralCode,
  );

  useEffect(() => {
    if (!showQr || !referralUrl) return;
    let active = true;
    QRCode.toString(referralUrl, { type: 'svg', margin: 1, width: 168 })
      .then((svg) => {
        if (active) setQrSvg(svg);
      })
      .catch(() => {
        if (active) setQrSvg('');
      });
    return () => {
      active = false;
    };
  }, [showQr, referralUrl]);

  async function copyText(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 2000);
    } catch {
      // Clipboard blocked in non-HTTPS context
    }
  }

  return (
    <div className="space-y-4">
      <Card className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--color-text-muted)]">
              Link exclusivo ({referralCode})
            </p>
            <p className="mt-1 break-all font-mono text-sm text-[var(--color-text)]">
              {referralUrl}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => copyText('link', referralUrl)}>
              {copiedId === 'link' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              {copiedId === 'link' ? 'Copiado' : 'Copiar link'}
            </Button>
            <Button variant="secondary" onClick={() => setShowQr((v) => !v)}>
              <QrCode className="h-4 w-4" />
              {showQr ? 'Ocultar QR' : 'QR Code'}
            </Button>
          </div>
        </div>

        {showQr && qrSvg && (
          <div className="flex flex-col sm:flex-row items-center gap-4 border-t border-[var(--color-border)] pt-3">
            <div
              className="rounded-[var(--radius-md)] bg-white p-2 border border-[var(--color-border)]"
              aria-label="QR Code do link de indicação"
              dangerouslySetInnerHTML={{ __html: qrSvg }}
            />
            <p className="text-sm text-[var(--color-text-muted)]">
              Mostre este QR Code presencialmente para que conhecidos acessem seu convite na hora.
            </p>
          </div>
        )}
      </Card>

      <div className="space-y-2.5">
        <h3 className="text-sm font-semibold text-[var(--color-text)]">
          Mensagens prontas para WhatsApp
        </h3>
        <div className="grid gap-3">
          {templates.map((tpl) => {
            const rendered = renderWhatsappTemplate(tpl.body, {
              name: ownerName,
              link: referralUrl,
              tenantName,
              companyName,
            });
            const waUrl = buildWhatsappShareUrl(rendered, targetPhone);

            return (
              <Card key={tpl.id} className="p-4 space-y-3 bg-[var(--color-surface-elevated)]">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-primary)]">
                  {tpl.title}
                </p>
                <p className="text-sm text-[var(--color-text)] whitespace-pre-line">{rendered}</p>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => copyText(tpl.id, rendered)}>
                    {copiedId === tpl.id ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                    {copiedId === tpl.id ? 'Copiada' : 'Copiar texto'}
                  </Button>
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-[var(--color-text-inverse)] hover:bg-[var(--color-primary-hover)]"
                  >
                    <Share2 className="h-4 w-4" />
                    {targetPhone ? 'Enviar no WhatsApp da pessoa' : 'Enviar no WhatsApp'}
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </div>
  );
}
