'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Download, KeyRound, Upload } from 'lucide-react';
import { HelpTip } from '@/components/ui/HelpTip';
import { Button, Card } from '@/components/ui/Primitives';
import { PasswordField } from '@/components/ui/PasswordField';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';

const MAX_IMPORT_FILE_BYTES = 2 * 1024 * 1024;

interface SettingsBackupSectionProps {
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

/** Backup export/import (.JSON / .CSV) and Consultant Password update section. */
export function SettingsBackupSection({
  onRefresh,
  onToast,
}: SettingsBackupSectionProps) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passError, setPassError] = useState('');
  const [isUpdatingPass, setIsUpdatingPass] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  async function handleExportJson() {
    const response = await fetch('/api/v1/backup?format=json');
    const json = await response.json();
    if (!response.ok) {
      onToast('Erro ao gerar backup JSON.');
      return;
    }
    const blob = new Blob([JSON.stringify(json.data, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `indike-backup-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    onToast('Backup .JSON baixado.');
  }

  function handleExportCsv() {
    window.location.href = '/api/v1/backup?format=csv';
    onToast('Relatório .CSV gerado.');
  }

  async function handleImportJson(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.json')) {
      onToast('Selecione um arquivo de backup válido no formato .JSON.');
      event.target.value = '';
      return;
    }
    if (file.size > MAX_IMPORT_FILE_BYTES) {
      onToast('O arquivo .JSON excede o limite máximo de 2 MB.');
      event.target.value = '';
      return;
    }
    setIsImporting(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const response = await fetch('/api/v1/backup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed),
      });
      const json = await response.json();
      if (!response.ok) {
        onToast(json.error || 'Erro ao importar JSON.');
      } else {
        await onRefresh();
        onToast(json.message || 'Backup importado com sucesso.');
      }
    } catch {
      onToast('Arquivo .JSON inválido.');
    } finally {
      setIsImporting(false);
      event.target.value = '';
    }
  }

  async function handleChangePassword(event: FormEvent) {
    event.preventDefault();
    setPassError('');
    if (newPassword.length < 6) {
      setPassError('A nova senha precisa ter no mínimo 6 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPassError('As senhas não conferem.');
      return;
    }
    setIsUpdatingPass(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        setPassError(error.message);
        return;
      }
      setNewPassword('');
      setConfirmPassword('');
      onToast('Senha do consultor atualizada com segurança.');
    } catch {
      setPassError('Não foi possível atualizar a senha agora.');
    } finally {
      setIsUpdatingPass(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card className="p-5 space-y-4">
        <div>
          <div className="flex items-center gap-1.5">
            <h3 className="text-base font-semibold text-[var(--color-text)]">
              Backup &amp; Portabilidade
            </h3>
            <HelpTip
              title="Backup & Portabilidade"
              description="Salva uma cópia de segurança de toda a sua carteira no seu computador. O .JSON permite restaurar tudo depois no Indike; o .CSV abre direto no Excel ou Google Planilhas."
              example="Recomendamos baixar um backup .JSON uma vez por mês."
            />
          </div>
          <p className="text-xs text-[var(--color-text-muted)]">
            Exporte toda a base em .JSON, gere planilhas .CSV ou importe backups anteriores.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={handleExportJson}>
            <Download className="h-4 w-4" />
            Exportar .JSON
          </Button>
          <Button variant="secondary" onClick={handleExportCsv}>
            <Download className="h-4 w-4" />
            Exportar .CSV
          </Button>
          <label className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-4 text-sm font-medium cursor-pointer hover:bg-[var(--color-border)]">
            <Upload className="h-4 w-4" />
            {isImporting ? 'Importando...' : 'Importar .JSON'}
            <input
              type="file"
              accept="application/json,.json"
              onChange={handleImportJson}
              disabled={isImporting}
              className="hidden"
            />
          </label>
        </div>
      </Card>

      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-[var(--color-primary)]" />
          <h3 className="text-base font-semibold text-[var(--color-text)]">
            Alterar Senha do Painel
          </h3>
          <HelpTip
            title="Alterar Senha do Painel"
            description="Atualiza a senha que você usa para entrar como consultor. Não altera o PIN de 4 dígitos dos seus indicadores."
          />
        </div>
        <form onSubmit={handleChangePassword} className="space-y-3">
          <PasswordField
            label="Nova senha"
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            autoComplete="new-password"
            required
          />
          <PasswordField
            label="Confirmar nova senha"
            minLength={6}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            autoComplete="new-password"
            error={passError}
            required
          />
          <Button type="submit" variant="secondary" disabled={isUpdatingPass}>
            {isUpdatingPass ? 'Atualizando...' : 'Atualizar senha'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
