import type { Metadata } from 'next';
import { ThemeProvider } from '@/components/ui/ThemeProvider';
import './globals.css';

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://indike-ai.vercel.app';

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: 'Indike — Clube de Vantagens & Árvore de Prospecção',
  description:
    'Indique conhecidos, acompanhe suas bonificações e simule crédito planejado sem burocracia.',
  openGraph: {
    title: 'Indike — Clube de Vantagens & Indicações',
    description:
      'Indique conhecidos, acompanhe suas bonificações e simule crédito planejado sem burocracia.',
    images: [{ url: '/brand/indike-og.png', width: 1200, height: 630, alt: 'Indike' }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Indike — Clube de Vantagens & Indicações',
    images: ['/brand/indike-og.png'],
  },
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
