begin;
do $$
declare
  u uuid:=gen_random_uuid(); other_user uuid:=gen_random_uuid(); a uuid; b uuid;
  sid uuid:=gen_random_uuid(); admin_sid uuid:=gen_random_uuid();
begin
  insert into auth.users(id,email) values (u,u::text||'@example.invalid'),(other_user,other_user::text||'@example.invalid');
  insert into public.clients(user_id,name,api_key,active,auto_email_enabled,sms_enabled,response_guard_enabled,is_admin)
    values(u,'Account test',u::text,true,false,false,false,false) returning id into a;
  insert into public.clients(user_id,name,api_key,active,auto_email_enabled,sms_enabled,response_guard_enabled,is_admin)
    values(other_user,'Admin test',other_user::text,true,false,false,false,true) returning id into b;
  insert into auth.sessions(id,user_id,user_agent,created_at,updated_at) values
    (sid,u,'iPhone',now(),now()),(admin_sid,other_user,'Android',now(),now());
  insert into public.leads(client_id,session_id,visitor_session_id,email,status,suspected_bot)
    values(b,other_user::text,other_user::text,'sample@example.invalid','abandoned',false);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',u,'session_id',sid,'role','authenticated')::text,true);
  perform set_config('qa.other',b::text,true);
  perform set_config('qa.owner',a::text,true);
  perform set_config('qa.admin',jsonb_build_object('sub',other_user,'session_id',admin_sid,'role','authenticated')::text,true);
end $$;
set local role authenticated;
do $$
declare b uuid:=current_setting('qa.other')::uuid; a uuid:=current_setting('qa.owner')::uuid; report jsonb;
begin
  if not exists(select from public.clients where id=a) or exists(select from public.clients where id=b)
    or exists(select from public.leads where client_id=b) then raise exception 'Account scope failed'; end if;
  update public.clients set name='QA only' where id=b;
  if found then raise exception 'Cross-account update allowed'; end if;
  report:=public.rc_account_sessions();
  if report->>'total' is distinct from '1' or report#>>'{sessions,0,device}' is distinct from 'iPhone' then raise exception 'Session isolation failed';end if;
  begin
    perform public.rc_admin_overview();
    raise exception 'Wrong admin access';
  exception when insufficient_privilege then null; end;
  perform set_config('request.jwt.claims',current_setting('qa.admin'),true);
  report:=public.rc_admin_overview();
  if not exists(select from jsonb_array_elements(report->'clients') c where c->>'id'=a::text)
     or exists(select from jsonb_array_elements(report->'clients') c where c?'api_key' or c?'meta_access_token') then raise exception 'Admin fields'; end if;
  perform set_config('request.jwt.claims',(current_setting('qa.admin')::jsonb-'session_id')::text,true);
  begin
    perform public.rc_admin_overview();
    raise exception 'Stale session accepted';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
select 'Account, session, admin and field checks passed' as result;
rollback;
