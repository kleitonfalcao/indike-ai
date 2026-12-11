import type { Metadata } from 'next';
import { ThemeProvider } from '@/components/ui/ThemeProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'Indike — Clube de Vantagens & Árvore de Prospecção',
  description:
    'Indique conhecidos, acompanhe suas bonificações e simule crédito planejado sem burocracia.',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR" data-theme="light">
      <body>
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
