'use client';

import { CheckCircle2, Gift, ShieldCheck, TrendingUp } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Badge, Button } from '@/components/ui/Primitives';

import type { BusinessPresetId } from '@/types/domain';

interface PublicInfoModalsProps {
  openModal: 'buyer' | 'referrer' | null;
  businessPreset: BusinessPresetId;
  tenantName: string;
  companyName?: string;
  creditObjectives: string[];
  onClose: () => void;
  onChooseIntent: (intent: 'buyer' | 'referrer') => void;
}

const CONSORTIUM_HIGHLIGHTS = [
  {
    title: 'Fuja dos juros abusivos de financiamento',
    text: 'No consórcio não há juros bancários nem entrada obrigatória — você paga apenas taxa de administração diluída no prazo.',
  },
  {
    title: 'Parcela que cabe no seu bolso',
    text: 'Dá para começar com uma cota menor e evoluir seu patrimônio com planejamento, sem precisar se descapitalizar.',
  },
  {
    title: 'Lance Embutido e uso do FGTS',
    text: 'Possibilidade de usar parte do próprio crédito como lance embutido para acelerar a contemplação — e usar FGTS em imóveis conforme regras vigentes.',
  },
  {
    title: 'Poder de compra à vista e alavancagem',
    text: 'Ao contemplar, você negocia com poder de dinheiro à vista, podendo construir renda passiva (aposentadoria imobiliária) usando o aluguel para ajudar a pagar as parcelas.',
  },
  {
    title: 'Crédito aplicado e venda de cota contemplada',
    text: 'Após contemplar, enquanto você escolhe o bem, o crédito fica aplicado em fundo financeiro rendendo conforme o mercado. Se preferir não adquirir o bem, também existe a possibilidade de negociar/transferir a cota contemplada (mediante aprovação da administradora).',
  },
];

const IDEAL_PROFILES = [
  'Corretores de imóveis',
  'Empresários e comerciantes',
  'Contadores e consultores',
  'Arquitetos e engenheiros',
  'Setor automotivo',
  'Profissionais liberais e pessoas bem relacionadas',
];

const CUSTOM_BUYER_HIGHLIGHTS = [
  {
    title: 'Atendimento consultivo sem compromisso',
    text: 'Converse com um especialista para entender opções, valores e condições ideais para a sua necessidade.',
  },
  {
    title: 'Origem recomendada por quem você conhece',
    text: 'Você recebeu este convite direto de alguém do seu relacionamento — com atendimento prioritário e transparente.',
  },
  {
    title: 'Você também ganha seu link de indicação',
    text: 'Além do atendimento, você recebe seu link exclusivo caso queira indicar conhecidos e receber bonificações via Pix.',
  },
];

