'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Save,
  UserCheck,
} from 'lucide-react';
import { Badge, Button, Card, InputField } from '@/components/ui/Primitives';
import {
  formatCep,
  formatCpf,
  formatPhone,
  isValidCep,
  isValidCpf,
  isValidEmail,
  onlyDigits,
} from '@/lib/masks';
import type { PersonAddress, ReferrerProfileData } from '@/types/domain';

interface ReferrerProfileSectionProps {
  authPhone: string;
  authPin: string;
  initialRef?: string;
  profile: ReferrerProfileData;
  pendingBonusTotal: number;
  openSignal?: number;
  onUpdated: (data: {
    firstName: string;
    hasPixKey: boolean;
    profile: ReferrerProfileData;
  }) => void;
}

/** Self-service profile form inside /portal synced directly to the consultant's CRM card. */
export function ReferrerProfileSection({
  authPhone,
  authPin,
  initialRef,
  profile,
  pendingBonusTotal,
  openSignal = 0,
  onUpdated,
}: ReferrerProfileSectionProps) {
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const needsPixAlert = pendingBonusTotal > 0 && !profile.pixKey.trim();
  const [isOpen, setIsOpen] = useState(needsPixAlert);

  useEffect(() => {
    if (openSignal <= 0) return;
    setIsOpen(true);
    window.requestAnimationFrame(() => {
      sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, [openSignal]);

  const [fullName, setFullName] = useState(profile.fullName);
  const [email, setEmail] = useState(profile.email);
  const [cpf, setCpf] = useState(profile.cpf ? formatCpf(profile.cpf) : '');
  const [pixKey, setPixKey] = useState(profile.pixKey);
  const [address, setAddress] = useState<PersonAddress>(profile.address ?? {});

  const [cepLoading, setCepLoading] = useState(false);
  const [cepFeedback, setCepFeedback] = useState('');
  const [error, setError] = useState('');
  const [savedMsg, setSavedMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const hasAddress = Boolean(address.cep && address.street && address.city);
  const filledCount = [
    Boolean(fullName.trim()),
    Boolean(profile.phone),
    Boolean(email.trim()),
    Boolean(cpf.trim()),
    Boolean(pixKey.trim()),
    hasAddress,
  ].filter(Boolean).length;

  async function handleCepBlur() {
    const digits = onlyDigits(address.cep ?? '');
    if (digits.length !== 8) return;
    setCepLoading(true);
    setCepFeedback('');
    try {
      const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
      const data = await response.json();
      if (data.erro) {
        setCepFeedback('CEP não encontrado. Preencha manualmente.');
        return;
      }
      setAddress((prev) => ({
        ...prev,
        cep: formatCep(digits),
        street: data.logradouro || prev.street || '',
        neighborhood: data.bairro || prev.neighborhood || '',
        city: data.localidade || prev.city || '',
        state: data.uf || prev.state || '',
      }));
      setCepFeedback('Endereço preenchido automaticamente.');
    } catch {
      setCepFeedback('Não foi possível consultar o CEP agora.');
    } finally {
      setCepLoading(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setSavedMsg('');

    if (fullName.trim().length < 3) {
      setError('Informe seu nome completo.');
      return;
    }
    if (email.trim() && !isValidEmail(email)) {
      setError('Informe um e-mail válido.');
      return;
    }
    if (cpf.trim() && !isValidCpf(cpf)) {
      setError('CPF inválido (verifique os números digitados).');
      return;
    }
    if (address.cep && !isValidCep(address.cep)) {
      setError('CEP deve ter 8 números.');
      return;
    }

    setIsSaving(true);
    try {
      const response = await fetch('/api/v1/public/portal', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone: authPhone,
          pin: authPin,
          ref: initialRef,
          full_name: fullName.trim(),
          email: email.trim() || null,
          cpf: cpf.trim() || null,
          pix_key: pixKey.trim() || null,
          address,
        }),
      });
      const json = await response.json();
      if (!response.ok) {
        setError(json.error || 'Não foi possível salvar seus dados.');
        return;
      }
      onUpdated(json.data);
      setSavedMsg('Dados salvos e enviados automaticamente para o seu consultor!');
    } catch {
      setError('Erro de conexão ao salvar seus dados.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div ref={sectionRef} id="meus-dados">
      <Card className="overflow-hidden">
      {needsPixAlert && (
        <div className="flex items-center gap-2 border-b border-[var(--color-border)] bg-[var(--color-warning-soft)] px-4 py-3 text-xs text-[var(--color-text)]">
          <AlertCircle className="h-4 w-4 shrink-0 text-[var(--color-warning)]" />
          <span>
            <strong>Você tem bônus a receber!</strong> Cadastre sua Chave Pix abaixo para agilizar
            o pagamento.
          </span>
        </div>
      )}

      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex w-full min-h-[56px] items-center justify-between gap-3 px-5 py-4 text-left cursor-pointer hover:bg-[var(--color-surface-elevated)] transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
            <UserCheck className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-[var(--color-text)]">Meus Dados Cadastrais</p>
            <p className="text-xs text-[var(--color-text-muted)]">
              Mantenha seu Pix, E-mail, CPF e Endereço atualizados para seu consultor.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Badge tone={filledCount === 6 ? 'success' : 'neutral'}>
            {filledCount === 6 ? 'Completo' : `${filledCount}/6`}
          </Badge>
          {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </div>
      </button>

      {isOpen && (
        <form
          onSubmit={handleSubmit}
          className="border-t border-[var(--color-border)] p-5 space-y-4"
          noValidate
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <InputField
              label="Nome completo *"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
            <InputField
              label="WhatsApp cadastrado"
              value={formatPhone(profile.phone)}
              disabled
              hint="Usado no seu acesso — peça ao consultor se precisar alterar."
            />
            <InputField
              label="E-mail"
              type="email"
              placeholder="seuemail@dominio.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <InputField
              label="CPF"
              inputMode="numeric"
              placeholder="000.000.000-00"
              value={cpf}
              onChange={(e) => setCpf(formatCpf(e.target.value))}
            />
            <div className="sm:col-span-2">
              <InputField
                label="Chave Pix (para recebimento de bonificações)"
                placeholder="CPF, e-mail, telefone ou chave aleatória"
                value={pixKey}
                onChange={(e) => setPixKey(e.target.value)}
              />
            </div>
          </div>

          <div className="rounded-[var(--radius-md)] bg-[var(--color-surface-elevated)] p-4 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
              Endereço Completo (CEP automático)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <InputField
                label="CEP"
                inputMode="numeric"
                placeholder="00000-000"
                value={address.cep ?? ''}
                onChange={(e) => setAddress((prev) => ({ ...prev, cep: formatCep(e.target.value) }))}
                onBlur={handleCepBlur}
                hint={cepLoading ? 'Buscando CEP...' : cepFeedback || 'Digite o CEP primeiro.'}
              />
              <div className="sm:col-span-2">
                <InputField
                  label="Rua / Logradouro"
                  value={address.street ?? ''}
                  onChange={(e) => setAddress((prev) => ({ ...prev, street: e.target.value }))}
                />
              </div>
              <InputField
                label="Número"
                value={address.number ?? ''}
                onChange={(e) => setAddress((prev) => ({ ...prev, number: e.target.value }))}
              />
              <div className="sm:col-span-2">
                <InputField
                  label="Complemento"
                  placeholder="Apto, bloco, referência..."
                  value={address.complement ?? ''}
                  onChange={(e) => setAddress((prev) => ({ ...prev, complement: e.target.value }))}
                />
              </div>
              <InputField
                label="Bairro"
                value={address.neighborhood ?? ''}
                onChange={(e) =>
                  setAddress((prev) => ({ ...prev, neighborhood: e.target.value }))
                }
              />
              <InputField
                label="Cidade"
                value={address.city ?? ''}
                onChange={(e) => setAddress((prev) => ({ ...prev, city: e.target.value }))}
              />
              <InputField
                label="UF"
                maxLength={2}
                placeholder="SC"
                value={address.state ?? ''}
                onChange={(e) =>
                  setAddress((prev) => ({ ...prev, state: e.target.value.toUpperCase() }))
                }
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-[var(--radius-md)] bg-[var(--color-error-soft)] px-4 py-3 text-sm text-[var(--color-error)]"
            >
              {error}
            </div>
          )}

          {savedMsg && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-success-soft)] px-4 py-3 text-sm text-[var(--color-success)]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              {savedMsg}
            </div>
          )}

          <Button type="submit" fullWidth disabled={isSaving}>
            <Save className="h-4 w-4" />
            {isSaving ? 'Salvando seus dados...' : 'Salvar meus dados cadastrais'}
          </Button>
        </form>
      )}
      </Card>
    </div>
  );
}
