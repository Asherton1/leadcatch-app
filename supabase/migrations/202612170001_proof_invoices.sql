-- Apply before enabling PROOF_INVOICES_ENABLED. No changes to leads or billing.
begin;
create table public.proof_connections (
 client_id text primary key,
 owner_id uuid not null,
 stripe_account text not null unique,
 live boolean not null,
 connected_at timestamptz not null default now()
);
create table public.proof_requests (
 nonce uuid primary key,
 client_id text not null,
 owner_id uuid not null,
 expires_at timestamptz not null default now() + interval '10 minutes'
);
create table public.proof_invoices (
 id uuid primary key default gen_random_uuid(),
 client_id text not null,
 lead_id text not null,
 reference text not null check(length(reference) between 1 and 80),
 provider text not null check(provider in ('manual','stripe')),
 linked_by uuid not null,
 linked_at timestamptz not null default now(),
 removed_at timestamptz,
 removed_by uuid
);
create unique index proof_one_per_lead on public.proof_invoices(client_id,lead_id) where removed_at is null;
create unique index proof_one_per_invoice on public.proof_invoices(client_id,reference) where removed_at is null;
alter table public.proof_connections enable row level security;
alter table public.proof_requests enable row level security;
alter table public.proof_invoices enable row level security;
revoke all on public.proof_connections,public.proof_requests,public.proof_invoices from public,anon,authenticated;
grant select,insert on public.proof_connections to service_role;
grant insert,select,delete on public.proof_requests to service_role;
grant select,insert,update on public.proof_invoices to service_role;
commit;
