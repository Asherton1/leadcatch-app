alter table public.clients
  add column billing_status text,
  add column billing_cancel_at timestamptz,
  add column billing_period_end timestamptz;

-- Settings can edit ordinary preferences. Subscription state is server-managed.
create function public.rc_protect_billing() returns trigger language plpgsql set search_path='' as $$
begin
  if current_user in ('authenticated','anon') then
    if tg_op='INSERT' then
      if new.user_id is distinct from auth.uid() or new.user_id is null or new.is_admin is true
         or new.stripe_customer_id is not null or new.stripe_subscription_id is not null
         or new.billing_status is not null or new.last_payment_at is not null
         or new.plan='admin' then raise exception 'Invalid trial account'; end if;
      new.trial_ends_at:=now()+interval '7 days';
      new.billing_cancel_at:=null;
      new.billing_period_end:=null;
    elsif (new.user_id,new.is_admin,new.stripe_customer_id,new.stripe_subscription_id,
      new.billing_status,new.billing_period_end,new.billing_cancel_at,new.trial_ends_at,
      new.plan,new.active,new.last_payment_at)
      is distinct from (old.user_id,old.is_admin,old.stripe_customer_id,old.stripe_subscription_id,
      old.billing_status,old.billing_period_end,old.billing_cancel_at,old.trial_ends_at,
      old.plan,old.active,old.last_payment_at) then
      raise exception 'Billing changes require server verification';
    end if;
  end if;
  return new;
end $$;
create trigger rc_protect_billing before insert or update on public.clients
for each row execute function public.rc_protect_billing();
