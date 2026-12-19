-- Setup needs milestones only. Never return visitor URLs, tokens or lead details.
create or replace function public.rc_setup_progress(target_host text)
returns jsonb language sql stable security definer set search_path = ''
as $$
  with sites as (
    select v.client_id, v.session_id, v.last_ping_at
    from public.clients c join public.visitors v on v.client_id = c.id
    where c.user_id = (select auth.uid()) and c.active
      and length(target_host) between 3 and 253
      and regexp_replace(lower(substring(v.page_url from '(?i)^https?://([^/:?#]+)(?::[0-9]+)?(?:[/?#]|$)')), '^www\.', '')
        = regexp_replace(lower(target_host), '^www\.', '')
  )
  select jsonb_build_object(
    'visit', (select max(last_ping_at) from sites where last_ping_at >= now() - interval '24 hours'),
    'capture', (
      select min(l.created_at) from public.leads l
      join sites s on s.client_id = l.client_id and s.session_id = l.visitor_session_id
      where l.status in ('abandoned','open','converted')
        and l.disqualified_at is null and l.suspected_bot is not true
        and coalesce(nullif(btrim(l.email),''),nullif(btrim(l.phone),'')) is not null
    )
  )
$$;
revoke all on function public.rc_setup_progress(text) from public, anon;
grant execute on function public.rc_setup_progress(text) to authenticated;
