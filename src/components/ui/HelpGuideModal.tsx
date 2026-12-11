'use client';

import { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  GitFork,
  HelpCircle,
  Megaphone,
  Snowflake,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { Button, Card } from '@/components/ui/Primitives';
import { Modal } from '@/components/ui/Modal';

interface HelpGuideModalProps {
  open: boolean;
  initialMode?: 'overview' | 'guide';
  onClose: () => void;
}

const OVERVIEW_PILLARS = [
  {
    icon: Sparkles,
    title: '1. Seu link gera leads e novos indicadores',
    body: 'Você envia seu link no WhatsApp. Quem abre escolhe: pedir simulação de consórcio ou gerar o próprio link em 30 segundos para indicar conhecidos.',
  },
  {
    icon: GitFork,
    title: '2. Árvore infinita — bônus direto (1 para 1)',
    body: 'Não é MMN nem pirâmide. O sistema mapeia quem indicou quem sem limite de níveis, e o bônus via Pix vai direto para quem gerou o comprador.',
  },
  {
    icon: Snowflake,
    title: '3. Nunca mais perca um contato frio',
    body: 'Quem não fechou hoje vai para a Geladeira com data de retorno (+30/60/90 dias) e volta sozinho para sua fila quando chegar a hora certa.',
  },
  {
    icon: Wallet,
    title: '4. Financeiro e Pix sem planilhas',
    body: 'Registre múltiplas cartas por cliente, parcele bônus em 1x a 12x (ou % da comissão) e dê baixa em cada pagamento direto pela aba Pagamentos.',
  },
];

const SYSTEM_MAP = [
  {
    area: 'Dashboard',
    summary: 'KPIs por período (Geral, Mensal, Anual) clicáveis + Fila de Prospecção do dia.',
  },
  {
    area: 'Rede (Lista, Detalhes e Árvore)',
    summary: 'Filtros Ativos / Geladeira / Tags, paginação, busca global, restauração de Arquivados e árvore visual expansível.',
  },
  {
    area: 'Pagamentos (Financeiro)',
    summary: 'Todas as bonificações ordenadas por data de vencimento, com cópia do Pix e check de pago em 1 clique.',
  },
  {
    area: 'Campanhas / Lotes',
    summary: 'Filtre leads frios ou ativos, divida em lotes seguros, copie no padrão exato do Flowchat ou faça disparo 1-a-1 no WhatsApp.',
  },
  {
    area: 'Portal do Indicador (/portal)',
    summary: 'Seus indicadores entram com WhatsApp + PIN de 4 números para pegar o link, QR Code e acompanhar bônus a receber.',
  },
  {
    area: 'Ajustes White-Label',
    summary: 'Personalize operação ({OPERACAO}), empresa/administradora ({EMPRESA}), regra padrão de bônus, papéis, campos extras, copys e backup JSON/CSV.',
  },
];

/** Compact "Como Funciona" pitch modal + full System Feature Map guide. */
export function HelpGuideModal({
  open,
  initialMode = 'overview',
  onClose,
}: HelpGuideModalProps) {
  const [mode, setMode] = useState<'overview' | 'guide'>(initialMode);

  useEffect(() => {
    if (open) setMode(initialMode);
  }, [open, initialMode]);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'overview' ? 'Como funciona o Indike?' : 'Guia do Sistema — Mapa de Funcionalidades'}
      subtitle={
        mode === 'overview'
          ? 'Feito para consultores nunca mais ficarem sem contatos qualificados para abordar.'
          : 'Visão rápida de onde encontrar e como usar cada recurso no seu dia a dia.'
      }
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="flex gap-2 border-b border-[var(--color-border)] pb-3">
          <button
            type="button"
            onClick={() => setMode('overview')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-md)] px-3 text-xs font-medium border cursor-pointer ${
              mode === 'overview'
                ? 'bg-[var(--color-primary)] text-[var(--color-text-inverse)] border-transparent'
                : 'bg-[var(--color-surface-elevated)] text-[var(--color-text)] border-[var(--color-border)]'
            }`}
          >
            <HelpCircle className="h-4 w-4" />
            Resumo (Como funciona)
          </button>
          <button
            type="button"
            onClick={() => setMode('guide')}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--radius-md)] px-3 text-xs font-medium border cursor-pointer ${
              mode === 'guide'
                ? 'bg-[var(--color-primary)] text-[var(--color-text-inverse)] border-transparent'
                : 'bg-[var(--color-surface-elevated)] text-[var(--color-text)] border-[var(--color-border)]'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            Mapa do Sistema
          </button>
        </div>

        {mode === 'overview' ? (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {OVERVIEW_PILLARS.map((item) => {
                const Icon = item.icon;
                return (
                  <Card key={item.title} className="p-4 bg-[var(--color-surface-elevated)] space-y-1.5">
                    <Icon className="h-4 w-4 text-[var(--color-primary)]" />
                    <h3 className="text-sm font-semibold text-[var(--color-text)]">{item.title}</h3>
                    <p className="text-xs text-[var(--color-text-muted)]">{item.body}</p>
                  </Card>
                );
              })}
            </div>
            <Card className="p-3.5 bg-[var(--color-primary-soft)] border-[var(--color-primary)] text-xs text-[var(--color-text)] flex items-start gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--color-primary)] mt-0.5" />
              <span>
                <strong>Resumo:</strong> você para de correr atrás de contatos frios e cria uma máquina contínua de indicações organizadas, com mensagens prontas para WhatsApp e controle total de pagamentos.
              </span>
            </Card>
          </div>
        ) : (
          <div className="space-y-2.5">
            {SYSTEM_MAP.map((entry) => (
              <Card key={entry.area} className="p-3.5 flex items-start gap-3">
                <Megaphone className="h-4 w-4 shrink-0 text-[var(--color-primary)] mt-0.5" />
                <div className="space-y-0.5">
                  <h3 className="text-sm font-semibold text-[var(--color-text)]">{entry.area}</h3>
                  <p className="text-xs text-[var(--color-text-muted)]">{entry.summary}</p>
                </div>
              </Card>
            ))}
          </div>
        )}

        <div className="flex justify-end pt-1">
          <Button onClick={onClose}>Entendi, fechar</Button>
        </div>
      </div>
    </Modal>
  );
}
