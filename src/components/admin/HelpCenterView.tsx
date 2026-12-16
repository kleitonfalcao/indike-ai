'use client';

import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  LayoutDashboard,
  Link2,
  Mail,
  Megaphone,
  Network,
  PlayCircle,
  Settings,
  Wallet,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import { buildFlowchatUrl, SUPPORT_MAILTO } from '@/lib/constants';
import type { AdminTab } from '@/components/admin/AdminTopbar';

interface HelpCenterViewProps {
  onGoToTab: (tab: AdminTab) => void;
  onOpenMyLink: () => void;
}

const YOUTUBE_TUTORIAL_URL = process.env.NEXT_PUBLIC_TUTORIAL_YOUTUBE_URL?.trim() || '';

function toYoutubeEmbedUrl(rawUrl: string): string | null {
  if (!rawUrl) return null;
  const match = rawUrl.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([A-Za-z0-9_-]{11})/,
  );
  if (!match) return null;
  return `https://www.youtube-nocookie.com/embed/${match[1]}?rel=0`;
}

/** Dedicated consultant Help & Training tab with embedded tutorial video slot and quick-start steps. */
export function HelpCenterView({ onGoToTab, onOpenMyLink }: HelpCenterViewProps) {
  const embedUrl = toYoutubeEmbedUrl(YOUTUBE_TUTORIAL_URL);

  const quickSteps: Array<{
    step: string;
    title: string;
    desc: string;
    cta: string;
    onClick: () => void;
  }> = [
    {
      step: '1',
      title: 'Configure sua operação e regra de bônus',
      desc: 'Coloque o nome do seu clube, a administradora que você representa e o bônus padrão.',
      cta: 'Ir para Ajustes',
      onClick: () => onGoToTab('settings'),
    },
    {
      step: '2',
      title: 'Envie seu Link Exclusivo para 5 conhecidos ou parceiros',
      desc: 'Escolha o tema (Imóvel, Veículo, Quitação ou Geral) e dispare no WhatsApp em 1 clique.',
      cta: 'Abrir Meu Link',
      onClick: onOpenMyLink,
    },
    {
      step: '3',
      title: 'Acompanhe quem entrou e fale com os novos leads',
      desc: 'Todo dia pela manhã, olhe os Alertas de Hoje e a Fila de Prospecção no Dashboard.',
      cta: 'Ir para Dashboard',
      onClick: () => onGoToTab('dashboard'),
    },
    {
      step: '4',
      title: 'Registre vendas e dê baixa nos pagamentos de Pix',
      desc: 'Abra a ficha de quem comprou para lançar a carta e controle os vencimentos na aba Pagamentos.',
      cta: 'Ir para Pagamentos',
      onClick: () => onGoToTab('payouts'),
    },
    {
      step: '5',
      title: 'Reaqueça contatos frios e amplie sua rede',
      desc: 'Quem não fechou hoje vai para a Geladeira e pode ser reativado em lotes sem spam.',
      cta: 'Ir para Campanhas',
      onClick: () => onGoToTab('campaigns'),
    },
  ];

  const tabGuide: Array<{ icon: typeof LayoutDashboard; title: string; text: string }> = [
    {
      icon: LayoutDashboard,
      title: 'Dashboard',
      text: 'Resumo dos resultados (Geral, Mensal ou Anual), alertas do dia e fila de quem você precisa chamar.',
    },
    {
      icon: Network,
      title: 'Rede',
      text: 'Todos os seus cadastrados em Lista, Detalhes ou Árvore Visual, com botão "Ver linha" e Impressão A4.',
    },
    {
      icon: Wallet,
      title: 'Pagamentos',
      text: 'Fila cronológica de parcelas de bonificação para copiar a Chave Pix e dar baixa em 1 clique.',
    },
    {
      icon: Megaphone,
      title: 'Campanhas / Lotes',
      text: 'Separa contatos da Geladeira em lotes seguros com Trava Anti-Repetição para WhatsApp ou Flowchat.',
    },
    {
      icon: Settings,
      title: 'Ajustes',
      text: 'Personalize marca, bônus padrão, papéis, modalidades, temas de link, mensagens prontas e backups.',
    },
  ];

  return (
    <div className="space-y-5">
      <Card className="p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Badge tone="primary">
                <BookOpen className="h-3 w-3" /> Central de Ajuda
              </Badge>
            </div>
            <h2 className="text-lg font-bold text-[var(--color-text)]">
              Aprenda a usar o Indike sem complicação
            </h2>
            <p className="text-xs sm:text-sm text-[var(--color-text-muted)]">
              Assista à vídeo-aula passo a passo ou siga os 5 passos abaixo. Nos Ajustes, toque em qualquer ícone{' '}
              <strong>?</strong> para entender para que serve cada campo.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/faq"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3 text-xs font-medium text-[var(--color-text)]"
            >
              <HelpCircle className="h-3.5 w-3.5 text-[var(--color-primary)]" />
              Perguntas Frequentes <ExternalLink className="h-3 w-3" />
            </Link>
            <a
              href={SUPPORT_MAILTO}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-3 text-xs font-medium text-[var(--color-text)]"
            >
              <Mail className="h-3.5 w-3.5 text-[var(--color-primary)]" />
              Falar com Suporte
            </a>
          </div>
        </div>

        {embedUrl ? (
          <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-secondary)] aspect-video">
            <iframe
              src={embedUrl}
              title="Vídeo-aula completa: Como usar o Indike"
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-4">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                <PlayCircle className="h-5 w-5" />
              </div>
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-[var(--color-text)]">
                  Vídeo-aula oficial do Consultor (7 min)
                </p>
                <p className="text-xs text-[var(--color-text-muted)]">
                  O player da vídeo-aula aparecerá automaticamente aqui assim que o link oficial do YouTube for vinculado.
                </p>
              </div>
            </div>
            <Badge tone="neutral">Em breve no ar</Badge>
          </div>
        )}
      </Card>

      <Card className="p-5 space-y-3">
        <h3 className="text-sm font-semibold text-[var(--color-text)] flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-[var(--color-success)]" />
          Primeiros 5 Passos (Comece por aqui)
        </h3>
        <div className="grid gap-2.5">
          {quickSteps.map((item) => (
            <div
              key={item.step}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-3.5"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-full)] bg-[var(--color-primary)] text-xs font-bold text-[var(--color-text-inverse)]">
                  {item.step}
                </span>
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-[var(--color-text)]">{item.title}</p>
                  <p className="text-xs text-[var(--color-text-muted)]">{item.desc}</p>
                </div>
              </div>
              <Button variant="secondary" className="px-3 text-xs shrink-0 self-start sm:self-center" onClick={item.onClick}>
                {item.cta} <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-5 space-y-3">
        <h3 className="text-sm font-semibold text-[var(--color-text)] flex items-center gap-2">
          <Link2 className="h-4 w-4 text-[var(--color-primary)]" />
          Para que serve cada aba do painel
        </h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {tabGuide.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-3.5 space-y-1"
              >
                <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text)]">
                  <Icon className="h-4 w-4 text-[var(--color-primary)]" />
                  {item.title}
                </p>
                <p className="text-xs leading-relaxed text-[var(--color-text-muted)]">{item.text}</p>
              </div>
            );
          })}
        </div>
      </Card>

      <Card className="p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <Badge tone="primary">Integração recomendada · Campanhas / Lotes</Badge>
            <h3 className="text-sm sm:text-base font-semibold text-[var(--color-text)]">
              Turbine seu WhatsApp Web com o FlowChat
            </h3>
            <p className="text-xs leading-relaxed text-[var(--color-text-muted)]">
              Os lotes extraídos em <strong>Campanhas / Lotes</strong> já saem formatados para colar
              direto no <strong>FlowChat</strong> — um CRM para WhatsApp Web com funil Kanban,
              respostas rápidas, automação 24h e disparo seguro em lotes com intervalo anti-bloqueio.
            </p>
          </div>
          <a
            href={buildFlowchatUrl('ajuda')}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-4 text-xs sm:text-sm font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary-soft)]"
          >
            Conhecer o FlowChat (Teste Grátis)
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </Card>
    </div>
  );
}
