-- Use the account/time index for heartbeats and the session index for captures.
create or replace function public.rc_setup_progress(target_host text)
returns jsonb language sql stable security definer set search_path = ''
as $$
  with owners as materialized (
    select id, regexp_replace(lower(target_host), '^www\.', '') as host
    from public.clients where user_id = (select auth.uid()) and active
      and length(target_host) between 3 and 253
  )
  select jsonb_build_object(
    'visit', (
      select max(recent.last_ping_at) from owners o cross join lateral (
        select v.last_ping_at from public.visitors v
        where v.client_id=o.id and v.last_ping_at >= now() - interval '24 hours'
          and regexp_replace(lower(substring(v.page_url from '(?i)^https?://([^/:?#]+)(?::[0-9]+)?(?:[/?#]|$)')), '^www\.', '') = o.host
        order by v.last_ping_at desc limit 1
      ) recent
    ),
    'capture', (
      select min(l.created_at)
      from owners o join public.leads l on l.client_id=o.id
      cross join lateral (
        select v.page_url from public.visitors v
        where v.session_id=l.visitor_session_id and v.client_id=l.client_id limit 1
      ) linked
      where l.status in ('abandoned','open','converted') and l.visitor_session_id is not null
        and l.disqualified_at is null and l.suspected_bot is not true
        and coalesce(nullif(btrim(l.email),''),nullif(btrim(l.phone),'')) is not null
        and regexp_replace(lower(substring(linked.page_url from '(?i)^https?://([^/:?#]+)(?::[0-9]+)?(?:[/?#]|$)')), '^www\.', '') = o.host
    )
  )
$$;
revoke all on function public.rc_setup_progress(text) from public, anon;
grant execute on function public.rc_setup_progress(text) to authenticated;
