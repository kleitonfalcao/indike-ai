'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AlertTriangle, Lock, Moon, Sun } from 'lucide-react';
import { Badge, Button, Card, InputField } from '@/components/ui/Primitives';
import { PasswordField } from '@/components/ui/PasswordField';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useTheme } from '@/components/ui/ThemeProvider';
import { SignupConfirmCard } from '@/components/auth/SignupConfirmCard';
import { TurnstileWidget, isTurnstileEnabled } from '@/components/ui/TurnstileWidget';
import { translateAuthError } from '@/lib/authErrors';
import {
  createSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabase/browser';

export default function LoginPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const configured = isSupabaseConfigured();

  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [pendingConfirmEmail, setPendingConfirmEmail] = useState<string | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [acceptedLegal, setAcceptedLegal] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaResetKey, setCaptchaResetKey] = useState(0);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const turnstileActive = isTurnstileEnabled();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('confirmed') === '1') {
      setInfo('E-mail confirmado com sucesso! Agora informe seu e-mail e senha para entrar no painel.');
    }
  }, []);

  async function handleResendConfirmation(): Promise<string | null> {
    if (!pendingConfirmEmail) return null;
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: resendErr } = await supabase.auth.resend({
        type: 'signup',
        email: pendingConfirmEmail,
        options: {
          emailRedirectTo: `${window.location.origin}/login?confirmed=1`,
        },
      });
      if (resendErr) {
        return translateAuthError(
          resendErr.message,
          'Não foi possível reenviar agora. Aguarde um instante e tente novamente.',
        );
      }
      return null;
    } catch {
      return 'Não foi possível conectar ao servidor de autenticação.';
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setInfo('');

    if (!configured) {
      setError('Configure o arquivo .env.local com as credenciais do Supabase primeiro.');
      return;
    }

    if (mode === 'signup' && !acceptedLegal) {
      setError('Marque a caixa de aceite dos Termos de Uso, Privacidade e Cookies para criar sua conta.');
      return;
    }

    if (turnstileActive && !captchaToken) {
      setError('Aguarde ou conclua a verificação de segurança da Cloudflare para continuar.');
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (mode === 'forgot') {
        const redirectTo = `${window.location.origin}/redefinir-senha`;
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo,
          ...(captchaToken ? { captchaToken } : {}),
        });
        if (resetError) {
          setError(
            translateAuthError(
              resetError.message,
              'Não foi possível enviar o link de recuperação. Confira o e-mail e tente novamente.',
            ),
          );
          setCaptchaResetKey((k) => k + 1);
          return;
        }
        setInfo(
          'Se este e-mail estiver cadastrado, enviamos um link de recuperação. Confira sua caixa de entrada e a pasta de spam.',
        );
        setCaptchaResetKey((k) => k + 1);
        return;
      }
      if (mode === 'login') {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
          options: captchaToken ? { captchaToken } : undefined,
        });
        if (signInError) {
          setError(translateAuthError(signInError.message, 'E-mail ou senha incorretos.'));
          setCaptchaResetKey((k) => k + 1);
          return;
        }
        const nextParam = new URLSearchParams(window.location.search).get('next');
        const safeNext =
          nextParam && nextParam.startsWith('/') && !nextParam.startsWith('//')
            ? nextParam
            : '/dashboard';
        router.push(safeNext);
        router.refresh();
      } else {
        const normalizedEmail = email.trim();
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/login?confirmed=1`,
            ...(captchaToken ? { captchaToken } : {}),
            data: {
              full_name: fullName.trim() || 'Consultor Principal',
              lgpd_accepted_at: new Date().toISOString(),
              terms_version: '2026-12',
            },
          },
        });
        if (signUpError) {
          setError(
            translateAuthError(
              signUpError.message,
              'Não foi possível concluir o cadastro. Verifique seus dados e tente novamente.',
            ),
          );
          setCaptchaResetKey((k) => k + 1);
          return;
        }
        if (data.session) {
          router.push('/dashboard');
          router.refresh();
        } else if (
          data.user &&
          Array.isArray(data.user.identities) &&
          data.user.identities.length === 0
        ) {
          setError(
            'Este e-mail já possui cadastro. Volte para o login ou clique em "Esqueci minha senha".',
          );
          setMode('login');
        } else {
          setPendingConfirmEmail(normalizedEmail);
        }
      }
    } catch {
      setError('Não foi possível conectar ao servidor de autenticação.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--color-bg)] px-4 py-8">
      <div className="w-full max-w-md space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BrandLogo variant="wordmark" heightClass="h-8" priority />
            <Badge tone="primary">Consultor</Badge>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Alternar tema claro ou escuro"
            className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>

        {!configured && (
          <Card className="p-4 bg-[var(--color-warning-soft)] border-[var(--color-warning)] space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-warning)]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              Configuração pendente do Supabase
            </div>
            <p className="text-xs text-[var(--color-text)]">
              Copie <code className="font-mono">.env.example</code> para{' '}
              <code className="font-mono">.env.local</code>, preencha as chaves do seu projeto Supabase e execute{' '}
              <code className="font-mono">supabase/migrations/001_initial_schema.sql</code>.
            </p>
          </Card>
        )}

        {pendingConfirmEmail ? (
          <SignupConfirmCard
            email={pendingConfirmEmail}
            onResend={handleResendConfirmation}
            onGoToLogin={() => {
              setPendingConfirmEmail(null);
              setMode('login');
              setError('');
              setInfo('Após clicar no link enviado ao seu e-mail, digite sua senha abaixo para entrar.');
            }}
          />
        ) : (
        <Card className="p-6 space-y-5">
          <div className="space-y-1">
            <div className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
              <Lock className="h-5 w-5" />
            </div>
            <h1 className="text-xl font-bold text-[var(--color-text)]">
              {mode === 'login'
                ? 'Entrar no painel'
                : mode === 'signup'
                  ? 'Criar conta de consultor'
                  : 'Recuperar senha'}
            </h1>
            <p className="text-sm text-[var(--color-text-muted)]">
              {mode === 'login'
                ? 'Gerencie sua árvore de indicações, vendas e bonificações.'
                : mode === 'signup'
                  ? 'No primeiro acesso seu ambiente Indike e link raiz são criados automaticamente.'
                  : 'Informe seu e-mail cadastrado para receber o link de redefinição de senha.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <InputField
                label="Seu nome"
                placeholder="Ex.: Kleiton Silva"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            )}

            <InputField
              label="E-mail"
              type="email"
              placeholder="consultor@dominio.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />

            {mode !== 'forgot' && (
              <div className="space-y-1.5">
                <PasswordField
                  label="Senha"
                  placeholder="Mínimo 6 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  minLength={6}
                  required
                />
                {mode === 'login' && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        setError('');
                        setInfo('');
                      }}
                      className="text-xs font-medium text-[var(--color-primary)] hover:underline cursor-pointer py-1"
                    >
                      Esqueci minha senha
                    </button>
                  </div>
                )}
              </div>
            )}

            {mode === 'signup' && (
              <label className="flex items-start gap-3 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-3 text-xs text-[var(--color-text-muted)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={acceptedLegal}
                  onChange={(e) => {
                    setAcceptedLegal(e.target.checked);
                    if (e.target.checked && error.includes('Termos de Uso')) setError('');
                  }}
                  required
                  className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--color-primary)]"
                />
                <span className="leading-relaxed">
                  Li e concordo com os{' '}
                  <Link href="/termos" target="_blank" rel="noopener noreferrer" className="font-medium text-[var(--color-primary)] underline">Termos de Uso</Link>, a{' '}
                  <Link href="/privacidade" target="_blank" rel="noopener noreferrer" className="font-medium text-[var(--color-primary)] underline">Política de Privacidade (LGPD)</Link> e a{' '}
                  <Link href="/cookies" target="_blank" rel="noopener noreferrer" className="font-medium text-[var(--color-primary)] underline">Política de Cookies</Link>.
                </span>
              </label>
            )}

            <TurnstileWidget onToken={setCaptchaToken} resetKey={captchaResetKey} />

            {error && (
              <div
                role="alert"
                className="rounded-[var(--radius-md)] bg-[var(--color-error-soft)] px-4 py-3 text-sm text-[var(--color-error)]"
              >
                {error}
              </div>
            )}

            {info && (
              <div className="rounded-[var(--radius-md)] bg-[var(--color-success-soft)] px-4 py-3 text-sm text-[var(--color-success)]">
                {info}
              </div>
            )}

            <Button type="submit" fullWidth disabled={isLoading}>
              {isLoading
                ? 'Aguarde...'
                : mode === 'login'
                  ? 'Entrar no painel'
                  : mode === 'signup'
                    ? 'Criar minha conta'
                    : 'Enviar link de recuperação'}
            </Button>

            {mode === 'login' && (
              <p className="text-center text-xs text-[var(--color-text-muted)] leading-relaxed">
                Ao entrar, você concorda com nossos{' '}
                <Link href="/termos" target="_blank" rel="noopener noreferrer" className="underline hover:text-[var(--color-primary)]">Termos</Link>,{' '}
                <Link href="/privacidade" target="_blank" rel="noopener noreferrer" className="underline hover:text-[var(--color-primary)]">Privacidade</Link> e{' '}
                <Link href="/cookies" target="_blank" rel="noopener noreferrer" className="underline hover:text-[var(--color-primary)]">Cookies</Link>.
              </p>
            )}
          </form>

          <div className="flex flex-col gap-2 border-t border-[var(--color-border)] pt-4 text-center text-sm">
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'signup' : 'login');
                setError('');
                setInfo('');
                setCaptchaResetKey((k) => k + 1);
              }}
              className="min-h-[44px] text-[var(--color-primary)] font-medium cursor-pointer"
            >
              {mode === 'login'
                ? 'Primeiro acesso? Criar conta do consultor'
                : 'Voltar para o login'}
            </button>
            <Link href="/portal" className="text-xs text-[var(--color-text-muted)] underline">
              Sou indicador — entrar com PIN de 4 dígitos
            </Link>
            <Link href="/faq" className="text-xs text-[var(--color-text-muted)] hover:underline">
              Dúvidas? Acesse as Perguntas Frequentes (FAQ)
            </Link>
          </div>
        </Card>
        )}
      </div>
    </main>
  );
}
