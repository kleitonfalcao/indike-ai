/**
 * Translate raw Supabase Auth error messages into clear Brazilian Portuguese copy.
 */
export function translateAuthError(rawMessage: string | undefined, fallback: string): string {
  const msg = (rawMessage ?? '').trim();
  const lower = msg.toLowerCase();
  if (!lower) return fallback;

  const waitMatch = lower.match(/after\s+(\d+)\s+second/);
  if (waitMatch) {
    const secs = Number(waitMatch[1]);
    return `Por segurança, aguarde ${secs} segundo${secs === 1 ? '' : 's'} antes de solicitar outro e-mail. Confira sua caixa de entrada e a pasta de spam — o e-mail anterior já foi enviado.`;
  }

  if (lower.includes('email not confirmed')) {
    return 'Seu e-mail ainda não foi confirmado. Abra sua caixa de entrada (ou pasta de spam) e clique no link de validação que enviamos.';
  }

  if (lower.includes('invalid login credentials')) {
    return 'E-mail ou senha incorretos.';
  }

  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return 'Este e-mail já está cadastrado. Volte para o login ou clique em "Esqueci minha senha".';
  }

  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Muitas tentativas em sequência. Aguarde alguns minutos e tente novamente.';
  }

  if (lower.includes('password should be at least') || lower.includes('weak password')) {
    return 'A senha precisa ter pelo menos 6 caracteres.';
  }

  if (lower.includes('captcha')) {
    return 'Conclua a verificação de segurança da Cloudflare e tente novamente.';
  }

  if (lower.includes('unable to validate email') || lower.includes('invalid email')) {
    return 'Informe um endereço de e-mail válido.';
  }

  return fallback;
}
