import type { Metadata } from 'next';
import { LegalPageLayout } from '@/components/legal/LegalPageLayout';
import { FaqAccordion, type FaqItem } from '@/components/legal/FaqAccordion';

export const metadata: Metadata = {
  title: 'Perguntas Frequentes (FAQ) — Indike',
  description: 'Respostas diretas sobre como funciona o Indike para consultores e indicadores.',
};

const CONSULTANT_FAQ: FaqItem[] = [
  {
    question: 'O Indike é um sistema de Marketing Multinível (MMN) ou pirâmide?',
    answer:
      'Não! A árvore existe apenas para mapear a origem de cada contato em níveis ilimitados para você nunca ficar sem leads qualificados. A bonificação financeira é sempre direta (1 para 1): apenas quem indicou o comprador recebe o bônus via Pix.',
  },
  {
    question: 'Meus contatos e clientes ficam isolados de outros consultores?',
    answer:
      'Sim. Cada consultor possui um ambiente exclusivo no banco PostgreSQL protegido por Row Level Security (RLS). Nenhum outro consultor consegue ver sua árvore, suas vendas, seus clientes ou seus ajustes.',
  },
  {
    question: 'Posso usar com qualquer administradora de consórcio?',
    answer:
      'Sim! Em Ajustes você define o nome da sua operação ({OPERACAO}), a empresa/administradora que representa ({EMPRESA}), ativa ou personaliza as modalidades de crédito e edita todas as mensagens de WhatsApp.',
  },
  {
    question: 'Como funciona o parcelamento de bônus (ex.: 1x única ou 10x da comissão)?',
    answer:
      'Você define uma regra padrão nos Ajustes (Valor Fixo, % sobre a Carta ou % sobre a Comissão recebida) e ainda pode personalizar venda por venda de 1x a 12x. Todas as parcelas aparecem em ordem de vencimento na aba Pagamentos com cópia do Pix e check de pago em 1 clique.',
  },
  {
    question: 'O que acontece se um cliente cancelar a cota ou ficar inadimplente?',
    answer:
      'Dentro da venda você muda o status para "Inadimplente / Pausada" ou "Cancelada". Ao cancelar, todas as parcelas futuras pendentes são estornadas automaticamente, preservando o histórico exato das parcelas que já foram pagas.',
  },
  {
    question: 'Qual a diferença entre colocar na Geladeira e Arquivar uma pessoa?',
    answer:
      'A Geladeira (estágio Frio / Sem Interesse) é para contatos reais que não compraram agora: eles saem da fila de hoje, continuam na contagem de indicações e na árvore, e voltam sozinhos na data de recontato (+30/+60/+90d) ou podem ser extraídos em lotes para o Flowchat. Arquivar serve para cadastros de teste, spam ou pedidos de exclusão (podendo ser desarquivados em Rede → Arquivados).',
  },
];

const REFERRER_FAQ: FaqItem[] = [
  {
    question: 'Preciso saber vender consórcio para indicar e ganhar bônus?',
    answer:
      'Não! Você só compartilha seu link exclusivo no WhatsApp. Todo o atendimento, simulação e contratação ficam por conta do consultor especialista.',
  },
  {
    question: 'Para que serve o PIN de 4 números no cadastro?',
    answer:
      'É uma senha curta de apenas 4 dígitos para você acessar a Área do Indicador (/portal) sempre que quiser recuperar seu link, mostrar seu QR Code, copiar mensagens prontas ou ver seu saldo de bônus a receber e já pagos.',
  },
  {
    question: 'Quando recebo a bonificação via Pix?',
    answer:
      'A bonificação é liberada quando a pessoa que entrou pelo seu link fecha a contratação e o consultor recebe a comissão da administradora, podendo ser paga em parcela única ou parcelada conforme as regras combinadas com o consultor.',
  },
  {
    question: 'E se eu perder meu link exclusivo depois de fechar a página?',
    answer:
      'Basta acessar a página inicial do Indike, clicar em "Sou Indicador (Entrar com PIN de 4 dígitos)" e informar seu WhatsApp + PIN para recuperar seu link e QR Code na hora.',
  },
];

export default function FaqPage() {
  return (
    <LegalPageLayout
      title="Perguntas Frequentes (FAQ)"
      updatedAt="12/12/2026"
      activePath="/faq"
    >
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[var(--color-text)]">
          Para Consultores (Gestão &amp; Operação)
        </h2>
        <FaqAccordion items={CONSULTANT_FAQ} />
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold text-[var(--color-text)]">
          Para Indicadores (Clube de Vantagens)
        </h2>
        <FaqAccordion items={REFERRER_FAQ} />
      </section>
    </LegalPageLayout>
  );
}