/** "Saiba mais" modals adapted to Consortium or Custom White-Label preset on ?ref= pages. */
export function PublicInfoModals({
  openModal,
  businessPreset,
  tenantName,
  companyName,
  creditObjectives,
  onClose,
  onChooseIntent,
}: PublicInfoModalsProps) {
  const isCustom = businessPreset === 'custom';
  const brandLabel = companyName?.trim() || tenantName;
  const buyerHighlights = isCustom ? CUSTOM_BUYER_HIGHLIGHTS : CONSORTIUM_HIGHLIGHTS;

  return (
    <>
      <Modal
        open={openModal === 'buyer'}
        onClose={onClose}
        title={
          isCustom
            ? `Como funciona o atendimento · ${brandLabel}`
            : `Por que planejar com consórcio ${companyName?.trim() ? companyName.trim() : ''}`.trim()
        }
        subtitle={
          isCustom
            ? 'Entenda seu objetivo, compare opções e decida com total transparência.'
            : 'Um jeito inteligente de investir no seu futuro sem pagar juros de banco.'
        }
      >
        <div className="space-y-4 text-sm text-[var(--color-text)]">
          <div className="space-y-3">
            {buyerHighlights.map((item) => (
              <div
                key={item.title}
                className="flex items-start gap-2.5 rounded-[var(--radius-md)] bg-[var(--color-surface-elevated)] p-3.5"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]" />
                <div className="space-y-0.5">
                  <p className="font-semibold text-[var(--color-text)]">{item.title}</p>
                  <p className="text-xs leading-relaxed text-[var(--color-text-muted)]">
                    {item.text}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {creditObjectives.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
                Oportunidades disponíveis nesta operação
              </p>
              <div className="flex flex-wrap gap-1.5">
                {creditObjectives.map((obj) => (
                  <Badge key={obj} tone="neutral">
                    {obj}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          <p className="rounded-[var(--radius-md)] border border-[var(--color-border)] px-3.5 py-2.5 text-xs text-[var(--color-text-muted)]">
            <strong>Transparência:</strong>{' '}
            {isCustom
              ? 'Seu atendimento e avaliação inicial são 100% gratuitos e sem compromisso de contratação.'
              : 'condições, percentuais de lance, rendimento do crédito contemplado e prazos variam conforme o grupo e regulamento da administradora. Sua simulação é 100% gratuita e sem compromisso.'}
          </p>

          <Button
            fullWidth
            onClick={() => {
              onChooseIntent('buyer');
              onClose();
            }}
          >
            <TrendingUp className="h-4 w-4" />
            {isCustom ? 'Quero solicitar atendimento gratuito' : 'Quero fazer minha simulação gratuita'}
          </Button>
        </div>
      </Modal>

      <Modal
        open={openModal === 'referrer'}
        onClose={onClose}
        title="Transforme relacionamentos em oportunidades"
        subtitle={`Programa de Parceiros Indicadores · ${brandLabel}`}
      >
        <div className="space-y-4 text-sm text-[var(--color-text)]">
          <p className="text-[var(--color-text-muted)] leading-relaxed">
            Sua rede de contatos já tem valor. Aqui você pode construir uma{' '}
            <strong className="text-[var(--color-text)]">renda complementar</strong> a partir do
            seu networking — sem precisar abandonar sua atividade principal e{' '}
            <strong className="text-[var(--color-text)]">sem precisar vender</strong>.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-elevated)] p-3.5 space-y-1.5">
              <p className="text-xs font-semibold uppercase text-[var(--color-primary)]">
                Seu papel (Indicador)
              </p>
              <ul className="text-xs text-[var(--color-text-muted)] space-y-1 list-disc pl-4">
                <li>Compartilha seu link exclusivo com conhecidos.</li>
                <li>Abre a conversa sem pressão e com consentimento.</li>
                <li>Não precisa negociar, simular nem fazer atendimento técnico.</li>
              </ul>
            </div>

            <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-elevated)] p-3.5 space-y-1.5">
              <p className="text-xs font-semibold uppercase text-[var(--color-text)]">
                Papel do Consultor
              </p>
              <ul className="text-xs text-[var(--color-text-muted)] space-y-1 list-disc pl-4">
                <li>Apresenta as soluções e faz simulações técnicas.</li>
                <li>Conduz o planejamento e a negociação completa.</li>
                <li>Formaliza a adesão e acompanha o cliente.</li>
              </ul>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
              Como funciona em 4 passos
            </p>
            <ol className="space-y-1.5 text-xs text-[var(--color-text-muted)] list-decimal pl-4">
              <li>Você se cadastra em 30 segundos e recebe seu link exclusivo na hora.</li>
              <li>Envia para pessoas interessadas nas soluções da operação.</li>
              <li>O consultor responsável conduz todo o atendimento técnico.</li>
              <li>
                Quando a indicação fecha e a operação recebe, você recebe sua bonificação via Pix e
                acompanha tudo na Área do Indicador.
              </li>
            </ol>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
              Quem pode participar
            </p>
            <div className="flex flex-wrap gap-1.5">
              {IDEAL_PROFILES.map((profile) => (
                <Badge key={profile} tone="neutral">
                  {profile}
                </Badge>
              ))}
            </div>
          </div>

          <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] p-3.5 space-y-1.5 text-xs text-[var(--color-text-muted)]">
            <p className="flex items-center gap-1.5 font-semibold text-[var(--color-text)]">
              <ShieldCheck className="h-4 w-4 text-[var(--color-primary)]" />
              Transparência e regras de bonificação
            </p>
            <p className="leading-relaxed">
              Não é marketing multinível (MMN): a bonificação é direta (1 para 1) sobre indicações
              fechadas. Para detalhes sobre valores e condições de comissão da parceria, o consultor
              responsável entrará em contato com você após o cadastro. O indicador não deve prometer
              contemplação, aprovação ou prazos.
            </p>
          </div>

          <Button
            fullWidth
            onClick={() => {
              onChooseIntent('referrer');
              onClose();
            }}
          >
            <Gift className="h-4 w-4" />
            Quero gerar meu link de indicação agora
          </Button>
        </div>
      </Modal>
    </>
  );
}
