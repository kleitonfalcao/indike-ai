import type { Metadata } from 'next';
import { LegalPageLayout } from '@/components/legal/LegalPageLayout';
import { SUPPORT_MAILTO } from '@/lib/constants';

export const metadata: Metadata = {
  title: 'Política de Privacidade (LGPD) — Indike',
  description: 'Como o Indike coleta, protege e trata dados pessoais em conformidade com a LGPD.',
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPageLayout
      title="Política de Privacidade (LGPD)"
      updatedAt="12/12/2026"
      activePath="/privacidade"
    >
      <section className="space-y-2">
        <h2 className="text-base font-semibold">1. Papéis no Tratamento de Dados</h2>
        <p className="text-[var(--color-text-muted)]">
          Esta Política explica como o <strong>Indike</strong> trata dados pessoais em conformidade
          com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018 — LGPD). Cada consultor
          assinante atua como <strong>Controlador</strong> dos dados de sua rede de indicados e
          leads, enquanto a plataforma Indike atua como <strong>Operadora</strong> técnica da
          infraestrutura isolada de banco de dados.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">2. Dados Coletados e Finalidades</h2>
        <ul className="list-disc pl-5 space-y-1.5 text-[var(--color-text-muted)]">
          <li>
            <strong>Consultores (conta do painel):</strong> nome, e-mail, senha criptografada,
            telefone opcional e preferências de operação, usados para autenticação, gestão da conta
            e controle da assinatura.
          </li>
          <li>
            <strong>Indicadores e Leads (fluxo ?ref=ID):</strong> nome completo, WhatsApp, PIN de
            4 dígitos (armazenado apenas como hash irreversível <code className="font-mono">scrypt</code>),
            chave Pix opcional, objetivo/faixa de crédito e dados complementares inseridos no
            atendimento (e-mail, CPF e endereço via ViaCEP), usados exclusivamente para mapear a
            origem da indicação, realizar simulações solicitadas e controlar bonificações via Pix.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">3. Bases Legais (Art. 7º da LGPD)</h2>
        <p className="text-[var(--color-text-muted)]">
          O tratamento ocorre mediante <strong>consentimento explícito</strong> do titular no ato do
          cadastro, <strong>execução de contrato ou procedimentos preliminares</strong> (simulação
          de consórcio e pagamento de bonificação) e <strong>legítimo interesse</strong> para
          prevenção a fraudes, deduplicação de indicações e segurança da plataforma.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">4. Segurança, Isolamento e Armazenamento</h2>
        <ul className="list-disc pl-5 space-y-1.5 text-[var(--color-text-muted)]">
          <li>
            Todos os dados trafegam via HTTPS/TLS e ficam armazenados em PostgreSQL gerenciado com{' '}
            <strong>Row Level Security (RLS)</strong> ativo em 100% das tabelas, garantindo que
            nenhum consultor acesse a base de outro.
          </li>
          <li>
            Os links públicos (<code className="font-mono">?ref=ID</code>) não expõem nomes
            pessoais, telefones, CPFs nem chaves Pix de terceiros.
          </li>
          <li>
            Senhas e PINs nunca são armazenados em texto puro. Não comercializamos nem cedemos sua
            base de contatos a terceiros.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">5. Retenção e Direitos do Titular (Art. 18)</h2>
        <p className="text-[var(--color-text-muted)]">
          Você pode solicitar a qualquer momento: confirmação da existência de tratamento, acesso,
          correção de dados incompletos, anonimização ou eliminação de dados tratados com
          consentimento, portabilidade (exportação JSON/CSV) e revogação do consentimento. Os
          pedidos podem ser direcionados diretamente ao consultor responsável pela operação ou pelo
          nosso canal oficial de{' '}
          <a href={SUPPORT_MAILTO} className="font-medium text-[var(--color-primary)] underline">
            Suporte e Privacidade
          </a>
          .
        </p>
      </section>
    </LegalPageLayout>
  );
}
