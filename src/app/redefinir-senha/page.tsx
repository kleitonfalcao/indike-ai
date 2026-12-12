'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, KeyRound, Moon, Sun } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui/Primitives';
import { PasswordField } from '@/components/ui/PasswordField';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { useTheme } from '@/components/ui/ThemeProvider';
import { createSupabaseBrowserClient, isSupabaseConfigured } from '@/lib/supabase/browser';

/** Password recovery screen reached from the Supabase Auth reset email link. */
export default function ResetPasswordPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const configured = isSupabaseConfigured();

  const [isReady, setIsReady] = useState(false);
  const [hasSession, setHasSession] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isSaved, setIsSaved] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!configured) {
      setIsReady(true);
      return;
    }
    const supabase = createSupabaseBrowserClient();
    let isActive = true;

    async function initRecoverySession() {
      const code = new URLSearchParams(window.location.search).get('code');
      if (code) {
        await supabase.auth.exchangeCodeForSession(code);
      }
      const { data } = await supabase.auth.getSession();
      if (isActive) {
        setHasSession(Boolean(data.session));
        setIsReady(true);
      }
    }

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!isActive) return;
      if (event === 'PASSWORD_RECOVERY' || session) {
        setHasSession(true);
        setIsReady(true);
      }
    });

    void initRecoverySession();
    return () => {
      isActive = false;
      listener.subscription.unsubscribe();
    };
  }, [configured]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');

    if (password.length < 6) {
      setError('A nova senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (password !== confirmPassword) {
      setError('As senhas informadas não conferem.');
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        setError('Não foi possível atualizar sua senha. Solicite um novo link de recuperação.');
        return;
      }
      setIsSaved(true);
      setTimeout(() => {
        router.push('/dashboard');
        router.refresh();
      }, 1500);
    } catch {
      setError('Erro de conexão ao salvar nova senha.');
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
            <Badge tone="primary">Recuperação</Badge>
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

        <Card className="p-6 space-y-5">
          {isSaved ? (
            <div className="space-y-3 text-center py-2">
              <CheckCircle2 className="mx-auto h-9 w-9 text-[var(--color-success)]" />
              <h1 className="text-xl font-bold text-[var(--color-text)]">
                Senha atualizada com sucesso
              </h1>
              <p className="text-sm text-[var(--color-text-muted)]">
                Redirecionando você para o painel do consultor...
              </p>
            </div>
          ) : !isReady ? (
            <p className="py-6 text-center text-sm text-[var(--color-text-muted)]">
              Validando seu link de recuperação...
            </p>
          ) : !hasSession ? (
            <div className="space-y-4">
              <h1 className="text-xl font-bold text-[var(--color-text)]">
                Link inválido ou expirado
              </h1>
              <p className="text-sm text-[var(--color-text-muted)]">
                Por segurança, links de redefinição de senha expiram rapidamente ou só podem ser
                usados uma vez. Solicite um novo link na tela de login.
              </p>
              <Link
                href="/login"
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 text-sm font-medium text-[var(--color-text-inverse)]"
              >
                Voltar para o login
              </Link>
            </div>
          ) : (
            <>
              <div className="space-y-1">
                <div className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
                  <KeyRound className="h-5 w-5" />
                </div>
                <h1 className="text-xl font-bold text-[var(--color-text)]">
                  Definir nova senha
                </h1>
                <p className="text-sm text-[var(--color-text-muted)]">
                  Escolha uma nova senha de acesso para seu painel de consultor.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <PasswordField
                  label="Nova senha"
                  placeholder="Mínimo 6 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={6}
                  required
                />

                <PasswordField
                  label="Confirmar nova senha"
                  placeholder="Repita a nova senha"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={6}
                  required
                />

                {error && (
                  <div
                    role="alert"
                    className="rounded-[var(--radius-md)] bg-[var(--color-error-soft)] px-4 py-3 text-sm text-[var(--color-error)]"
                  >
                    {error}
                  </div>
                )}

                <Button type="submit" fullWidth disabled={isLoading}>
                  {isLoading ? 'Salvando...' : 'Salvar nova senha'}
                </Button>
              </form>
            </>
          )}
        </Card>
      </div>
    </main>
  );
}
