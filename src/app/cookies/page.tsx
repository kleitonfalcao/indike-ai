import type { Metadata } from 'next';
import { LegalPageLayout } from '@/components/legal/LegalPageLayout';

export const metadata: Metadata = {
  title: 'Política de Cookies — Indike',
  description: 'Transparência sobre os cookies estritamente necessários utilizados no Indike.',
};

export default function CookiesPolicyPage() {
  return (
    <LegalPageLayout
      title="Política de Cookies"
      updatedAt="12/12/2026"
      activePath="/cookies"
    >
      <section className="space-y-2">
        <h2 className="text-base font-semibold">1. O que são cookies?</h2>
        <p className="text-[var(--color-text-muted)]">
          Cookies são pequenos arquivos armazenados no seu navegador para manter o funcionamento
          seguro da aplicação, como manter sua sessão autenticada enquanto você navega entre as
          abas do painel.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">2. Quais cookies o Indike utiliza?</h2>
        <p className="text-[var(--color-text-muted)]">
          O Indike utiliza <strong>exclusivamente cookies e armazenamento local estritamente necessários</strong>:
        </p>
        <div className="overflow-x-auto rounded-[var(--radius-md)] border border-[var(--color-border)]">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[var(--color-border)] bg-[var(--color-surface-elevated)]">
                <th className="px-3.5 py-2.5 font-semibold">Categoria</th>
                <th className="px-3.5 py-2.5 font-semibold">Finalidade</th>
                <th className="px-3.5 py-2.5 font-semibold">Obrigatório?</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)] text-[var(--color-text-muted)]">
              <tr>
                <td className="px-3.5 py-2.5 font-medium text-[var(--color-text)]">
                  Autenticação (Supabase Auth)
                </td>
                <td className="px-3.5 py-2.5">
                  Manter o consultor logado com segurança em cookies protegidos para acessar seu
                  painel isolado.
                </td>
                <td className="px-3.5 py-2.5">Sim (essencial)</td>
              </tr>
              <tr>
                <td className="px-3.5 py-2.5 font-medium text-[var(--color-text)]">
                  Preferência de Tema (<code className="font-mono">indike-theme</code>)
                </td>
                <td className="px-3.5 py-2.5">
                  Lembrar sua escolha entre Modo Claro e Modo Escuro no navegador.
                </td>
                <td className="px-3.5 py-2.5">Funcional</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">3. Sem Cookies de Publicidade ou Rastreamento</h2>
        <p className="text-[var(--color-text-muted)]">
          O Indike <strong>não utiliza</strong> cookies de anúncios, remarketing ou rastreamento
          comportamental de terceiros. Por utilizar apenas cookies estritamente necessários ao
          funcionamento do serviço, o uso está alinhado às diretrizes da Autoridade Nacional de
          Proteção de Dados (ANPD).
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-base font-semibold">4. Gerenciamento no Navegador</h2>
        <p className="text-[var(--color-text-muted)]">
          Você pode limpar ou bloquear cookies a qualquer momento nas configurações do seu navegador;
          contudo, desabilitar os cookies essenciais de autenticação impedirá o login no painel do
          consultor.
        </p>
      </section>
    </LegalPageLayout>
  );
}
