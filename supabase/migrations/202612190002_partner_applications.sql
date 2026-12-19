-- Apply after partner_review. Enable PARTNER_ONBOARDING_ENABLED on the server afterward.
begin;
create table public.rc_partner_applications (
  id uuid primary key default gen_random_uuid(),
  applicant text not null check(length(trim(applicant)) between 1 and 100),
  agency text not null check(length(trim(agency)) between 1 and 100),
  email text not null check(email=lower(trim(email)) and length(email) between 3 and 254),
  message text not null default '' check(length(message)<=3000),
  submitted_at timestamptz not null default now(),
  state text not null default 'pending' check(state in ('pending','approved','declined','active')),
  reviewer uuid,
  decided_at timestamptz,
  owner_id uuid unique references public.rc_partners(owner_id),
  activated_at timestamptz,
  check ((state='active')=(owner_id is not null))
);
create unique index rc_open_application on public.rc_partner_applications(email) where state<>'declined';
alter table public.rc_partner_applications enable row level security;
revoke all on public.rc_partner_applications from public,anon,authenticated;
grant insert on public.rc_partner_applications to service_role;

create function public.rc_admin_applications() returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  perform public.rc_require_reviewer();
  return coalesce((select jsonb_agg(jsonb_build_object(
    'id',a.id,'name',a.applicant,'agency',a.agency,'email',a.email,'message',a.message,
    'state',a.state,'submitted',a.submitted_at,'decided',a.decided_at,'activated',a.activated_at,
    'code',case when p.enabled then p.code end) order by a.submitted_at)
    from public.rc_partner_applications a left join public.rc_partners p on a.owner_id=p.owner_id),'[]'::jsonb);
end $$;

create function public.rc_decide_application(application_id uuid, outcome text) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform public.rc_require_reviewer();
  if outcome is null or outcome not in ('approved','declined') then raise exception 'Invalid decision'; end if;
  update public.rc_partner_applications set state=outcome,reviewer=auth.uid(),decided_at=now()
    where id=application_id and state='pending';
  if not found then raise exception 'Application already reviewed'; end if;
end $$;

-- No email, partner id or referral code accepted from the caller.
create function public.rc_activate_partner() returns text
language plpgsql security definer set search_path='' as $$
declare
  verified text;
  application public.rc_partner_applications%rowtype;
begin
  select lower(trim(email)) into verified from auth.users
    where id=auth.uid() and email_confirmed_at is not null and deleted_at is null for update;
  if verified is null then return 'unverified'; end if;
  if exists(select 1 from public.rc_partners where owner_id=auth.uid()) then return 'active'; end if;
  select * into application from public.rc_partner_applications
    where email=verified and state in ('pending','approved') for update;
  if not found then return 'none'; end if;
  if application.state='pending' then return 'pending'; end if;
  insert into public.rc_partners(owner_id,display_name) values(auth.uid(),application.agency);
  update public.rc_partner_applications set state='active',owner_id=auth.uid(),activated_at=now()
    where id=application.id;
  return 'active';
end $$;
revoke all on function public.rc_admin_applications() from public,anon;
revoke all on function public.rc_decide_application(uuid,text) from public,anon;
revoke all on function public.rc_activate_partner() from public,anon;
grant execute on function public.rc_admin_applications() to authenticated;
grant execute on function public.rc_decide_application(uuid,text) to authenticated;
grant execute on function public.rc_activate_partner() to authenticated;
commit;
