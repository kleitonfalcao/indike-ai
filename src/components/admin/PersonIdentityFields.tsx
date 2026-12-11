'use client';

import { InputField, SelectField } from '@/components/ui/Primitives';
import { formatCpf, formatPhone, formatPin } from '@/lib/masks';
import type { PersonRecord } from '@/types/domain';

interface PersonIdentityFieldsProps {
  isEditing: boolean;
  isRoot: boolean;
  currentPersonId: string | null;
  allPeople: PersonRecord[];
  roles: string[];
  values: {
    fullName: string;
    phone: string;
    email: string;
    cpf: string;
    pixKey: string;
    pin: string;
    parentId: string;
    roleName: string;
  };
  errors: Record<string, string>;
  onChange: (patch: Partial<PersonIdentityFieldsProps['values']>) => void;
}

/** Personal data, masks (phone/CPF/PIN), parent origin, and role selector. */
export function PersonIdentityFields({
  isEditing,
  isRoot,
  currentPersonId,
  allPeople,
  roles,
  values,
  errors,
  onChange,
}: PersonIdentityFieldsProps) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <InputField
          label="Nome Completo *"
          value={values.fullName}
          onChange={(e) => onChange({ fullName: e.target.value })}
          error={errors.fullName}
          required
        />
        {!isRoot && (
          <InputField
            label="WhatsApp / Telefone *"
            type="tel"
            placeholder="(00) 00000-0000"
            value={values.phone}
            onChange={(e) => onChange({ phone: formatPhone(e.target.value) })}
            error={errors.phone}
            required
          />
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <InputField
          label="E-mail"
          type="email"
          value={values.email}
          onChange={(e) => onChange({ email: e.target.value })}
          error={errors.email}
        />
        <InputField
          label="CPF"
          placeholder="000.000.000-00"
          value={values.cpf}
          onChange={(e) => onChange({ cpf: formatCpf(e.target.value) })}
          error={errors.cpf}
        />
        <InputField
          label="Chave Pix"
          value={values.pixKey}
          onChange={(e) => onChange({ pixKey: e.target.value })}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {!isRoot && (
          <SelectField
            label="Origem (Indicado por)"
            value={values.parentId}
            onChange={(e) => onChange({ parentId: e.target.value })}
          >
            {allPeople
              .filter((candidate) => candidate.id !== currentPersonId)
              .map((candidate) => (
                <option key={candidate.id} value={candidate.id}>
                  {candidate.full_name} ({candidate.referral_code})
                </option>
              ))}
          </SelectField>
        )}
        <SelectField
          label="Nomenclatura / Papel"
          value={values.roleName}
          onChange={(e) => onChange({ roleName: e.target.value })}
        >
          {roles.map((role) => (
            <option key={role} value={role}>
              {role}
            </option>
          ))}
        </SelectField>
        <InputField
          label="PIN do Indicador (4 números)"
          type="password"
          inputMode="numeric"
          maxLength={4}
          placeholder={isEditing ? 'Redefinir (opcional)' : 'Opcional (4 números)'}
          value={values.pin}
          onChange={(e) => onChange({ pin: formatPin(e.target.value) })}
          error={errors.pin}
        />
      </div>
    </div>
  );
}
