-- Exempt from 400-line ceiling (GOLDCODE Rule 3): database schema migration.
-- Indike — Multi-Tenant Referral Tree & Continuous Prospecting Schema (Supabase / PostgreSQL)
-- Run this SQL in Supabase SQL Editor or via Supabase CLI migrations.

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. TENANTS (Multi-Tenant & White-Label Settings)
-- ============================================================================
create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null unique references auth.users(id) on delete restrict,
  name text not null default 'Indike',
  slug text not null unique,
  root_person_id uuid null,
  settings jsonb not null default '{
    "defaultBonus": {
      "mode": "fixed",
      "value": 300,
      "defaultInstallments": 1,
      "defaultCommissionRate": 2.0
    },
    "roles": ["Indicador", "Parceiro", "Embaixador", "Consultor Oficial"],
    "customFields": [],
    "visibleKpis": {
      "registrations": true,
      "salesCount": true,
      "salesVolume": true,
      "bonusPending": true,
      "bonusPaid": true,
      "promotedConsultants": true
    },
    "whatsappTemplates": [
      {
        "id": "tpl-1",
        "title": "Convite Direto (Clube de Vantagens)",
        "body": "Oi! Entrei no clube de indicações {OPERACAO} e lembrei de você. Se você conhece alguém pensando em imóvel, carro ou moto sem juros de financiamento — ou quiser indicar e ganhar bônus no Pix — é só acessar meu link: {LINK}"
      },
      {
        "id": "tpl-2",
        "title": "Foco em Renda Extra",
        "body": "Tudo bem? Estou participando do {OPERACAO}. Você indica conhecidos que queiram simular consórcio e recebe bônus direto no Pix quando a venda fecha. Cadastro leva 30 segundos pelo meu link: {LINK}"
      },
      {
        "id": "tpl-3",
        "title": "Foco em Simulação de Crédito",
        "body": "Olá! Se você ou alguém da sua família está planejando comprar imóvel, carro, moto ou maquinário pagando menos que financiamento, dá pra fazer uma simulação sem compromisso aqui pelo meu convite do {OPERACAO}: {LINK}"
      }
    ]
  }'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create index if not exists idx_tenants_owner on public.tenants(owner_user_id);
create index if not exists idx_tenants_slug on public.tenants(slug);
create index if not exists idx_tenants_root_person on public.tenants(root_person_id);

-- ============================================================================
-- 2. PEOPLE (Referral Tree Nodes — Unlimited Depth via parent_id)
-- ============================================================================
create table if not exists public.people (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete restrict,
  referral_code text not null unique,
  parent_id uuid null references public.people(id) on delete restrict,
  is_root boolean not null default false,

  -- Personal info (sanitized; phone & cpf stored as digits only)
  full_name text not null,
  phone text not null,
  email text null,
  cpf text null,
  pix_key text null,
  pin_hash text null,
  role_name text not null default 'Indicador',

  -- Capture intent & commercial qualification
  intent text not null default 'referrer' check (intent in ('referrer', 'buyer')),
  interest_goal text null,
  credit_range text null,

  -- Mini-funnel & follow-up
  funnel_stage text not null default 'new'
    check (funnel_stage in ('new', 'contacted', 'negotiating', 'closed', 'cold', 'referrer_only')),
  contacted boolean not null default false,
  next_followup_at date null,
  notes text null,

  -- Graduation to Official Consultant (preserves prior sales/bonuses)
  is_promoted_consultant boolean not null default false,
  promoted_at timestamptz null,

  -- Address (ViaCEP) & Dynamic Custom Fields
  address jsonb not null default '{}'::jsonb,
  custom_data jsonb not null default '{}'::jsonb,

  -- LGPD & Deduplication audit
  lgpd_consent_at timestamptz null,
  duplicate_alert jsonb null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create index if not exists idx_people_tenant on public.people(tenant_id);
create index if not exists idx_people_parent on public.people(parent_id);
create index if not exists idx_people_referral_code on public.people(referral_code);
create index if not exists idx_people_funnel on public.people(tenant_id, funnel_stage) where deleted_at is null;
create index if not exists idx_people_followup on public.people(tenant_id, next_followup_at) where deleted_at is null;
create unique index if not exists uq_people_tenant_phone_active
  on public.people(tenant_id, phone)
  where deleted_at is null;

-- Deferred FK from tenants.root_person_id -> people.id
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'fk_tenants_root_person'
  ) then
    alter table public.tenants
      add constraint fk_tenants_root_person
      foreign key (root_person_id) references public.people(id) on delete set null;
  end if;
end $$;

