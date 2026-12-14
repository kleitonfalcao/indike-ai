const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/**
 * Verify a Cloudflare Turnstile token on the server when TURNSTILE_SECRET_KEY is configured.
 * Gracefully allows requests when Turnstile is not yet enabled in environment variables.
 */
export async function verifyTurnstileToken(
  token: string | undefined | null,
  remoteIp: string,
): Promise<{ ok: boolean; error?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) {
    return { ok: true };
  }

  const trimmed = (token ?? '').trim();
  if (!trimmed) {
    return {
      ok: false,
      error: 'Conclua a verificação de segurança da Cloudflare antes de continuar.',
    };
  }

  try {
    const form = new URLSearchParams();
    form.set('secret', secret);
    form.set('response', trimmed);
    if (remoteIp && remoteIp !== 'unknown') {
      form.set('remoteip', remoteIp);
    }

    const res = await fetch(VERIFY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      return {
        ok: false,
        error: 'Não foi possível validar a verificação de segurança. Tente novamente.',
      };
    }

    const data = (await res.json()) as { success?: boolean };
    if (!data.success) {
      return {
        ok: false,
        error: 'Verificação de segurança expirada ou inválida. Tente novamente.',
      };
    }

    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Falha ao validar a verificação de segurança. Tente novamente em instantes.',
    };
  }
}
