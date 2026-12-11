-- Exempt from 400-line ceiling (GOLDCODE Rule 3): database schema migration.
-- Indike — Annual Subscription & Super Admin Billing Control

alter table public.tenants
  add column if not exists plan_status text not null default 'trial'
    check (plan_status in ('trial', 'active', 'suspended', 'expired')),
  add column if not exists plan_expires_at timestamptz not null default (now() + interval '7 days'),
  add column if not exists billing_notes text null,
  add column if not exists last_payment_at timestamptz null;

create index if not exists idx_tenants_plan_status
  on public.tenants(plan_status, plan_expires_at)
  where deleted_at is null;

-- Prevent regular authenticated clients from tampering with their own billing fields via REST.
-- Only service_role (Super Admin server API) or database admins may modify billing columns.
create or replace function public.protect_tenant_billing_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  jwt_role text;
begin
  jwt_role := current_setting('request.jwt.claim.role', true);
  if jwt_role = 'authenticated' then
    if new.plan_status is distinct from old.plan_status
      or new.plan_expires_at is distinct from old.plan_expires_at
      or new.billing_notes is distinct from old.billing_notes
      or new.last_payment_at is distinct from old.last_payment_at
    then
      raise exception 'Somente o administrador pode alterar o status ou validade do plano.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_tenants_protect_billing on public.tenants;
create trigger trg_tenants_protect_billing
  before update on public.tenants
  for each row
  execute function public.protect_tenant_billing_fields();