-- ============================================================================
-- 3. SALES (1:N per buyer — multiple consortium quotas per customer)
-- ============================================================================
create table if not exists public.sales (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete restrict,
  buyer_person_id uuid not null references public.people(id) on delete restrict,
  beneficiary_person_id uuid null references public.people(id) on delete restrict,

  sale_date date not null default current_date,
  credit_value numeric(14, 2) not null check (credit_value > 0),

  -- Commission received by the consultant (often over 10 months)
  commission_rate numeric(5, 2) null check (commission_rate is null or commission_rate >= 0),
  commission_value numeric(14, 2) null check (commission_value is null or commission_value >= 0),

  -- Bonus calculation rule (1-to-1 direct referrer payout)
  bonus_rule_mode text not null default 'fixed'
    check (bonus_rule_mode in ('fixed', 'percent_sale', 'percent_commission')),
  bonus_rule_value numeric(14, 2) not null default 0 check (bonus_rule_value >= 0),
  bonus_total numeric(14, 2) not null default 0 check (bonus_total >= 0),
  installments_count integer not null default 1 check (installments_count between 1 and 12),

  status text not null default 'active'
    check (status in ('active', 'paused', 'cancelled', 'paid_off')),
  notes text null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create index if not exists idx_sales_tenant on public.sales(tenant_id);
create index if not exists idx_sales_buyer on public.sales(buyer_person_id);
create index if not exists idx_sales_beneficiary on public.sales(beneficiary_person_id);
create index if not exists idx_sales_date on public.sales(tenant_id, sale_date) where deleted_at is null;

-- ============================================================================
-- 4. BONUS INSTALLMENTS (1x to 12x with monthly due dates & paid tracking)
-- ============================================================================
create table if not exists public.bonus_installments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete restrict,
  sale_id uuid not null references public.sales(id) on delete restrict,
  beneficiary_person_id uuid null references public.people(id) on delete restrict,

  installment_number integer not null check (installment_number >= 1),
  total_installments integer not null check (total_installments between 1 and 12),
  amount numeric(14, 2) not null check (amount >= 0),
  due_date date not null,
  is_paid boolean not null default false,
  paid_at timestamptz null,
  is_cancelled boolean not null default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz null
);

create index if not exists idx_installments_tenant on public.bonus_installments(tenant_id);
create index if not exists idx_installments_sale on public.bonus_installments(sale_id);
create index if not exists idx_installments_beneficiary on public.bonus_installments(beneficiary_person_id);
create index if not exists idx_installments_due on public.bonus_installments(tenant_id, due_date) where deleted_at is null;

-- ============================================================================
-- 5. UPDATED_AT TRIGGER
-- ============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_tenants_updated_at on public.tenants;
create trigger trg_tenants_updated_at before update on public.tenants
  for each row execute function public.set_updated_at();

drop trigger if exists trg_people_updated_at on public.people;
create trigger trg_people_updated_at before update on public.people
  for each row execute function public.set_updated_at();

drop trigger if exists trg_sales_updated_at on public.sales;
create trigger trg_sales_updated_at before update on public.sales
  for each row execute function public.set_updated_at();

drop trigger if exists trg_installments_updated_at on public.bonus_installments;
create trigger trg_installments_updated_at before update on public.bonus_installments
  for each row execute function public.set_updated_at();

-- ============================================================================
-- 6. ROW LEVEL SECURITY (RLS) — Multi-Tenant Isolation
-- ============================================================================
alter table public.tenants enable row level security;
alter table public.people enable row level security;
alter table public.sales enable row level security;
alter table public.bonus_installments enable row level security;

create or replace function public.is_tenant_owner(target_tenant_id uuid)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1 from public.tenants t
    where t.id = target_tenant_id
      and t.owner_user_id = (select auth.uid())
      and t.deleted_at is null
  );
$$;

drop policy if exists "tenants_owner_all" on public.tenants;
create policy "tenants_owner_all" on public.tenants
  for all
  to authenticated
  using (owner_user_id = (select auth.uid()))
  with check (owner_user_id = (select auth.uid()));

drop policy if exists "people_owner_all" on public.people;
create policy "people_owner_all" on public.people
  for all
  to authenticated
  using (public.is_tenant_owner(tenant_id))
  with check (public.is_tenant_owner(tenant_id));

drop policy if exists "sales_owner_all" on public.sales;
create policy "sales_owner_all" on public.sales
  for all
  to authenticated
  using (public.is_tenant_owner(tenant_id))
  with check (public.is_tenant_owner(tenant_id));

drop policy if exists "installments_owner_all" on public.bonus_installments;
create policy "installments_owner_all" on public.bonus_installments
  for all
  to authenticated
  using (public.is_tenant_owner(tenant_id))
  with check (public.is_tenant_owner(tenant_id));
