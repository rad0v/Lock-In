-- Apply after 202610160001_clerk_cloud.sql. Preserves existing records and grants.
-- Serializes each owner's transitions and validates all client input on the server.
begin;

create or replace function public.lockin_reconcile() returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  v_owner text := public.lockin_owner();
  r record;
  v_state jsonb;
  v_tz text;
  v_kind text;
  v_dates date[];
  v_date date;
  v_end date;
  v_target integer;
  v_count integer;
  v_offset integer;
  v_length integer;
  v_required integer;
  v_satisfied boolean;
  v_changed boolean;
begin
  if v_owner is null then raise exception 'Sign in required'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(v_owner, 0));
  for r in
    select a.id, a.state, c.definition
    from public.attempts a join public.commitments c on c.id = a.commitment_id
    where a.owner_id = v_owner and a.state->>'status' in ('active','paused')
    for update of a
  loop
    v_state := r.state;
    v_tz := r.definition->>'timeZone';
    v_kind := r.definition->'pace'->>'kind';
    v_end := public.lockin_end_date(r.definition, v_state);
    select array_agg(d::date order by d)
      into v_dates
      from pg_catalog.generate_series(
        (v_state->>'startDate')::date::timestamp,
        v_end::timestamp,
        interval '1 day'
      ) d
      where not public.lockin_paused_on(v_state, d::date);
    v_satisfied := true;
    v_changed := false;

    if v_kind = 'weekly' then
      v_offset := 1;
      while v_offset <= coalesce(array_length(v_dates, 1), 0) loop
        v_length := least(7, (r.definition->>'duration')::integer - v_offset + 1);
        if v_length <= 0 or v_offset + v_length - 1 > array_length(v_dates, 1) then
          v_satisfied := false;
          exit;
        end if;
        v_date := v_dates[v_offset + v_length - 1];
        v_required := ceil(
          (r.definition->'pace'->>'count')::numeric * v_length::numeric / 7
        )::integer;
        select count(*)::integer into v_count
        from public.check_ins l
        where l.owner_id = v_owner and l.attempt_id = r.id
          and l.date = any(v_dates[v_offset:v_offset + v_length - 1])
          and l.count >= 1;
        if v_count < v_required then
          v_satisfied := false;
          if clock_timestamp() >= (((v_date + 1)::timestamp at time zone v_tz) + interval '24 hours') then
            v_state := v_state || jsonb_build_object(
              'status','broken','failureDate',v_date,'failureReason','quota'
            );
            v_state := jsonb_set(v_state, '{events}', coalesce(v_state->'events','[]'::jsonb)
              || jsonb_build_array(public.lockin_event('broken',v_tz,v_date)));
            v_changed := true;
            exit;
          end if;
        end if;
        v_offset := v_offset + 7;
      end loop;
    else
      foreach v_date in array coalesce(v_dates, array[]::date[]) loop
        if v_kind = 'custom' and not exists (
          select 1 from jsonb_array_elements_text(r.definition->'pace'->'days') x
          where x::integer = extract(isodow from v_date)::integer - 1
        ) then continue; end if;
        v_target := case when v_kind = 'daily'
          then (r.definition->'pace'->>'count')::integer else 1 end;
        select coalesce(max(l.count),0) into v_count
        from public.check_ins l
        where l.owner_id = v_owner and l.attempt_id = r.id and l.date = v_date;
        if v_count < v_target then
          v_satisfied := false;
          if clock_timestamp() >= (((v_date + 1)::timestamp at time zone v_tz) + interval '24 hours') then
            v_state := v_state || jsonb_build_object(
              'status','broken','failureDate',v_date,'failureReason','missed'
            );
            v_state := jsonb_set(v_state, '{events}', coalesce(v_state->'events','[]'::jsonb)
              || jsonb_build_array(public.lockin_event('broken',v_tz,v_date)));
            v_changed := true;
            exit;
          end if;
        end if;
      end loop;
    end if;

    if not v_changed and v_state->>'status' = 'active'
      and coalesce(array_length(v_dates,1),0) = (r.definition->>'duration')::integer
      and v_satisfied
      and clock_timestamp() >= ((v_end + 1)::timestamp at time zone v_tz)
    then
      v_state := v_state || jsonb_build_object(
        'status','completed','completedAt',clock_timestamp()
      );
      v_state := jsonb_set(v_state, '{events}', coalesce(v_state->'events','[]'::jsonb)
        || jsonb_build_array(public.lockin_event('completed',v_tz,v_end)));
      v_changed := true;
    end if;
    if v_changed then
      update public.attempts set state = v_state
      where id = r.id and owner_id = v_owner;
    end if;
  end loop;
end;
$$;

