-- Use an isolated test database. No provider calls.
begin;
do $qa$
declare u uuid; a uuid; s text; n int; i int; seen text[]; ev text;
begin
  if exists(select 1 from public.rc_activation where enabled_at is not null) then raise exception 'Use isolated database'; end if;
  for i in 1..12 loop
    u:=gen_random_uuid();s:=u::text;
    insert into auth.users(id,email,email_confirmed_at) values(u,s||'@example.invalid',now());
    insert into public.clients(user_id,name,email,api_key,active,plan,trial_ends_at,stripe_subscription_id,auto_email_enabled,sms_enabled,response_guard_enabled)
      values(u,'Activation QA',s||'@example.invalid',s,true,'group',now()+case when i=5 then interval '32 hours' else interval '6 days' end,'sub_'||s,false,false,false) returning id into a;
    perform set_config('request.jwt.claim.sub',s,true);
    if i=1 then
      if public.rc_my_activation()->>'enabled' is distinct from 'false' then raise exception 'default opt-in'; end if;
      perform public.rc_my_activation(true);
      perform public.rc_my_activation(false);
      if exists(select 1 from public.rc_activation_batch()) then raise exception 'disabled';end if;
    end if;
    perform public.rc_my_activation(true);
    update public.rc_activation set enrolled_at=now()-case when i=3 then interval '60 hours' else interval '30 hours' end,enabled_at=now()-interval '60 hours' where client_id=a;
    if i in (2,3) then
      insert into public.visitors(client_id,session_id,page_url,last_ping_at) values(a,s,'https://example.invalid/',now()-case when i=2 then interval '50 hours' else interval '1 hour' end);
    end if;
    if i=4 then
      insert into public.leads(client_id,session_id,status,email) values(a,s,'open','fixture@example.invalid');
      update public.leads set status='converted' where client_id=a;
    end if;
    if i<=5 then
      select array_agg(kind) into seen from public.rc_activation_batch();
      ev:=(array['install','quiet','inquiry','win','trial'])[i];
      if seen is distinct from array[ev] then raise exception 'Expected %, got %',ev,seen; end if;
      if exists(select 1 from public.rc_activation_batch()) then raise exception 'Duplicate'; end if;
    end if;
  end loop;
  select count(*) into n from public.rc_activation_batch();
  if n<>3 or exists(select 1 from public.rc_activation_batch()) then raise exception 'budget'; end if;
end $qa$;
select kind,count(*) from public.rc_activation_log group by kind;
rollback;
