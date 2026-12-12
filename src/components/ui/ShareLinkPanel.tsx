'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, ChevronDown, ChevronUp, Copy, ExternalLink, QrCode, Share2 } from 'lucide-react';
import { Button, Card } from '@/components/ui/Primitives';
import {
  buildReferralUrl,
  buildWhatsappShareUrl,
  renderWhatsappTemplate,
} from '@/lib/tree';
import { resolveTemplatesForTheme } from '@/lib/referralThemes';
import type { ReferralThemeItem, WhatsappTemplate } from '@/types/domain';

interface ShareLinkPanelProps {
  referralCode: string;
  ownerName: string;
  tenantName: string;
  companyName?: string;
  themes?: ReferralThemeItem[];
  templates: WhatsappTemplate[];
  targetPhone?: string;
  compact?: boolean;
  initialVisibleCount?: number;
}

/** Reusable referral link + QR Code + configurable thematic WhatsApp copy templates. */
export function ShareLinkPanel({
  referralCode,
  ownerName,
  tenantName,
  companyName,
  themes = [],
  templates,
  targetPhone,
  compact = false,
  initialVisibleCount = 3,
}: ShareLinkPanelProps) {
  const [origin, setOrigin] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showQr, setShowQr] = useState(!compact);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [showAllTemplates, setShowAllTemplates] = useState(false);
  const [selectedThemeId, setSelectedThemeId] = useState<string>('geral');

  const activeThemes = themes.filter((item) => item.enabled);
  const activeSelectedTheme =
    activeThemes.find((item) => item.id === selectedThemeId) ?? null;

  const allDisplayTemplates = resolveTemplatesForTheme(
    templates,
    activeSelectedTheme ? activeSelectedTheme.id : 'geral',
  );

  const visibleTemplates = showAllTemplates
    ? allDisplayTemplates
    : allDisplayTemplates.slice(0, initialVisibleCount);
  const hiddenCount = Math.max(0, allDisplayTemplates.length - initialVisibleCount);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const baseReferralUrl = buildReferralUrl(
    origin || process.env.NEXT_PUBLIC_APP_URL || 'https://indike.vercel.app',
    referralCode,
  );
  const referralUrl = activeSelectedTheme
    ? `${baseReferralUrl}&tema=${encodeURIComponent(activeSelectedTheme.id)}`
    : baseReferralUrl;

  useEffect(() => {
    if (!showQr || !referralUrl) return;
    let active = true;
    QRCode.toDataURL(referralUrl, { margin: 1, width: 168 })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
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
        {activeThemes.length > 0 && (
          <div className="space-y-2 border-b border-[var(--color-border)] pb-3">
            <p className="text-xs font-medium text-[var(--color-text-muted)]">
              Foco do link (personaliza a página e prioriza mensagens vinculadas ao tema):
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedThemeId('geral')}
                className={`min-h-[36px] rounded-[var(--radius-full)] px-3 text-xs font-medium border transition-colors cursor-pointer ${
                  !activeSelectedTheme
                    ? 'bg-[var(--color-primary)] text-[var(--color-text-inverse)] border-transparent'
                    : 'bg-[var(--color-surface-elevated)] text-[var(--color-text)] border-[var(--color-border)]'
                }`}
              >
                Geral
              </button>
              {activeThemes.map((themeItem) => (
                <button
                  key={themeItem.id}
                  type="button"
                  onClick={() => setSelectedThemeId(themeItem.id)}
                  className={`min-h-[36px] rounded-[var(--radius-full)] px-3 text-xs font-medium border transition-colors cursor-pointer ${
                    activeSelectedTheme?.id === themeItem.id
                      ? 'bg-[var(--color-primary)] text-[var(--color-text-inverse)] border-transparent'
                      : 'bg-[var(--color-surface-elevated)] text-[var(--color-text)] border-[var(--color-border)]'
                  }`}
                >
                  {themeItem.label}
                </button>
              ))}
            </div>
          </div>
        )}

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

        {showQr && qrDataUrl && (
          <div className="flex flex-col sm:flex-row items-center gap-4 border-t border-[var(--color-border)] pt-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrDataUrl}
              width={168}
              height={168}
              alt="QR Code do link de indicação"
              className="rounded-[var(--radius-md)] bg-white p-2 border border-[var(--color-border)]"
            />
            <p className="text-sm text-[var(--color-text-muted)]">
              Mostre este QR Code presencialmente para que conhecidos acessem seu convite na hora.
            </p>
          </div>
        )}
      </Card>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-[var(--color-text)]">
            Mensagens prontas para WhatsApp
          </h3>
          {hiddenCount > 0 && !showAllTemplates && (
            <span className="text-xs text-[var(--color-text-muted)]">
              Mostrando {visibleTemplates.length} de {allDisplayTemplates.length}
            </span>
          )}
        </div>
        <div className="grid gap-3">
          {visibleTemplates.map((tpl) => {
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

        {hiddenCount > 0 && (
          <Button
            type="button"
            variant="secondary"
            fullWidth
            onClick={() => setShowAllTemplates((prev) => !prev)}
          >
            {showAllTemplates ? (
              <>
                <ChevronUp className="h-4 w-4" />
                Mostrar menos mensagens
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4" />
                Ver mais {hiddenCount} {hiddenCount === 1 ? 'mensagem' : 'mensagens'}
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
