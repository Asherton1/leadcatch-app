-- Serialize trial setup across serverless workers and preserve Stripe identity on retries.
create table public.checkout_attempts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  id uuid not null unique default gen_random_uuid(),
  plan text not null check (plan in ('pro','group')),
  customer_id text unique,
  lease uuid,
  locked_until timestamptz not null default '-infinity'
);
alter table public.checkout_attempts enable row level security;
revoke all on public.checkout_attempts from anon, authenticated, public;
grant select, insert, update on public.checkout_attempts to service_role;
