/**
 * Shared TypeScript domain types for Indike.
 */

export type BonusRuleMode = 'fixed' | 'percent_sale' | 'percent_commission';

export type BusinessPresetId = 'consorcio' | 'custom';

export type PersonIntent = 'referrer' | 'buyer';

export type FunnelStage =
  | 'new'
  | 'contacted'
  | 'negotiating'
  | 'closed'
  | 'cold'
  | 'referrer_only';

export type SaleStatus = 'active' | 'paused' | 'cancelled' | 'paid_off';

export type CustomFieldType = 'text' | 'checkbox' | 'select';

export interface CustomFieldDefinition {
  id: string;
  label: string;
  type: CustomFieldType;
  options?: string[];
  required?: boolean;
}

export interface WhatsappTemplate {
  id: string;
  title: string;
  body: string;
  enabled?: boolean;
  themeId?: string;
}

export interface ReferralThemeItem {
  id: string;
  label: string;
  headline: string;
  subtitle: string;
  objectiveLabel?: string;
  enabled: boolean;
}

export interface VisibleKpis {
  registrations: boolean;
  salesCount: boolean;
  salesVolume: boolean;
  bonusPending: boolean;
  bonusPaid: boolean;
  promotedConsultants: boolean;
}

export interface DefaultBonusSettings {
  mode: BonusRuleMode;
  value: number;
  defaultInstallments: number;
  defaultCommissionRate: number;
}

export interface CreditObjectiveItem {
  id: string;
  label: string;
  enabled: boolean;
}

export interface TenantSettings {
  businessPreset?: BusinessPresetId;
  companyName?: string;
  showRootReferrerName?: boolean;
  defaultBonus: DefaultBonusSettings;
  roles: string[];
  availableTags?: string[];
  creditObjectives?: CreditObjectiveItem[];
  referralThemes?: ReferralThemeItem[];
  customFields: CustomFieldDefinition[];
  visibleKpis: VisibleKpis;
  whatsappTemplates: WhatsappTemplate[];
}

export type PlanStatus = 'trial' | 'active' | 'suspended' | 'expired';

export interface SubscriptionSummary {
  status: PlanStatus;
  expiresAt: string;
  daysRemaining: number;
  isBlocked: boolean;
  isExpiringSoon: boolean;
}

export interface TenantRecord {
  id: string;
  owner_user_id: string;
  name: string;
  slug: string;
  root_person_id: string | null;
  settings: TenantSettings;
  plan_status: PlanStatus;
  plan_expires_at: string;
  billing_notes: string | null;
  last_payment_at: string | null;
  created_at: string;
  updated_at: string;
  isSuperAdmin?: boolean;
  ownerEmail?: string;
  ownerName?: string;
  ownerPhone?: string;
  subscription?: SubscriptionSummary;
}

export interface AdminTenantOverview {
  id: string;
  owner_user_id: string;
  owner_email: string;
  owner_name: string;
  owner_phone: string | null;
  owner_city: string | null;
  owner_state: string | null;
  owner_address: PersonAddress;
  root_referral_code: string | null;
  company_name: string | null;
  business_preset: BusinessPresetId;
  email_confirmed_at: string | null;
  last_sign_in_at: string | null;
  lgpd_accepted_at: string | null;
  terms_version: string | null;
  profile_complete: boolean;
  name: string;
  slug: string;
  plan_status: PlanStatus;
  plan_expires_at: string;
  billing_notes: string | null;
  last_payment_at: string | null;
  created_at: string;
  people_count: number;
  people_last_7d: number;
  people_last_30d: number;
  cold_count: number;
  promoted_count: number;
  max_tree_level: number;
  level_breakdown: Array<{ level: number; count: number }>;
  sales_count: number;
  sales_volume: number;
  sales_last_30d_count: number;
  sales_last_30d_volume: number;
  active_templates_count: number;
  active_themes_count: number;
  subscription: SubscriptionSummary;
}

export interface PersonAddress {
  cep?: string;
  street?: string;
  number?: string;
  complement?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
}

export interface DuplicateAlert {
  attemptedByCode: string;
  attemptedByName: string;
  attemptedAt: string;
  intent: PersonIntent;
}

export interface PersonRecord {
  id: string;
  tenant_id: string;
  referral_code: string;
  parent_id: string | null;
  is_root: boolean;
  full_name: string;
  phone: string;
  email: string | null;
  cpf: string | null;
  pix_key: string | null;
  role_name: string;
  intent: PersonIntent;
  interest_goal: string | null;
  credit_range: string | null;
  funnel_stage: FunnelStage;
  contacted: boolean;
  next_followup_at: string | null;
  loss_reason: string | null;
  tags: string[];
  last_contacted_at: string | null;
  notes: string | null;
  is_promoted_consultant: boolean;
  promoted_at: string | null;
  address: PersonAddress;
  custom_data: Record<string, string | boolean>;
  lgpd_consent_at: string | null;
  duplicate_alert: DuplicateAlert | null;
  created_at: string;
  updated_at: string;
}

export interface SaleRecord {
  id: string;
  tenant_id: string;
  buyer_person_id: string;
  beneficiary_person_id: string | null;
  sale_date: string;
  credit_value: number;
  commission_rate: number | null;
  commission_value: number | null;
  bonus_rule_mode: BonusRuleMode;
  bonus_rule_value: number;
  bonus_total: number;
  installments_count: number;
  status: SaleStatus;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface BonusInstallmentRecord {
  id: string;
  tenant_id: string;
  sale_id: string;
  beneficiary_person_id: string | null;
  installment_number: number;
  total_installments: number;
  amount: number;
  due_date: string;
  is_paid: boolean;
  paid_at: string | null;
  is_cancelled: boolean;
  created_at: string;
  updated_at: string;
}

export interface ApiSuccess<T> {
  data: T;
  message: string;
  statusCode: number;
}

export interface ApiError {
  error: string;
  details?: unknown;
  statusCode: number;
}

export interface PublicReferrerInfo {
  tenantName: string;
  companyName?: string;
  businessPreset: BusinessPresetId;
  referrerCode: string;
  referrerFirstName?: string;
  creditObjectives: string[];
  referralThemes: ReferralThemeItem[];
  whatsappTemplates: WhatsappTemplate[];
}

export interface ReferrerProfileData {
  fullName: string;
  phone: string;
  email: string;
  cpf: string;
  pixKey: string;
  address: PersonAddress;
}

export interface ReferrerDirectStatusItem {
  firstName: string;
  stageLabel: string;
  createdAt: string;
  hasSale: boolean;
}

export interface ReferrerPortalSummary {
  tenantName: string;
  companyName?: string;
  businessPreset: BusinessPresetId;
  firstName: string;
  referralCode: string;
  hasPixKey: boolean;
  directReferralsCount: number;
  totalNetworkCount: number;
  pendingBonusTotal: number;
  paidBonusTotal: number;
  pendingInstallmentsCount: number;
  paidInstallmentsCount: number;
  referralThemes: ReferralThemeItem[];
  whatsappTemplates: WhatsappTemplate[];
  profile: ReferrerProfileData;
  directReferrals: ReferrerDirectStatusItem[];
}
