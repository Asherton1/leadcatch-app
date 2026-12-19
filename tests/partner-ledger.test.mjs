import test from 'node:test'
import {execFileSync} from 'node:child_process'
import {existsSync,mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'

// Only a disposable local socket. No application URL, service key or live account.
test('Partner ledger: verified onboarding, owner isolation, rankings, release and settlement', t=>{
  const base='/usr/lib/postgresql'
  const bin=existsSync(base)&&readdirSync(base).sort((a,b)=>Number(b)-Number(a))
    .map(v=>join(base,v,'bin')).find(b=>existsSync(join(b,'initdb')))
  if(!bin||process.getuid?.()===0){
    if(process.env.GITHUB_ACTIONS==='true')throw new Error('PostgreSQL server binaries required on CI')
    return t.skip('Run with a non-root Linux PostgreSQL installation')
  }
  const dir=mkdtempSync(join(tmpdir(),'rc-pg-'))
  const data=join(dir,'data')
  function run(exe,args,input){
    return execFileSync(join(bin,exe),args,{input,encoding:'utf8',stdio:['pipe','pipe','pipe'],
      env:{PATH:process.env.PATH,LC_ALL:'C',HOME:dir}})
  }
  let started=false
  try{
    run('initdb',['-D',data,'-E','UTF8','--auth-local=peer','--no-locale'])
    run('pg_ctl',['-D',data,'-l',join(dir,'server.log'),'-o',"-c listen_addresses='' -k "+dir,'-w','start'])
    started=true
    const sql=s=>run('psql',['-X','-h',dir,'-d','postgres','-v','ON_ERROR_STOP=1','-q'],s)
    sql(`
      create role anon;
      create role authenticated;
      create role service_role;
      create schema auth;
      create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,deleted_at timestamptz,raw_user_meta_data jsonb);
      create function auth.uid() returns uuid language sql stable as $$select current_setting('test.actor',true)::uuid$$;
      create table public.clients(id uuid default gen_random_uuid(),user_id uuid,is_admin boolean,company_name text,
        active boolean,plan text,stripe_customer_id text,stripe_subscription_id text,trial_ends_at timestamptz,last_payment_at timestamptz);
    `)
    for(const name of ['202612180001_partner_ledger','202612190001_partner_review','202612190002_partner_applications','202612190003_partner_performance','202612190004_partner_payouts']){
      sql(readFileSync(join('supabase','migrations',name+'.sql'),'utf8'))
    }
    sql(`
      set plpgsql.check_asserts=on;
      insert into auth.users(id,email,email_confirmed_at) values
        ('00000000-0000-4000-8000-000000000001','hello@userecapture.com',now()),
        ('00000000-0000-4000-8000-000000000002','sample@example.com',null),
        ('00000000-0000-4000-8000-000000000003','other@example.com',now());
      insert into clients(user_id,is_admin) values('00000000-0000-4000-8000-000000000001',true);
      insert into rc_partner_applications(applicant,agency,email) values('Test','Sample','sample@example.com');
      set test.actor='00000000-0000-4000-8000-000000000001';
      do $$ begin
        assert jsonb_array_length(rc_admin_applications())=1;
        perform rc_decide_application((select id from rc_partner_applications),'approved');
      end $$;
      set test.actor='00000000-0000-4000-8000-000000000002';
      do $$ begin assert rc_activate_partner()='unverified'; end $$;
      update auth.users set email_confirmed_at=now() where id=auth.uid();
      set role authenticated;
      do $$ begin
        assert rc_activate_partner()='active';
        assert rc_activate_partner()='active';
        assert length(rc_partner_summary()->>'code')=32;
        begin perform rc_payout_workspace(); raise exception 'Partner read admin ledger';
        exception when insufficient_privilege then null; end;
        begin perform 1 from rc_commissions; raise exception 'Partner read raw ledger';
        exception when insufficient_privilege then null; end;
      end $$;
      reset role;
      insert into auth.users(id,email,raw_user_meta_data)
        select '00000000-0000-4000-8000-000000000004','client@example.com',jsonb_build_object('partner_ref',code) from rc_partners;
      update rc_referrals set joined_at=now()-interval '60 days';
      insert into clients(user_id,company_name,active,plan,stripe_customer_id,stripe_subscription_id,last_payment_at)
        values('00000000-0000-4000-8000-000000000004','Example',true,'pro','cus','sub',now());
      set role service_role;
      select rc_note_invoice('a','cus','sub',39700,now()-interval '40 days');
      select rc_note_invoice('a','cus','sub',39700,now()-interval '40 days');
      select rc_note_invoice('b','cus','sub',39700,now()-interval '2 days');
      select rc_note_invoice('c','cus','wrong',39700,now());
      reset role;
      set test.actor='00000000-0000-4000-8000-000000000003';
      set role authenticated;
      do $$ begin assert rc_partner_summary() is null; assert rc_activate_partner()='none'; end $$;
      set test.actor='00000000-0000-4000-8000-000000000001';
      do $$
      declare
        partner uuid:='00000000-0000-4000-8000-000000000002';
        batch uuid;
        report jsonb;
      begin
        assert jsonb_array_length(rc_admin_ledger())=2;
        assert rc_payout_workspace()='[]'::jsonb;
        perform rc_review_invoice('a',partner,7940,39700,'approved','');
        perform rc_review_invoice('b',partner,7940,39700,'approved','');
        report:=rc_partner_performance()->'partners'->0;
        assert report->'plans'->>0='pro';
        assert report->'days'->0->>'firsts'='0' and report->'days'->1->>'firsts'='1';
        begin perform rc_prepare_batch(partner,array['a','a'],15880); raise exception 'duplicate accepted';
        exception when raise_exception then if sqlerrm<>'Selection changed' then raise; end if; end;
        batch:=rc_prepare_batch(partner,array['a','b'],15880);
        begin perform rc_prepare_batch(partner,array['a'],7940); raise exception 'reserved twice';
        exception when raise_exception then if sqlerrm<>'Selection changed' then raise; end if; end;
        perform rc_close_batch(batch,partner,15880,'release',null,null,null);
        batch:=rc_prepare_batch(partner,array['a'],7940);
        begin perform rc_close_batch(batch,partner,7941,'record','ACH','test-1',current_date); raise exception 'wrong amount';
        exception when raise_exception then if sqlerrm<>'Batch changed' then raise; end if; end;
        perform rc_close_batch(batch,partner,7940,'record','ACH','test-1',current_date);
        batch:=rc_prepare_batch(partner,array['b'],7940);
        begin perform rc_close_batch(batch,partner,7940,'record','Stripe','test-1',current_date); raise exception 'reference reused';
        exception when unique_violation then null; end;
        perform rc_close_batch(batch,partner,7940,'record','Stripe','test-2',current_date);
        assert rc_payout_workspace()->0->>'reference'='test-1';
      end $$;
      set test.actor='00000000-0000-4000-8000-000000000002';
      do $$ begin
        assert jsonb_array_length(rc_partner_summary()->'payouts')=2;
        assert rc_partner_summary()->'entries'->0->>'status'='Paid';
      end $$;
    `)
  }finally{
    if(started)run('pg_ctl',['-D',data,'-m','fast','-w','stop'])
    rmSync(dir,{recursive:true,force:true})
  }
})
