-- Run after the setup migration in an isolated transaction.
begin;
do $test$
declare u uuid:=gen_random_uuid(); v uuid:=gen_random_uuid(); a uuid; b uuid; s text:=gen_random_uuid()::text; x jsonb;
begin
 insert into auth.users(id,email) values (u,u::text||'@example.invalid'),(v,v::text||'@example.invalid');
 insert into public.clients(user_id,name,api_key,active,auto_email_enabled,sms_enabled,response_guard_enabled) values (u,'Setup QA',u::text,true,false,false,false) returning id into a;
 insert into public.clients(user_id,name,api_key,active,auto_email_enabled,sms_enabled,response_guard_enabled) values (v,'Other QA',v::text,true,false,false,false) returning id into b;
 perform set_config('request.jwt.claim.sub',u::text,true);
 insert into public.visitors(client_id,session_id,page_url,last_ping_at) values (a,s,'https://www.example.org/contact?ad=1',now());
 x:=public.rc_setup_progress('example.org');
 if x->>'visit' is null or x->>'capture' is not null then raise exception 'visit stage'; end if;
 insert into public.leads(client_id,session_id,visitor_session_id,email,status) values (b,s||'b',s,'test@example.invalid','abandoned'),(a,s||'a',s,'test@example.invalid','submitted');
 if public.rc_setup_progress('example.org')->>'capture' is not null then raise exception 'submission or other account'; end if;
 update public.leads set status='abandoned',suspected_bot=true where client_id=a;
 if public.rc_setup_progress('example.org')->>'capture' is not null then raise exception 'bot'; end if;
 update public.leads set suspected_bot=false where client_id=a;
 if public.rc_setup_progress('www.example.org')->>'capture' is null then raise exception 'first inquiry'; end if;
 if public.rc_setup_progress('example.org.attacker.test')->>'visit' is not null then raise exception 'domain'; end if;
 perform set_config('request.jwt.claim.sub',v::text,true);
 if public.rc_setup_progress('example.org')->>'capture' is not null then raise exception 'tenant'; end if;
end $test$;
select has_function_privilege('anon','public.rc_setup_progress(text)','execute') as anon_access,has_function_privilege('authenticated','public.rc_setup_progress(text)','execute') as signed_in_access,'passed' as milestones;
rollback;
