-- Apply after 202612180001_partner_ledger. No bank or Stripe actions.
begin;
create table public.rc_review_log (
  invoice_id text primary key references public.rc_commissions(invoice_id),
  reviewer uuid not null,
  decision text not null check(decision in ('approved','excluded')),
  reason text not null,
  reviewed_at timestamptz not null default now()
);
alter table public.rc_review_log enable row level security;
revoke all on public.rc_review_log from public,anon,authenticated;

-- Require both the existing admin flag and a verified admin identity.
create function public.rc_require_reviewer() returns void
language plpgsql security definer set search_path='' as $$
begin
  if not exists (
    select 1 from auth.users u join public.clients c on c.user_id=u.id
    where u.id=auth.uid() and c.is_admin is true and u.email_confirmed_at is not null
    and lower(u.email) in ('hello@userecapture.com','asherton@userecapture.com')
  ) then
    raise exception 'Admin required' using errcode='42501';
  end if;
end $$;
revoke all on function public.rc_require_reviewer() from public,anon,authenticated;

create function public.rc_admin_ledger() returns jsonb
language plpgsql security definer set search_path='' as $$
begin
  perform public.rc_require_reviewer();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id',e.invoice_id,'partner',p.display_name,'owner',p.owner_id,
      'account',coalesce((select nullif(trim(c.company_name),'') from public.clients c
                          where c.user_id=e.member_id limit 1),'Account '||left(r.id::text,6)),
      'basis',e.basis_cents,'amount',e.commission_cents,'at',e.paid_at,
      'status',case when e.payout_id is not null then 'paid' else e.review end,
      'method',s.method,'settled',s.paid_at,'reason',l.reason,'reviewed',l.reviewed_at
    ) order by e.paid_at desc,e.invoice_id)
    from public.rc_commissions e
    join public.rc_partners p on p.owner_id=e.owner_id
    join public.rc_referrals r on r.member_id=e.member_id and r.owner_id=e.owner_id
    left join public.rc_partner_payouts s on s.id=e.payout_id and s.owner_id=e.owner_id
    left join public.rc_review_log l on l.invoice_id=e.invoice_id
  ),'[]'::jsonb);
end $$;

create function public.rc_review_invoice(invoice_key text, partner_key uuid, expected_amount bigint,
  expected_basis bigint, decision_key text, review_note text)
returns void language plpgsql security definer set search_path='' as $$
begin
  perform public.rc_require_reviewer();
  if decision_key is null or decision_key not in ('approved','excluded')
    or length(trim(coalesce(review_note,'')))>240
    or (decision_key='excluded' and trim(coalesce(review_note,''))='') then
    raise exception 'Invalid review';
  end if;
  update public.rc_commissions set review=decision_key
    where invoice_id=invoice_key and owner_id=partner_key and review='pending'
    and payout_id is null and commission_cents=expected_amount and basis_cents=expected_basis;
  if not found then raise exception 'Review changed' using errcode='P0002'; end if;
  insert into public.rc_review_log(invoice_id,reviewer,decision,reason)
    values(invoice_key,auth.uid(),decision_key,trim(coalesce(review_note,'')));
end $$;
revoke all on function public.rc_admin_ledger() from public,anon;
revoke all on function public.rc_review_invoice(text,uuid,bigint,bigint,text,text) from public,anon;
grant execute on function public.rc_admin_ledger() to authenticated;
grant execute on function public.rc_review_invoice(text,uuid,bigint,bigint,text,text) to authenticated;
commit;
