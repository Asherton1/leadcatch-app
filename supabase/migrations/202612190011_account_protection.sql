-- Session metadata stays within the authenticated user's account.
create function public.rc_account_sessions() returns jsonb
language sql stable security definer set search_path='' as $$
  with mine as (
    select s.id::text=auth.jwt()->>'session_id' as here, s.created_at as started,
      coalesce(s.refreshed_at,s.created_at) as seen,
      case when s.user_agent ilike '%iPhone%' then 'iPhone'
           when s.user_agent ilike '%iPad%' then 'iPad'
           when s.user_agent ilike '%Android%' then 'Android'
           when s.user_agent ilike '%Macintosh%' then 'Mac'
           when s.user_agent ilike '%Windows%' then 'Windows'
           when s.user_agent ilike '%Linux%' then 'Linux' else 'Browser' end as device
    from auth.sessions s where s.user_id=auth.uid()
      and (s.not_after is null or s.not_after>now())
  )
  select jsonb_build_object('total',count(*),
    'recent',count(*) filter(where started>now()-interval '24 hours'),
    'sessions',coalesce((select jsonb_agg(to_jsonb(t)) from
      (select * from mine order by here desc,seen desc limit 10) t),'[]'::jsonb))
  from mine where exists(select from mine where here)
    having exists(select from mine where here);
$$;
revoke all on function public.rc_account_sessions() from public, anon;
grant execute on function public.rc_account_sessions() to authenticated;

-- No caller-supplied identity. Only a current admin session can read the summary.
create function public.rc_admin_overview() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not exists(select from public.clients c join auth.sessions s on s.user_id=c.user_id
    where c.user_id=auth.uid() and c.is_admin is true and s.id::text=auth.jwt()->>'session_id'
    and (s.not_after is null or s.not_after>now())) then
    raise insufficient_privilege using message='Admin session required';
  end if;
  return jsonb_build_object(
    'clients',coalesce((select jsonb_agg(to_jsonb(a) order by a.created_at desc) from
     (select id,name,email,first_name,last_name,company_name,active,trial_ends_at,
        stripe_customer_id,stripe_subscription_id,billing_status,billing_cancel_at,plan,created_at
      from public.clients where is_admin is not true) a),'[]'::jsonb),
    'demos',coalesce((select jsonb_agg(to_jsonb(d) order by d.created_at desc) from
     (select id,name,email,phone,service,message,created_at from public.demo_requests) d),'[]'::jsonb)
  );
end $$;
revoke all on function public.rc_admin_overview() from public, anon;
grant execute on function public.rc_admin_overview() to authenticated;
