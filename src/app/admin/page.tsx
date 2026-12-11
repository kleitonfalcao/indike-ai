import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { isSuperAdminEmail } from '@/lib/server/superAdmin';
import { SuperAdminView } from '@/components/admin/SuperAdminView';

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
    redirect('/login');
  }

  if (!isSuperAdminEmail(user.email)) {
    redirect('/dashboard');
  }

  return <SuperAdminView />;
}
