import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { NextResponse } from 'next/server';
import {
  createSupabaseAdminClient,
  createSupabaseServerClient,
} from '@/lib/supabase/server';
import { apiError } from '@/lib/server/api';

/** Check whether an email matches the server-only SUPER_ADMIN_EMAIL env var (supports comma list). */
export function isSuperAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const configured = process.env.SUPER_ADMIN_EMAIL ?? '';
  const allowed = configured
    .split(',')
    .map((entry) => entry.trim().replace(/^['"]|['"]$/g, '').trim().toLowerCase())
    .filter(Boolean);
  if (allowed.length === 0) return false;
  return allowed.includes(email.trim().toLowerCase());
}

/** Check whether SUPER_ADMIN_EMAIL has any non-empty value configured in this runtime. */
export function isSuperAdminConfigured(): boolean {
  return Boolean(process.env.SUPER_ADMIN_EMAIL?.trim());
}

export interface SuperAdminContext {
  user: User;
  adminClient: SupabaseClient;
}

/** Verify authenticated session belongs to the configured Super Admin. */
export async function requireSuperAdmin(): Promise<
  { ok: true; ctx: SuperAdminContext } | { ok: false; response: NextResponse }
> {
  try {
    const supabase = await createSupabaseServerClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (error || !user) {
      return { ok: false, response: apiError('Não autenticado.', 401) };
    }
    if (!isSuperAdminEmail(user.email)) {
      return { ok: false, response: apiError('Acesso restrito ao Super Admin.', 403) };
    }

    const adminClient = createSupabaseAdminClient();
    return { ok: true, ctx: { user, adminClient } };
  } catch {
    return {
      ok: false,
      response: apiError('Erro ao validar permissão de Super Admin.', 500),
    };
  }
}
