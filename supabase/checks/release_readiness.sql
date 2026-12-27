-- Run in Supabase SQL Editor after 202610160002_release_hardening.sql.
-- Read-only: no account data, tokens or private commitment fields are returned.
-- Each row's passed column should be true. Runs can take five minutes to appear.
with rpc(signature) as (
  values ('public.lockin_snapshot()'), ('public.lockin_create(uuid,jsonb)'),
    ('public.lockin_log(uuid,date,integer)'), ('public.lockin_pause(uuid)'),
    ('public.lockin_resume(uuid)'), ('public.lockin_fail(uuid,date)'),
    ('public.lockin_restart(uuid,uuid,text,text)')
), checks as (
  select 'pg_cron enabled' as check_name,
    exists (select 1 from pg_catalog.pg_extension where extname = 'pg_cron') as passed
  union all
  select signature || ': authenticated only',
    has_function_privilege('authenticated', signature, 'EXECUTE')
    and not has_function_privilege('anon', signature, 'EXECUTE')
  from rpc
  union all
  select 'scheduler sweep restricted to database owner',
    not has_function_privilege('authenticated', 'public.lockin_sweep()', 'EXECUTE')
    and not has_function_privilege('anon', 'public.lockin_sweep()', 'EXECUTE')
  union all
  select t.name || ': RLS enabled and direct app access denied',
    c.relrowsecurity
    and not has_table_privilege('authenticated', c.oid, 'SELECT,INSERT,UPDATE,DELETE')
    and not has_table_privilege('anon', c.oid, 'SELECT,INSERT,UPDATE,DELETE')
  from (values ('commitments'), ('attempts'), ('check_ins')) t(name)
  join pg_catalog.pg_class c on c.oid = ('public.' || t.name)::regclass
  union all
  select 'expiry job scheduled every five minutes',
    exists (select 1 from cron.job where jobname = 'lockin-expiry'
      and active and schedule = '*/5 * * * *'
      and command = 'select public.lockin_sweep()')
  union all
  select 'most recent expiry run succeeded', coalesce((
    select d.status = 'succeeded'
    from cron.job_run_details d join cron.job j using (jobid)
    where j.jobname = 'lockin-expiry' and d.end_time is not null
    order by d.start_time desc limit 1
  ), false)
)
select check_name, passed from checks order by check_name;