create or replace function public.lockin_create(p_request_id uuid, p_definition jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_owner text := public.lockin_owner();
  v_tz text := p_definition->>'timeZone';
  v_start date;
  v_duration integer;
  v_kind text := p_definition->'pace'->>'kind';
  v_target integer;
  v_state jsonb;
  v_created timestamptz;
  v_existing jsonb;
begin
  if v_owner is null then raise exception 'Sign in required'; end if;
  perform public.lockin_reconcile();
  select c.definition || a.state || jsonb_build_object(
    'id', a.id, 'attemptId', a.id, 'commitmentId', a.commitment_id, 'createdAt', a.created_at
  ) into v_existing
  from public.attempts a join public.commitments c on c.id = a.commitment_id
  where a.id = p_request_id and a.owner_id = v_owner;
  if v_existing is not null then return v_existing; end if;

  if v_tz is null or not exists (
    select 1 from pg_catalog.pg_timezone_names where name = v_tz
  ) then raise exception 'Invalid time zone'; end if;
  begin
    v_start := (p_definition->>'startDate')::date;
    v_duration := (p_definition->>'duration')::integer;
  exception when others then raise exception 'Invalid dates'; end;
  if p_request_id is null or jsonb_typeof(p_definition) <> 'object'
    or p_definition->>'path' is null or p_definition->>'path' not in ('build', 'quit')
    or coalesce(length(btrim(p_definition->>'name')), 0) not between 1 and 80
    or coalesce(length(p_definition->>'description'), 0) > 300
    or coalesce(length(btrim(p_definition->>'reward')), 0) not between 1 and 120
    or v_start < (clock_timestamp() at time zone v_tz)::date
    or v_start is null or v_duration is null or v_duration not between 1 and 365
    or v_kind is null or v_kind not in ('daily', 'weekly', 'custom')
  then raise exception 'Invalid commitment'; end if;
  if v_kind in ('daily', 'weekly') then
    v_target := (p_definition->'pace'->>'count')::integer;
    if v_target is null or v_target < 1
      or (v_kind = 'weekly' and v_target > 7)
      or (v_kind = 'daily' and v_target > 99)
      or (v_kind = 'daily' and p_definition->>'path' = 'quit' and v_target <> 1)
    then raise exception 'Invalid pace'; end if;
  elsif jsonb_typeof(p_definition->'pace'->'days') is distinct from 'array'
    or jsonb_array_length(p_definition->'pace'->'days') not between 1 and 7
    or exists (select 1 from jsonb_array_elements(p_definition->'pace'->'days') x where jsonb_typeof(x) <> 'number' or x::text !~ '^[0-6]$')
    then raise exception 'Invalid pace';
  end if;

  if v_kind = 'custom' then
    if (select count(*) <> count(distinct x) from jsonb_array_elements(p_definition->'pace'->'days') x)
      or not exists (
        select 1 from pg_catalog.generate_series(v_start::timestamp, (v_start + v_duration - 1)::timestamp, interval '1 day') d
        where exists (
          select 1 from jsonb_array_elements_text(p_definition->'pace'->'days') x
          where x::integer = extract(isodow from d)::integer - 1
        )
      )
    then raise exception 'Choose days that occur during your challenge'; end if;
  end if;

  p_definition := jsonb_build_object(
    'path',p_definition->>'path','name',btrim(p_definition->>'name'),
    'description',coalesce(p_definition->>'description',''),
    'startDate',v_start,'duration',v_duration,'pace',p_definition->'pace',
    'reward',btrim(p_definition->>'reward'),'timeZone',v_tz
  );
  v_created := clock_timestamp();
  v_state := jsonb_build_object(
    'startDate', v_start,
    'status', 'active',
    'pauses', '[]'::jsonb,
    'events', jsonb_build_array(public.lockin_event('locked', v_tz, v_start))
  );
  insert into public.commitments(id, owner_id, definition, created_at)
    values (p_request_id, v_owner, p_definition - 'timeZone' || jsonb_build_object('timeZone', v_tz), v_created);
  insert into public.attempts(id, commitment_id, owner_id, state, created_at)
    values (p_request_id, p_request_id, v_owner, v_state, v_created);
  return p_definition || v_state || jsonb_build_object(
    'id', p_request_id, 'attemptId', p_request_id,
    'commitmentId', p_request_id, 'createdAt', v_created
  );
end;
$$;

create or replace function public.lockin_log(p_attempt uuid, p_date date, p_count integer)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_owner text := public.lockin_owner();
  v_def jsonb;
  v_state jsonb;
  v_tz text;
  v_target integer;
  v_kind text;
begin
  if v_owner is null then raise exception 'Sign in required'; end if;
  perform public.lockin_reconcile();
  select c.definition, a.state into v_def, v_state
  from public.attempts a join public.commitments c on c.id = a.commitment_id
  where a.id = p_attempt and a.owner_id = v_owner for update of a;
  if v_def is null or v_state->>'status' not in ('active', 'paused')
    then raise exception 'Attempt unavailable'; end if;
  v_tz := v_def->>'timeZone';
  v_kind := v_def->'pace'->>'kind';
  v_target := case when v_kind = 'daily' then (v_def->'pace'->>'count')::integer else 1 end;
  if p_date is null or p_count is null
    or p_date < (v_state->>'startDate')::date
    or p_date > public.lockin_end_date(v_def, v_state)
    or public.lockin_paused_on(v_state, p_date)
    or p_date > (clock_timestamp() at time zone v_tz)::date
    or clock_timestamp() >= (((p_date + 1)::timestamp at time zone v_tz) + interval '24 hours')
    or p_count < 0 or p_count > v_target
  then raise exception 'Check-in unavailable'; end if;
  if v_kind = 'custom' and not exists (
    select 1 from jsonb_array_elements_text(v_def->'pace'->'days') x
    where x::integer = extract(isodow from p_date)::integer - 1
  ) then raise exception 'Rest date'; end if;
  insert into public.check_ins(attempt_id, owner_id, date, count, outcome)
    values (p_attempt, v_owner, p_date, p_count,
      case when p_count >= v_target then 'success' else 'partial' end)
  on conflict (attempt_id, date) do update
    set count = excluded.count, outcome = excluded.outcome, updated_at = clock_timestamp();
  perform public.lockin_reconcile();
end;
$$;

create or replace function public.lockin_fail(p_attempt uuid, p_date date) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_owner text := public.lockin_owner();
  v_def jsonb;
  v_state jsonb;
  v_tz text;
begin
  perform public.lockin_reconcile();
  select c.definition, a.state into v_def, v_state
  from public.attempts a join public.commitments c on c.id = a.commitment_id
  where a.id = p_attempt and a.owner_id = v_owner for update of a;
  if v_def is null then raise exception 'Attempt unavailable'; end if;
  v_tz := v_def->>'timeZone';
  if p_date is null or v_state->>'status' not in ('active','paused')
    or p_date < (v_state->>'startDate')::date
    or p_date > public.lockin_end_date(v_def, v_state)
    or public.lockin_paused_on(v_state, p_date)
    or p_date > (clock_timestamp() at time zone v_tz)::date
    or clock_timestamp() >= (((p_date + 1)::timestamp at time zone v_tz) + interval '24 hours')
  then raise exception 'Failure date unavailable'; end if;
  if v_def->'pace'->>'kind' = 'custom' and not exists (
    select 1 from jsonb_array_elements_text(v_def->'pace'->'days') x
    where x::integer = extract(isodow from p_date)::integer - 1
  ) then raise exception 'Rest date'; end if;
  insert into public.check_ins(attempt_id, owner_id, date, count, outcome)
    values (p_attempt, v_owner, p_date, 0, 'missed')
  on conflict (attempt_id, date) do update
    set count = 0, outcome = 'missed', updated_at = clock_timestamp();
  if v_def->'pace'->>'kind' <> 'weekly' then
    v_state := v_state || jsonb_build_object(
      'status','broken','failureDate',p_date,'failureReason','explicit'
    );
    v_state := jsonb_set(v_state, '{events}', coalesce(v_state->'events','[]'::jsonb)
      || jsonb_build_array(public.lockin_event('broken', v_tz, p_date)));
    update public.attempts set state = v_state where id = p_attempt and owner_id = v_owner;
  end if;
end;
$$;

-- Only the database scheduler can reconcile every account. Restore the caller's
-- claims even when an attempt fails, and never expose this function to app roles.
create or replace function public.lockin_sweep() returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_owner text;
  v_claims text := current_setting('request.jwt.claims', true);
begin
  for v_owner in
    select distinct owner_id from public.attempts
    where state->>'status' in ('active', 'paused')
    order by owner_id
  loop
    perform set_config('request.jwt.claims', jsonb_build_object('sub', v_owner)::text, true);
    perform public.lockin_reconcile();
  end loop;
  perform set_config('request.jwt.claims', coalesce(v_claims, ''), true);
exception when others then
  perform set_config('request.jwt.claims', coalesce(v_claims, ''), true);
  raise;
end;
$$;

revoke all on function public.lockin_sweep(), public.lockin_owner(),
  public.lockin_event(text,text,date), public.lockin_end_date(jsonb,jsonb),
  public.lockin_paused_on(jsonb,date), public.lockin_reconcile()
  from public, anon, authenticated;
revoke all on function public.lockin_snapshot(), public.lockin_create(uuid,jsonb),
  public.lockin_log(uuid,date,integer), public.lockin_pause(uuid),
  public.lockin_resume(uuid), public.lockin_fail(uuid,date),
  public.lockin_restart(uuid,uuid,text,text) from public, anon;
grant usage on schema public to authenticated;
grant execute on function public.lockin_snapshot(), public.lockin_create(uuid,jsonb),
  public.lockin_log(uuid,date,integer), public.lockin_pause(uuid),
  public.lockin_resume(uuid), public.lockin_fail(uuid,date),
  public.lockin_restart(uuid,uuid,text,text) to authenticated;

-- Supabase: enable pg_cron in Database > Extensions before applying this file.
-- If unavailable (e.g. an isolated test database), read/write reconciliation works.
do $$
begin
  if exists (select 1 from pg_catalog.pg_extension where extname = 'pg_cron') then
    perform cron.schedule('lockin-expiry', '*/5 * * * *', 'select public.lockin_sweep()');
  end if;
end;
$$;

commit;
