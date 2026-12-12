import type { Metadata } from 'next';
import { LegalPageLayout } from '@/components/legal/LegalPageLayout';

export const metadata: Metadata = {
  title: 'Termos de Uso — Indike',
  description: 'Condições de uso da plataforma Indike para consultores e indicadores.',
};

export default function TermsOfUsePage() {
  return (
    <LegalPageLayout title="Termos de Uso" updatedAt="12/12/2026" activePath="/termos">
      <section className="space-y-2">
        <h2 className="text-base font-semibold">1. Objeto e Natureza da Plataforma</h2>
        <p className="text-[var(--color-text-muted)]">
          O <strong>Indike</strong> é uma plataforma tecnológica (SaaS) de organização de rede de
          indicações, funil comercial e controle financeiro de bonificações diretas{' '}
          <strong>(1 para 1)</strong>. O Indike <strong>não é</strong> um sistema de Marketing
          Multinível (MMN), não promete ganhos em cascata, não é instituição financeira e não
          substitui nem representa oficialmente nenhuma administradora de consórcios.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">2. Responsabilidades do Consultor</h2>
        <ul className="list-disc pl-5 space-y-1.5 text-[var(--color-text-muted)]">
          <li>
            Definir regras transparentes de bonificação e honrar diretamente via Pix os pagamentos
            combinados com seus indicadores após o fechamento e recebimento de sua comissão.
          </li>
          <li>
            Utilizar mensagens éticas em conformidade com as normas do setor de consórcios (vedadas
            promessas de contemplação garantida, aprovação imediata ou propaganda enganosa).
          </li>
          <li>
            Respeitar a LGPD ao coletar, armazenar e abordar contatos, evitando práticas de spam ou
            envio não autorizado.
          </li>
          <li>
            Manter suas credenciais de acesso em sigilo e realizar backups periódicos (JSON/CSV).
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">3. Participação dos Indicadores</h2>
        <p className="text-[var(--color-text-muted)]">
          A participação como indicador é voluntária e sem vínculo empregatício. Eventuais
          bonificações estão condicionadas à efetiva contratação da cota pelo indicado e ao
          recebimento da comissão pelo consultor responsável; em caso de cancelamento ou
          inadimplência da cota, parcelas futuras de bônus podem ser pausadas ou estornadas conforme
          regras informadas pelo consultor.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">4. Licença de Uso, Período de Teste e Renovação</h2>
        <p className="text-[var(--color-text-muted)]">
          O acesso ao painel administrativo pode iniciar com período de degustação/teste, sendo
          necessária a ativação ou renovação do plano vigente para continuidade após o vencimento.
          Em caso de vencimento ou suspensão, o acesso de edição ao painel fica temporariamente
          bloqueado enquanto os dados cadastrados permanecem preservados.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">5. Propriedade Intelectual e Atualizações</h2>
        <p className="text-[var(--color-text-muted)]">
          O código, a interface, o design e a marca Indike pertencem aos seus titulares. Estes
          Termos podem ser atualizados periodicamente para refletir evoluções legais ou técnicas da
          plataforma.
        </p>
      </section>
    </LegalPageLayout>
  );
}
