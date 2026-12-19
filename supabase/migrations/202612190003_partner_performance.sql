-- Apply after 202612190001_partner_review.sql. Aggregate only, no ledger mutations.
begin;
create function public.rc_partner_performance() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  cutoff date := (now() at time zone 'UTC')::date;
begin
  perform public.rc_require_reviewer();
  return (
    with approved as (
      select owner_id, member_id, (paid_at at time zone 'UTC')::date as day_paid,
        basis_cents,commission_cents,
        row_number() over (partition by owner_id,member_id order by paid_at,invoice_id) as seq
      from public.rc_commissions where review='approved' and paid_at<=now()
    ), daily as (
      select owner_id,cutoff-day_paid as age,sum(basis_cents) as gross,
        sum(commission_cents) as earned,count(*) filter(where seq=1) as firsts
      from approved where day_paid>=cutoff-180 and day_paid<cutoff
      group by owner_id,day_paid
    ), totals as (
      select owner_id,jsonb_agg(jsonb_build_object(
        'age',age,'gross',gross,'earned',earned,'firsts',firsts
      ) order by age) as days from daily group by owner_id
    ), current_plans as (
      select a.owner_id,jsonb_agg(coalesce(c.plan::text,'')) as plans
      from approved a
      join lateral (
        select plan from public.clients where user_id=a.member_id and active is true
          and nullif(stripe_subscription_id,'') is not null
          and (trial_ends_at is null or trial_ends_at<=now())
        order by last_payment_at desc nulls last,id limit 1
      ) c on true where a.seq=1 group by a.owner_id
    )
    select jsonb_build_object('through',cutoff-1,'partners',coalesce(jsonb_agg(jsonb_build_object(
      'id',p.owner_id,'name',p.display_name,'enabled',p.enabled,
      'plans',coalesce(c.plans,'[]'::jsonb),'days',coalesce(t.days,'[]'::jsonb)
    ) order by p.display_name,p.owner_id),'[]'::jsonb))
    from public.rc_partners p left join totals t on t.owner_id=p.owner_id
      left join current_plans c on c.owner_id=p.owner_id
  );
end $$;
revoke all on function public.rc_partner_performance() from public,anon;
grant execute on function public.rc_partner_performance() to authenticated;
commit;
