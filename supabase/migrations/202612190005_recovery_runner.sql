-- Only the scheduler reads the raw random value. Never put it in cron.job.
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'rc_recovery_runner') then
    perform vault.create_secret(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'rc_recovery_runner');
  end if;
end $$;

create or replace function public.rc_recovery_digest()
returns text language sql stable security definer set search_path = ''
as $$
  select encode(sha256(convert_to(decrypted_secret, 'UTF8')), 'hex')
  from vault.decrypted_secrets where name = 'rc_recovery_runner'
$$;
revoke all on function public.rc_recovery_digest() from public, anon, authenticated;
grant execute on function public.rc_recovery_digest() to service_role;

-- Only modify the existing production job, retaining its owner and cadence.
do $$
declare job bigint;
begin
  select jobid into job from cron.job where jobname = 'rc-send-emails' and username = current_user;
  if job is null then raise exception 'Missing recovery job'; end if;
  perform cron.alter_job(job, command := $cmd$
    select net.http_get(
      url := 'https://www.userecapture.com/api/cron/send-emails',
      headers := jsonb_build_object('Authorization', 'Bearer ' || decrypted_secret),
      timeout_milliseconds := 60000
    ) from vault.decrypted_secrets where name = 'rc_recovery_runner'
  $cmd$);
end $$;
