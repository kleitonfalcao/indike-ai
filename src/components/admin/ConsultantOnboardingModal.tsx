'use client';

import { useState, type FormEvent } from 'react';
import { MapPin, ShieldCheck, UserCheck } from 'lucide-react';
import { Button, Card, InputField } from '@/components/ui/Primitives';
import {
  formatCep,
  formatPhone,
  isValidBrazilianPhone,
  isValidCep,
  onlyDigits,
} from '@/lib/masks';
import type { PersonRecord } from '@/types/domain';

interface ConsultantOnboardingModalProps {
  rootPerson: PersonRecord;
  onCompleted: () => Promise<void>;
}

/** Mandatory first-access modal requiring consultant WhatsApp and address (City/State via ViaCEP). */
export function ConsultantOnboardingModal({
  rootPerson,
  onCompleted,
}: ConsultantOnboardingModalProps) {
  const initialPhone =
    rootPerson.phone && !rootPerson.phone.startsWith('00000')
      ? formatPhone(rootPerson.phone)
      : '';

  const [fullName, setFullName] = useState(rootPerson.full_name || '');
  const [phone, setPhone] = useState(initialPhone);
  const [cep, setCep] = useState(formatCep(rootPerson.address?.cep ?? ''));
  const [street, setStreet] = useState(rootPerson.address?.street ?? '');
  const [number, setNumber] = useState(rootPerson.address?.number ?? '');
  const [neighborhood, setNeighborhood] = useState(rootPerson.address?.neighborhood ?? '');
  const [city, setCity] = useState(rootPerson.address?.city ?? '');
  const [state, setState] = useState(rootPerson.address?.state ?? '');
  const [cepLoading, setCepLoading] = useState(false);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  async function handleCepLookup(rawCep: string) {
    const formatted = formatCep(rawCep);
    setCep(formatted);
    const digits = onlyDigits(formatted);
    if (digits.length !== 8) return;

    setCepLoading(true);
    try {
      const res = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
      const data = await res.json();
      if (!data.erro) {
        setStreet(data.logradouro || street);
        setNeighborhood(data.bairro || neighborhood);
        setCity(data.localidade || city);
        setState((data.uf || state).toUpperCase());
      }
    } catch {
      // allow manual entry if ViaCEP is unavailable
    } finally {
      setCepLoading(false);
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');

    if (fullName.trim().length < 3) {
      setError('Informe seu nome completo.');
      return;
    }
    if (!isValidBrazilianPhone(phone)) {
      setError('Informe um WhatsApp válido com DDD: (00) 00000-0000.');
      return;
    }
    if (cep.trim() && !isValidCep(cep)) {
      setError('Informe um CEP válido com 8 dígitos.');
      return;
    }
    if (city.trim().length < 2 || state.trim().length !== 2) {
      setError('Informe sua Cidade e Estado (UF com 2 letras, ex.: PR, SP, SC).');
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch(`/api/v1/people/${rootPerson.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: fullName.trim(),
          phone,
          address: {
            cep: onlyDigits(cep),
            street: street.trim(),
            number: number.trim(),
            complement: rootPerson.address?.complement ?? '',
            neighborhood: neighborhood.trim(),
            city: city.trim(),
            state: state.trim().toUpperCase(),
          },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'Não foi possível salvar seus dados.');
        return;
      }
      await onCompleted();
    } catch {
      setError('Falha de conexão ao salvar seu perfil.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="consultant-onboarding-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto"
    >
      <Card className="w-full max-w-lg p-6 space-y-5 my-auto">
        <div className="space-y-2">
          <div className="flex h-11 w-11 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]">
            <UserCheck className="h-5 w-5" />
          </div>
          <h2 id="consultant-onboarding-title" className="text-lg font-bold text-[var(--color-text)]">
            Complete seu cadastro de consultor
          </h2>
          <p className="text-sm text-[var(--color-text-muted)]">
            Para liberar seu painel, informe seu WhatsApp e localização. Leva menos de 30 segundos.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <InputField
            label="Nome Completo *"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Seu nome completo"
            required
          />

          <InputField
            label="WhatsApp / Telefone *"
            value={phone}
            onChange={(e) => setPhone(formatPhone(e.target.value))}
            placeholder="(00) 00000-0000"
            inputMode="tel"
            required
          />

          <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] p-3.5 space-y-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[var(--color-text)]">
              <MapPin className="h-3.5 w-3.5 text-[var(--color-primary)]" />
              Seu Endereço (CEP automático via ViaCEP)
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              <InputField
                label={cepLoading ? 'CEP (buscando...)' : 'CEP *'}
                value={cep}
                onChange={(e) => handleCepLookup(e.target.value)}
                placeholder="00000-000"
                inputMode="numeric"
                required
              />
              <InputField
                label="Estado (UF) *"
                value={state}
                onChange={(e) => setState(e.target.value.toUpperCase().slice(0, 2))}
                placeholder="Ex.: SC"
                maxLength={2}
                required
              />
            </div>
            <InputField
              label="Cidade *"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Ex.: Joinville"
              required
            />
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <InputField
                  label="Rua / Logradouro"
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="Preenchido pelo CEP"
                />
              </div>
              <InputField
                label="Número"
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                placeholder="Nº"
              />
            </div>
            <InputField
              label="Bairro"
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value)}
              placeholder="Preenchido pelo CEP"
            />
          </div>

          <p className="flex items-start gap-2 text-xs text-[var(--color-text-muted)] leading-relaxed">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--color-success)] mt-0.5" />
            <span>
              Estes dados são usados apenas para suporte técnico, segurança da conta e avisos da sua
              assinatura, conforme nossa Política de Privacidade (LGPD).
            </span>
          </p>

          {error && (
            <div
              role="alert"
              className="rounded-[var(--radius-md)] bg-[var(--color-error-soft)] px-4 py-3 text-sm text-[var(--color-error)]"
            >
              {error}
            </div>
          )}

          <Button type="submit" fullWidth disabled={isSaving}>
            {isSaving ? 'Salvando dados...' : 'Salvar e liberar meu painel'}
          </Button>
        </form>
      </Card>
    </div>
  );
}
