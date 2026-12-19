-- New signup cohort only. All existing customers retain dashboard guidance.
create table public.rc_activation (
  client_id uuid primary key references public.clients(id) on delete cascade,
  enabled_at timestamptz,
  first_win_at timestamptz,
  enrolled_at timestamptz not null default now()
);
create table public.rc_activation_log (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.rc_activation(client_id) on delete cascade,
  kind text not null,
  reserved_at timestamptz not null default now(),
  accepted_at timestamptz,
  unique(client_id,kind)
);
alter table public.rc_activation enable row level security;
alter table public.rc_activation_log enable row level security;
revoke all on public.rc_activation,public.rc_activation_log from public,anon,authenticated;
grant select,update on public.rc_activation_log to service_role;

create function public.rc_new_trial() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.active and new.user_id is not null and new.stripe_subscription_id is not null
     and new.plan in ('pro','group') and new.trial_ends_at>now() and new.created_at>=now()-interval '5 minutes' then
    insert into public.rc_activation(client_id) values (new.id) on conflict do nothing;
  end if;
  return new;
end $$;
revoke all on function public.rc_new_trial() from public,anon,authenticated;
create trigger rc_enroll_new after insert on public.clients for each row execute function public.rc_new_trial();

create function public.rc_note_first_win() returns trigger language plpgsql security definer set search_path='' as $guard$
begin
  if new.status='converted' and new.suspected_bot is not true and new.disqualified_at is null then
    update public.rc_activation set first_win_at=now() where client_id=new.client_id and first_win_at is null;
  end if;
  return new;
end $guard$;
revoke all on function public.rc_note_first_win() from public,anon,authenticated;
create trigger rc_first_win after insert or update of status on public.leads for each row execute function public.rc_note_first_win();

create function public.rc_activation_facts(target uuid) returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'id', c.id, 'eligible', a.client_id is not null, 'enabled', a.enabled_at is not null,
    'trial', case when c.last_payment_at is null and c.trial_ends_at>now() then c.trial_ends_at end,
    'lastVisit', (select max(v.last_ping_at) from public.visitors v where v.client_id=c.id and v.last_ping_at<=now()),
    'inquiry', facts.inquiry, 'won', facts.won, 'firstWin', a.first_win_at
  )
  from public.clients c left join public.rc_activation a on a.client_id=c.id
  cross join lateral (
    select min(created_at) as inquiry, count(*) filter(where status='converted') as won
    from public.leads l where l.client_id=c.id and l.status in ('abandoned','open','converted')
      and l.suspected_bot is not true and l.disqualified_at is null
      and coalesce(nullif(btrim(l.email),''),nullif(btrim(l.phone),'')) is not null
  ) facts
  where c.id=target and c.active and c.plan in ('pro','group','essentials','enterprise')
$$;
revoke all on function public.rc_activation_facts(uuid) from public,anon,authenticated;

create function public.rc_my_activation(opt_in boolean default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
  select id into strict target from public.clients where user_id=auth.uid() and active;
  if opt_in is not null then
    update public.rc_activation set enabled_at=case when opt_in then coalesce(enabled_at,now()) end
    where client_id=target;
  end if;
  return public.rc_activation_facts(target);
exception when no_data_found then return null;
end $$;
revoke all on function public.rc_my_activation(boolean) from public,anon;
grant execute on function public.rc_my_activation(boolean) to authenticated;

-- The runner reserves at most eight messages per UTC day. Reservations
-- consume budget even on failure. No catch-up queue or retry of old mail.
create function public.rc_activation_batch() returns table(ticket uuid,recipient text,kind text,ends timestamptz)
language plpgsql security definer set search_path='' as $$
declare budget integer;
begin
  if not pg_try_advisory_xact_lock(51202607) then return; end if;
  select 8-count(*) into budget from public.rc_activation_log
    where reserved_at>=date_trunc('day',now(),'UTC');
  if budget<=0 then return; end if;
  return query
  with eligible as materialized (
    select a.client_id,u.email::text as address,a.enabled_at,a.enrolled_at,c.trial_ends_at,
      public.rc_activation_facts(c.id) as f
    from public.rc_activation a join public.clients c on c.id=a.client_id
    join auth.users u on u.id=c.user_id and u.email_confirmed_at is not null and lower(u.email)=lower(c.email)
    where a.enabled_at is not null and c.active and c.plan in ('pro','group')
      and c.stripe_subscription_id is not null and (c.trial_ends_at>now() or c.last_payment_at>now()-interval '35 days')
      and not exists(select 1 from public.rc_activation_log h where h.client_id=c.id and h.reserved_at>now()-interval '24 hours')
  ), ranked as (
    select e.*, case
      when (f->>'trial')::timestamptz between now()+interval '2 hours' and now()+interval '48 hours' then 'trial'
      when (f->>'won')::int>=1 and (f->>'firstWin')::timestamptz>=enabled_at
        and (f->>'firstWin')::timestamptz>=now()-interval '24 hours' then 'win'
      when (f->>'lastVisit')::timestamptz>=enabled_at and (f->>'lastVisit')::timestamptz
        between now()-interval '72 hours' and now()-interval '48 hours' then 'quiet'
      when f->>'lastVisit' is null and f->>'inquiry' is null and enrolled_at between now()-interval '48 hours' and now()-interval '24 hours' then 'install'
      when (f->>'lastVisit')::timestamptz>now()-interval '24 hours' and f->>'inquiry' is null
        and enrolled_at between now()-interval '96 hours' and now()-interval '48 hours' then 'inquiry'
      end as event from eligible e
  ), reserved as (
    insert into public.rc_activation_log as h(client_id,kind)
    select r.client_id,r.event from ranked r where r.event is not null
      and not exists(select 1 from public.rc_activation_log l where l.client_id=r.client_id and l.kind=r.event)
    order by (r.event='trial') desc,r.trial_ends_at,r.client_id limit budget
    on conflict do nothing returning h.id,h.client_id,h.kind
  )
  select z.id,e.address,z.kind,e.trial_ends_at from reserved z join eligible e using(client_id);
end $$;
revoke all on function public.rc_activation_batch() from public,anon,authenticated;
grant execute on function public.rc_activation_batch() to service_role;
-- Only the scheduler reads the raw random value. Never put it in cron.job.
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'rc_activation_runner') then
    perform vault.create_secret(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'rc_activation_runner');
  end if;
end $$;

create or replace function public.rc_activation_digest()
returns text language sql stable security definer set search_path = ''
as $$
  select encode(sha256(convert_to(decrypted_secret, 'UTF8')), 'hex')
  from vault.decrypted_secrets where name = 'rc_activation_runner'
$$;
revoke all on function public.rc_activation_digest() from public, anon, authenticated;
grant execute on function public.rc_activation_digest() to service_role;

select cron.schedule('rc-activation','17 * * * *',$cmd$
    select net.http_get(
      url := 'https://www.userecapture.com/api/cron/install-nudge',
      headers := jsonb_build_object('Authorization', 'Bearer ' || decrypted_secret),
      timeout_milliseconds := 60000
    ) from vault.decrypted_secrets where name = 'rc_activation_runner'
  $cmd$);
