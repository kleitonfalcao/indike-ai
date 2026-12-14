'use client';

import { useEffect, useState } from 'react';
import { MailCheck, RefreshCw } from 'lucide-react';
import { Button, Card } from '@/components/ui/Primitives';

interface SignupConfirmCardProps {
  email: string;
  onResend: () => Promise<string | null>;
  onGoToLogin: () => void;
}

/** Dedicated post-signup screen instructing the new consultant to validate their email. */
export function SignupConfirmCard({
  email,
  onResend,
  onGoToLogin,
}: SignupConfirmCardProps) {
  const [cooldown, setCooldown] = useState(60);
  const [isResending, setIsResending] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [resendError, setResendError] = useState('');

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldown]);

  async function handleResend() {
    setFeedback('');
    setResendError('');
    setIsResending(true);
    try {
      const errMsg = await onResend();
      if (errMsg) {
        setResendError(errMsg);
      } else {
        setFeedback('Novo e-mail de confirmação enviado! Confira sua caixa de entrada e a pasta de spam.');
        setCooldown(60);
      }
    } finally {
      setIsResending(false);
    }
  }

  return (
    <Card className="p-6 space-y-5">
      <div className="space-y-2 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[var(--radius-full)] bg-[var(--color-success-soft)] text-[var(--color-success)]">
          <MailCheck className="h-6 w-6" />
        </div>
        <h1 className="text-xl font-bold text-[var(--color-text)]">
          Quase lá! Confirme seu e-mail
        </h1>
        <p className="text-sm text-[var(--color-text-muted)] leading-relaxed">
          Enviamos um link de validação para{' '}
          <strong className="text-[var(--color-text)] break-all">{email}</strong>.
        </p>
      </div>

      <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-4 text-xs text-[var(--color-text-muted)] space-y-1.5 leading-relaxed">
        <p className="font-semibold text-[var(--color-text)]">Próximos passos:</p>
        <p>1. Abra sua caixa de entrada (se não encontrar em 1 minuto, verifique a pasta de Spam / Lixo Eletrônico).</p>
        <p>2. Clique no link de confirmação dentro do e-mail para ativar sua conta.</p>
        <p>3. Volte aqui e entre com seu e-mail e senha para acessar o painel.</p>
      </div>

      {resendError && (
        <div
          role="alert"
          className="rounded-[var(--radius-md)] bg-[var(--color-error-soft)] px-4 py-3 text-sm text-[var(--color-error)]"
        >
          {resendError}
        </div>
      )}

      {feedback && (
        <div className="rounded-[var(--radius-md)] bg-[var(--color-success-soft)] px-4 py-3 text-sm text-[var(--color-success)]">
          {feedback}
        </div>
      )}

      <div className="space-y-2.5">
        <Button type="button" fullWidth onClick={onGoToLogin}>
          Já confirmei meu e-mail — ir para o Login
        </Button>

        <Button
          type="button"
          variant="secondary"
          fullWidth
          disabled={cooldown > 0 || isResending}
          onClick={handleResend}
        >
          <RefreshCw className={`h-4 w-4 ${isResending ? 'animate-spin' : ''}`} />
          {isResending
            ? 'Reenviando...'
            : cooldown > 0
              ? `Reenviar e-mail em ${cooldown}s`
              : 'Não recebeu? Reenviar e-mail de confirmação'}
        </Button>
      </div>
    </Card>
  );
}
