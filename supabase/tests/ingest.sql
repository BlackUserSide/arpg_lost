-- Only after storage.sql in the same disposable cluster.
\set ON_ERROR_STOP on
\ir ../migrations/20261229010000_beta_ingest.sql
\ir ../rollback/20261229010000_beta_ingest.sql
\ir ../migrations/20261229010000_beta_ingest.sql

begin;
do $$
declare
  client text;
begin
  foreach client in array array['anon','authenticated','telemetry_writer'] loop
    if has_table_privilege(client, 'telemetry.events', 'DELETE,TRUNCATE')
      or has_table_privilege(client, 'telemetry.ingest_budget', 'SELECT,INSERT,UPDATE,DELETE')
      or has_function_privilege(client, 'telemetry.accept_event(jsonb)', 'EXECUTE')
      or has_function_privilege(client, 'telemetry.accept_batch(jsonb,timestamptz)', 'EXECUTE')
        <> (client = 'telemetry_writer') then
      raise exception 'unexpected access for %', client;
    end if;
  end loop;
end;
$$;

-- Seed near the limits. Pin future bucket starts so a real minute rollover cannot reset them.
update telemetry.ingest_budget set minute_start = date_trunc('minute', now()) + interval '1 minute',
  minute_count = 119, day_start = now() + interval '1 minute',
  day_count = 1998;
do $$
declare
  e jsonb := jsonb_build_object(
    'v', 1, 'event', 'session_started', 'installation_id', gen_random_uuid(),
    'event_id', gen_random_uuid(), 'session_id', gen_random_uuid(),
    'build_id', 'pages-123456-1', 'qa', 'clean', 'has_character', false,
    'at', to_char(now() at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
  );
  deadline timestamptz := now() + interval '1 hour';
  failed_constraint text;
begin
  -- Reject even a fresh event at beta close, and a stale one during collection.
  begin
    perform telemetry.accept_batch(jsonb_build_array(e), clock_timestamp());
    raise exception 'write accepted after beta close';
  exception when invalid_parameter_value then
    if sqlerrm <> 'closed beta' then raise; end if;
  end;
  begin
    perform telemetry.accept_batch(jsonb_build_array(e || jsonb_build_object(
      'at', to_char((now() - interval '720 hours') at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
    )), deadline);
    raise exception 'stale upload accepted';
  exception when check_violation then
    get stacked diagnostics failed_constraint = constraint_name;
    if failed_constraint <> 'unexpired' then raise; end if;
  end;
  assert not exists (table telemetry.events);
  if telemetry.accept_batch(jsonb_build_array(e), deadline) <> '{"results":["accepted"]}'::jsonb then
    raise exception 'last minute slot denied';
  end if;
  if not (telemetry.accept_batch(jsonb_build_array(e), deadline) ? 'retry_after') then
    raise exception 'duplicate escaped minute limit';
  end if;
  update telemetry.ingest_budget set minute_start = '-infinity';
  if not (telemetry.accept_batch(jsonb_build_array(e,e), deadline) ? 'retry_after') then
    raise exception 'daily limit exceeded';
  end if;
  if telemetry.accept_batch(jsonb_build_array(e), deadline) <> '{"results":["accepted"]}'::jsonb then
    raise exception 'last daily slot denied';
  end if;
  if not exists (select from telemetry.ingest_budget where minute_count = 1 and day_count = 2000) then
    raise exception 'unexpected counts';
  end if;
  update telemetry.ingest_budget set day_start = '-infinity', minute_start = '-infinity';
  e := e || jsonb_build_object('event_id', gen_random_uuid(), 'session_id', gen_random_uuid());
  begin
    perform telemetry.accept_batch(jsonb_build_array(e, '{}'::jsonb), deadline);
    raise exception 'invalid row accepted';
  exception when invalid_parameter_value or not_null_violation then null;
  end;
  if (select count(*) from telemetry.events) <> 1
    or (select day_count from telemetry.ingest_budget) <> 2000 then
    raise exception 'partial batch committed';
  end if;
  if telemetry.accept_batch(jsonb_build_array(e), deadline) <> '{"results":["accepted"]}'::jsonb then
    raise exception 'first slot denied';
  end if;
  if (select day_count from telemetry.ingest_budget) <> 1 then
    raise exception 'daily reset failed';
  end if;
end;
$$;
rollback;
