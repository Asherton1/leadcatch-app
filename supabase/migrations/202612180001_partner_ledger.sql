-- Apply before enabling PARTNER_LEDGER_ENABLED. No transfers or historical backfill.
-- Only trusted operators provision partners and record approvals or settlements.
begin;

create table public.rc_partners (
  owner_id uuid primary key references auth.users(id),
  display_name text not null check (length(trim(display_name)) between 1 and 100),
  code text not null unique default replace(gen_random_uuid()::text,'-','')
    check (code ~ '^[a-z0-9]{32}$'),
  enabled boolean not null default true
);

create table public.rc_referrals (
  member_id uuid primary key references auth.users(id),
  owner_id uuid not null references public.rc_partners(owner_id),
  joined_at timestamptz not null default now(),
  id uuid not null unique default gen_random_uuid(),
  unique (owner_id,member_id),
  check (member_id <> owner_id)
);
create index rc_ref_owner on public.rc_referrals(owner_id,joined_at desc);

create table public.rc_partner_payouts (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.rc_partners(owner_id),
  settlement_ref text not null unique check(length(trim(settlement_ref))>0),
  method text not null check (method in ('Stripe','ACH')),
  paid_at timestamptz not null check (paid_at<=now()),
  unique (owner_id,id)
);

create table public.rc_commissions (
  invoice_id text primary key,
  owner_id uuid not null,
  member_id uuid not null,
  paid_at timestamptz not null,
  basis_cents bigint not null check (basis_cents between 1 and 9999999999),
  commission_cents bigint generated always as ((basis_cents+2)/5) stored,
  review text not null default 'pending' check(review in ('pending','approved','excluded')),
  payout_id uuid,
  foreign key (owner_id,member_id) references public.rc_referrals(owner_id,member_id),
  foreign key (owner_id,payout_id) references public.rc_partner_payouts(owner_id,id),
  check (payout_id is null or review='approved')
);
create index rc_comm_owner on public.rc_commissions(owner_id,paid_at desc);

alter table public.rc_partners enable row level security;
alter table public.rc_referrals enable row level security;
alter table public.rc_partner_payouts enable row level security;
alter table public.rc_commissions enable row level security;
revoke all on public.rc_partners,public.rc_referrals,public.rc_commissions,public.rc_partner_payouts from public, anon, authenticated;

-- Capture only at creation. Later profile changes cannot reassign referrals.
create function public.rc_first_referral() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.raw_user_meta_data->>'partner_ref' ~ '^[a-z0-9]{32}$' then
    insert into public.rc_referrals(member_id,owner_id)
      select new.id,p.owner_id from public.rc_partners p
      where p.code=new.raw_user_meta_data->>'partner_ref'
        and p.enabled and new.id<>p.owner_id
    on conflict (member_id) do nothing;
  end if;
  return new;
exception when others then
  raise warning 'Partner attribution skipped (%)',SQLSTATE;
  return new;
end $$;
revoke all on function public.rc_first_referral() from public,anon,authenticated;
create trigger rc_first_referral after insert on auth.users
  for each row execute function public.rc_first_referral();

-- Called only from the signed Stripe event handler. Invoice retries are idempotent.
create function public.rc_note_invoice(inv text, customer_key text, subscription_key text, cents bigint, paid_time timestamptz)
returns void language sql security definer set search_path='' as $$
  insert into public.rc_commissions(invoice_id,owner_id,member_id,basis_cents,paid_at)
    select inv,r.owner_id,r.member_id,cents,paid_time
    from public.rc_referrals r
    join public.rc_partners p on p.owner_id=r.owner_id and p.enabled
    join public.clients c on c.user_id=r.member_id
    where c.stripe_customer_id=customer_key and c.stripe_subscription_id=subscription_key
      and r.joined_at<=paid_time and cents>0 and inv<>''
  on conflict (invoice_id) do nothing;
$$;
revoke all on function public.rc_note_invoice(text,text,text,bigint,timestamptz) from public,anon,authenticated;
grant execute on function public.rc_note_invoice(text,text,text,bigint,timestamptz) to service_role;

-- No caller-supplied owner, contact details, Stripe identifiers or bank data.
create function public.rc_partner_summary() returns jsonb
language sql stable security definer set search_path='' as $$
  select jsonb_build_object('name',p.display_name,'code',p.code,'enabled',p.enabled,
    'accounts',coalesce((
      select jsonb_agg(jsonb_build_object(
        'id',r.id,'joined',r.joined_at,'name',coalesce(nullif(trim(c.company_name),''),'Account '||left(r.id::text,6)),
        'status',case when c.user_id is null or c.stripe_subscription_id is null then 'Registered'
          when not c.active then 'Inactive' when c.trial_ends_at>now() then 'Trial'
          when c.last_payment_at is not null then 'Active' else 'Awaiting payment' end
      ) order by r.joined_at desc)
      from public.rc_referrals r left join public.clients c on c.user_id=r.member_id where r.owner_id=p.owner_id
    ),'[]'::jsonb),
    'entries',coalesce((
      select jsonb_agg(jsonb_build_object('account',r.id,'at',e.paid_at,'basis',e.basis_cents,
        'amount',e.commission_cents,'status',case when e.payout_id is not null then 'Paid'
          when e.review='approved' then 'Approved' else 'Pending' end,'payout',e.payout_id) order by e.paid_at desc)
      from public.rc_commissions e join public.rc_referrals r on r.member_id=e.member_id
      where e.owner_id=p.owner_id and e.review<>'excluded'
    ),'[]'::jsonb),
    'payouts',coalesce((
      select jsonb_agg(jsonb_build_object('id',s.id,'at',s.paid_at,'method',s.method) order by s.paid_at desc)
      from public.rc_partner_payouts s where s.owner_id=p.owner_id and exists
        (select 1 from public.rc_commissions e where e.owner_id=p.owner_id and e.payout_id=s.id)
    ),'[]'::jsonb))
  from public.rc_partners p where p.owner_id=auth.uid();
$$;
revoke all on function public.rc_partner_summary() from public,anon;
grant execute on function public.rc_partner_summary() to authenticated;
commit;
