import { z } from 'zod';
import {
  isValidBrazilianPhone,
  isValidCep,
  isValidCpf,
  isValidPin,
  onlyDigits,
} from '@/lib/masks';

const optionalEmail = z
  .string()
  .trim()
  .email('E-mail inválido.')
  .or(z.literal(''))
  .nullable()
  .optional();

const optionalCpf = z
  .string()
  .trim()
  .refine((val) => val === '' || isValidCpf(val), 'CPF inválido (dígitos verificadores incorretos).')
  .nullable()
  .optional();

const phoneSchema = z
  .string()
  .trim()
  .refine((val) => isValidBrazilianPhone(val), 'Informe um WhatsApp/telefone válido com DDD.')
  .transform((val) => onlyDigits(val));

export const addressSchema = z
  .object({
    cep: z
      .string()
      .trim()
      .refine((val) => val === '' || isValidCep(val), 'CEP deve ter 8 dígitos.')
      .optional(),
    street: z.string().trim().max(160).optional(),
    number: z.string().trim().max(30).optional(),
    complement: z.string().trim().max(120).optional(),
    neighborhood: z.string().trim().max(120).optional(),
    city: z.string().trim().max(120).optional(),
    state: z.string().trim().max(2).optional(),
  })
  .default({});

export const publicRegisterSchema = z.object({
  ref: z.string().trim().min(3, 'Código de indicação inválido.').max(32),
  intent: z.enum(['referrer', 'buyer']),
  full_name: z.string().trim().min(3, 'Informe seu nome completo.').max(120),
  phone: phoneSchema,
  pix_key: z.string().trim().max(140).optional().default(''),
  pin: z
    .string()
    .trim()
    .refine((val) => isValidPin(val), 'Crie um PIN de exatamente 4 números.'),
  interest_goal: z.string().trim().max(120).nullable().optional(),
  credit_range: z.string().trim().max(60).nullable().optional(),
  purchase_window: z.string().trim().max(140).nullable().optional(),
  lgpd_consent: z.literal(true, {
    errorMap: () => ({ message: 'É necessário concordar com o aviso de privacidade (LGPD).' }),
  }),
  website: z.string().max(0, 'Envio bloqueado.').optional().default(''),
  captcha_token: z.string().max(4096).optional().default(''),
});

export const publicPortalSchema = z.object({
  phone: phoneSchema,
  pin: z
    .string()
    .trim()
    .refine((val) => isValidPin(val), 'Informe o PIN de 4 números.'),
  ref: z.string().trim().max(32).optional(),
});

export const publicPortalProfileUpdateSchema = z.object({
  phone: phoneSchema,
  pin: z
    .string()
    .trim()
    .refine((val) => isValidPin(val), 'Informe o PIN de 4 números.'),
  ref: z.string().trim().max(32).optional(),
  full_name: z.string().trim().min(3, 'Informe seu nome completo.').max(120),
  email: optionalEmail,
  cpf: optionalCpf,
  pix_key: z.string().trim().max(140).nullable().optional(),
  address: addressSchema.optional(),
});

export const personCreateSchema = z.object({
  parent_id: z.string().uuid().nullable().optional(),
  full_name: z.string().trim().min(2, 'Nome obrigatório.').max(120),
  phone: phoneSchema,
  email: optionalEmail,
  cpf: optionalCpf,
  pix_key: z.string().trim().max(140).nullable().optional(),
  pin: z
    .string()
    .trim()
    .refine((val) => val === '' || isValidPin(val), 'PIN deve ter 4 números.')
    .optional(),
  role_name: z.string().trim().min(1).max(60).default('Indicador'),
  intent: z.enum(['referrer', 'buyer']).default('referrer'),
  interest_goal: z.string().trim().max(120).nullable().optional(),
  credit_range: z.string().trim().max(60).nullable().optional(),
  funnel_stage: z
    .enum(['new', 'contacted', 'negotiating', 'closed', 'cold', 'referrer_only'])
    .default('new'),
  contacted: z.boolean().default(false),
  next_followup_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  loss_reason: z.string().trim().max(120).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(32)).max(20).optional().default([]),
  notes: z.string().trim().max(2000).nullable().optional(),
  is_promoted_consultant: z.boolean().default(false),
  address: addressSchema.optional(),
  custom_data: z.record(z.union([z.string(), z.boolean()])).optional(),
});

export const personUpdateSchema = personCreateSchema.partial().extend({
  clear_duplicate_alert: z.boolean().optional(),
});

export const saleCreateSchema = z.object({
  buyer_person_id: z.string().uuid(),
  beneficiary_person_id: z.string().uuid().nullable().optional(),
  sale_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data da venda inválida.'),
  first_due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data do 1º vencimento inválida.'),
  credit_value: z.number().positive('Informe o valor da carta/venda.'),
  commission_rate: z.number().min(0).max(100).nullable().optional(),
  commission_value: z.number().min(0).nullable().optional(),
  bonus_rule_mode: z.enum(['fixed', 'percent_sale', 'percent_commission']),
  bonus_rule_value: z.number().min(0),
  installments_count: z.number().int().min(1).max(12),
  notes: z.string().trim().max(1000).nullable().optional(),
});

export const saleUpdateSchema = z.object({
  status: z.enum(['active', 'paused', 'cancelled', 'paid_off']).optional(),
  notes: z.string().trim().max(1000).nullable().optional(),
});

export const installmentUpdateSchema = z.object({
  is_paid: z.boolean().optional(),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  amount: z.number().min(0).optional(),
});

export const tenantUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  settings: z
    .object({
      businessPreset: z.enum(['consorcio', 'custom']).optional(),
      companyName: z.string().trim().max(80).optional().default(''),
      showRootReferrerName: z.boolean().optional(),
      defaultBonus: z.object({
        mode: z.enum(['fixed', 'percent_sale', 'percent_commission']),
        value: z.number().min(0),
        defaultInstallments: z.number().int().min(1).max(12),
        defaultCommissionRate: z.number().min(0).max(100),
      }),
      roles: z.array(z.string().trim().min(1).max(60)).min(1),
      availableTags: z.array(z.string().trim().min(1).max(32)).max(50).optional(),
      creditObjectives: z
        .array(
          z.object({
            id: z.string().min(1),
            label: z.string().trim().min(1).max(120),
            enabled: z.boolean(),
          }),
        )
        .optional(),
      referralThemes: z
        .array(
          z.object({
            id: z.string().trim().min(1).max(40),
            label: z.string().trim().min(1).max(40),
            headline: z.string().trim().min(3).max(160),
            subtitle: z.string().trim().min(3).max(280),
            objectiveLabel: z.string().trim().max(120).optional(),
            enabled: z.boolean(),
          }),
        )
        .max(20)
        .optional(),
      customFields: z.array(
        z.object({
          id: z.string().min(1),
          label: z.string().trim().min(1).max(80),
          type: z.enum(['text', 'checkbox', 'select']),
          options: z.array(z.string().trim().min(1)).optional(),
          required: z.boolean().optional(),
        }),
      ),
      visibleKpis: z.object({
        registrations: z.boolean(),
        salesCount: z.boolean(),
        salesVolume: z.boolean(),
        bonusPending: z.boolean(),
        bonusPaid: z.boolean(),
        promotedConsultants: z.boolean(),
      }),
      whatsappTemplates: z
        .array(
          z.object({
            id: z.string().min(1),
            title: z.string().trim().min(1).max(80),
            body: z.string().trim().min(5).max(1000),
            enabled: z.boolean().optional(),
            themeId: z.string().trim().max(40).optional(),
          }),
        )
        .min(1),
    })
    .optional(),
});
