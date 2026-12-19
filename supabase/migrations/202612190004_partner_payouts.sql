-- After partner_review. Reconciliation only. No transfers, provider calls or emails.
begin;
create table public.rc_payout_batches (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null references public.rc_partners(owner_id),
 invoices text[] not null check(cardinality(invoices) between 1 and 200),
 amount bigint not null check(amount>0),
 prepared_at timestamptz not null default now(),
 prepared_by uuid not null,
 closed_at timestamptz,
 closed_by uuid,
 payout_id uuid unique,
 unique(owner_id,id),
 foreign key(owner_id,payout_id) references public.rc_partner_payouts(owner_id,id),
 check ((closed_by is null)=(closed_at is null)),
 check (payout_id is null or closed_at is not null)
);
alter table public.rc_payout_batches enable row level security;
revoke all on public.rc_payout_batches from public,anon,authenticated;
alter table public.rc_commissions add column batch_id uuid,
 add foreign key(owner_id,batch_id) references public.rc_payout_batches(owner_id,id),
 add check(batch_id is null or review='approved');
create index rc_reserved on public.rc_commissions(batch_id) where batch_id is not null;

create function public.rc_payout_workspace() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 perform public.rc_require_reviewer();
 return coalesce((
   select jsonb_agg(jsonb_build_object(
     'id',c.invoice_id,'owner',c.owner_id,'name',p.display_name,'amount',c.commission_cents,
     'at',c.paid_at,'batch',c.batch_id,'prepared',b.prepared_at,'payout',c.payout_id,
     'method',s.method,'reference',s.settlement_ref,'settled',s.paid_at
   ) order by c.paid_at,c.invoice_id)
   from public.rc_commissions c join public.rc_partners p on p.owner_id=c.owner_id
   left join public.rc_payout_batches b on b.id=c.batch_id
   left join public.rc_partner_payouts s on s.id=c.payout_id
   where c.review='approved'
 ),'[]'::jsonb);
end $$;

create function public.rc_prepare_batch(partner_key uuid, items text[], expected bigint)
returns uuid language plpgsql security definer set search_path='' as $$
declare
 selected text[];
 total bigint;
 created uuid;
begin
 perform public.rc_require_reviewer();
 if items is null or cardinality(items) not between 1 and 200 then raise exception 'Invalid selection'; end if;
 select array_agg(invoice_id order by invoice_id),sum(commission_cents)
 into selected,total from (
   select invoice_id,commission_cents from public.rc_commissions
   where owner_id=partner_key and invoice_id=any(items) and review='approved'
     and payout_id is null and batch_id is null
   order by invoice_id for update
 ) locked;
 if cardinality(selected) is distinct from cardinality(items) or total is distinct from expected then
   raise exception 'Selection changed';
 end if;
 insert into public.rc_payout_batches(owner_id,invoices,amount,prepared_by)
 values(partner_key,selected,total,auth.uid()) returning id into created;
 update public.rc_commissions set batch_id=created where invoice_id=any(selected);
 return created;
end $$;

create function public.rc_close_batch(batch_key uuid,partner_key uuid,expected bigint,
 action_key text,channel text,receipt text,settlement_day date)
returns void language plpgsql security definer set search_path='' as $$
declare
 b public.rc_payout_batches%rowtype;
 selected text[];
 total bigint;
 latest date;
 recorded uuid;
begin
 perform public.rc_require_reviewer();
 select * into b from public.rc_payout_batches
 where id=batch_key and owner_id=partner_key and closed_at is null for update;
 if not found or b.amount is distinct from expected then raise exception 'Batch changed'; end if;
 select array_agg(invoice_id order by invoice_id),sum(commission_cents),max((paid_at at time zone 'UTC')::date)
 into selected,total,latest from (
   select invoice_id,commission_cents,paid_at from public.rc_commissions
   where batch_id=b.id and owner_id=partner_key and review='approved' and payout_id is null
   order by invoice_id for update
 ) locked;
 if selected is distinct from b.invoices or total is distinct from b.amount then raise exception 'Batch changed'; end if;
 if action_key='release' then
   update public.rc_commissions set batch_id=null where batch_id=b.id;
 elsif action_key='record' then
   if channel is null or channel not in ('ACH','Stripe') or receipt is null
     or trim(receipt) !~ '^[A-Za-z0-9][A-Za-z0-9._:-]{2,99}$'
     or settlement_day is null or settlement_day<latest or settlement_day>(now() at time zone 'UTC')::date then
     raise exception 'Invalid settlement';
   end if;
   insert into public.rc_partner_payouts(owner_id,settlement_ref,method,paid_at)
   values(partner_key,trim(receipt),channel,settlement_day::timestamp at time zone 'UTC') returning id into recorded;
   update public.rc_commissions set payout_id=recorded where batch_id=b.id;
 else raise exception 'Unknown action';
 end if;
 update public.rc_payout_batches set closed_by=auth.uid(),closed_at=now(),payout_id=recorded where id=b.id;
end $$;
revoke all on function public.rc_payout_workspace() from public,anon;
revoke all on function public.rc_prepare_batch(uuid,text[],bigint) from public,anon;
revoke all on function public.rc_close_batch(uuid,uuid,bigint,text,text,text,date) from public,anon;
grant execute on function public.rc_payout_workspace() to authenticated;
grant execute on function public.rc_prepare_batch(uuid,text[],bigint) to authenticated;
grant execute on function public.rc_close_batch(uuid,uuid,bigint,text,text,text,date) to authenticated;
commit;
