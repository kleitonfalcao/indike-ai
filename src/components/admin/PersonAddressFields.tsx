'use client';

import { useState } from 'react';
import { ChevronDown, ChevronUp, Search } from 'lucide-react';
import { Button, Card, InputField, SelectField } from '@/components/ui/Primitives';
import { formatCep, onlyDigits } from '@/lib/masks';
import type { CustomFieldDefinition, PersonAddress } from '@/types/domain';

interface PersonAddressFieldsProps {
  address: PersonAddress;
  cepError?: string;
  onAddressChange: (next: PersonAddress) => void;
  customFields: CustomFieldDefinition[];
  customData: Record<string, string | boolean>;
  onCustomDataChange: (next: Record<string, string | boolean>) => void;
}

/** Expandable ViaCEP address section + tenant dynamic custom fields. */
export function PersonAddressFields({
  address,
  cepError,
  onAddressChange,
  customFields,
  customData,
  onCustomDataChange,
}: PersonAddressFieldsProps) {
  const [showAddress, setShowAddress] = useState(
    Boolean(address.cep || address.street),
  );
  const [cepLoading, setCepLoading] = useState(false);

  async function lookupViaCep(rawCep: string) {
    const digits = onlyDigits(rawCep);
    if (digits.length !== 8) return;
    setCepLoading(true);
    try {
      const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
      const data = await response.json();
      if (!data.erro) {
        onAddressChange({
          ...address,
          cep: formatCep(digits),
          street: data.logradouro || address.street || '',
          neighborhood: data.bairro || address.neighborhood || '',
          city: data.localidade || address.city || '',
          state: data.uf || address.state || '',
        });
      }
    } catch {
      // Allow manual fallback
    } finally {
      setCepLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card className="p-4 space-y-3">
        <button
          type="button"
          onClick={() => setShowAddress((v) => !v)}
          className="flex w-full items-center justify-between text-sm font-medium cursor-pointer"
        >
          <span>Endereço Completo (CEP automático via ViaCEP)</span>
          {showAddress ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>

        {showAddress && (
          <div className="space-y-3 pt-2 border-t border-[var(--color-border)]">
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <InputField
                  label="CEP"
                  placeholder="00000-000"
                  value={address.cep ?? ''}
                  onChange={(e) => {
                    const formatted = formatCep(e.target.value);
                    onAddressChange({ ...address, cep: formatted });
                    if (onlyDigits(formatted).length === 8) {
                      lookupViaCep(formatted);
                    }
                  }}
                  error={cepError}
                />
              </div>
              <Button
                variant="secondary"
                disabled={cepLoading}
                onClick={() => lookupViaCep(address.cep ?? '')}
              >
                <Search className="h-4 w-4" />
                {cepLoading ? 'Buscando...' : 'Buscar CEP'}
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <InputField
                  label="Rua / Logradouro"
                  value={address.street ?? ''}
                  onChange={(e) => onAddressChange({ ...address, street: e.target.value })}
                />
              </div>
              <InputField
                label="Número"
                value={address.number ?? ''}
                onChange={(e) => onAddressChange({ ...address, number: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <InputField
                label="Complemento"
                value={address.complement ?? ''}
                onChange={(e) => onAddressChange({ ...address, complement: e.target.value })}
              />
              <InputField
                label="Bairro"
                value={address.neighborhood ?? ''}
                onChange={(e) => onAddressChange({ ...address, neighborhood: e.target.value })}
              />
              <InputField
                label="Cidade / UF"
                value={
                  address.city
                    ? `${address.city}${address.state ? ` - ${address.state}` : ''}`
                    : ''
                }
                onChange={(e) => {
                  const [city, state] = e.target.value.split(' - ');
                  onAddressChange({ ...address, city: city ?? '', state: state ?? address.state });
                }}
              />
            </div>
          </div>
        )}
      </Card>

      {customFields.length > 0 && (
        <Card className="p-4 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-text-muted)]">
            Campos Personalizados
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {customFields.map((field) => {
              if (field.type === 'checkbox') {
                return (
                  <label key={field.id} className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(customData[field.id])}
                      onChange={(e) =>
                        onCustomDataChange({ ...customData, [field.id]: e.target.checked })
                      }
                      className="h-5 w-5 accent-[var(--color-primary)]"
                    />
                    {field.label}
                  </label>
                );
              }
              if (field.type === 'select') {
                return (
                  <SelectField
                    key={field.id}
                    label={field.label}
                    value={String(customData[field.id] ?? '')}
                    onChange={(e) =>
                      onCustomDataChange({ ...customData, [field.id]: e.target.value })
                    }
                  >
                    <option value="">Selecione...</option>
                    {(field.options ?? []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </SelectField>
                );
              }
              return (
                <InputField
                  key={field.id}
                  label={field.label}
                  value={String(customData[field.id] ?? '')}
                  onChange={(e) =>
                    onCustomDataChange({ ...customData, [field.id]: e.target.value })
                  }
                />
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}
