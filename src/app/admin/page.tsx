import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import {
  isSuperAdminConfigured,
  isSuperAdminEmail,
} from '@/lib/server/superAdmin';
import { SuperAdminView } from '@/components/admin/SuperAdminView';
import { Badge, Card } from '@/components/ui/Primitives';

export const dynamic = 'force-dynamic';

export default async function SuperAdminPage() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    redirect('/login');
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?next=/admin');
  }

  if (!isSuperAdminEmail(user.email)) {
    const hasEnv = isSuperAdminConfigured();
    return (
      <main className="flex min-h-screen items-center justify-center bg-[var(--color-bg)] px-4 py-8">
        <Card className="max-w-md w-full p-6 space-y-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-[var(--color-warning)]" />
            <Badge tone="warning">Acesso restrito</Badge>
          </div>
          <h1 className="text-lg font-bold text-[var(--color-text)]">
            Esta conta não tem permissão de Super Admin
          </h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            Você está conectado como <strong className="text-[var(--color-text)]">{user.email}</strong>.
          </p>
          <p className="rounded-[var(--radius-md)] bg-[var(--color-surface-elevated)] p-3 text-xs text-[var(--color-text-muted)]">
            {hasEnv
              ? 'A variável SUPER_ADMIN_EMAIL está configurada neste ambiente, mas o e-mail salvo nela não coincide com o e-mail logado acima.'
              : 'A variável SUPER_ADMIN_EMAIL ainda não está disponível neste ambiente (verifique se está marcada em Production na Vercel e faça um Redeploy).'}
          </p>
          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 text-sm font-medium text-[var(--color-text-inverse)]"
          >
            Voltar ao meu painel
          </Link>
        </Card>
      </main>
    );
  }

  return <SuperAdminView />;
}
