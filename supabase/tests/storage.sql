-- Run only in a new disposable PostgreSQL cluster, never in a hosted project.
\set ON_ERROR_STOP on
create role anon nologin;
create role authenticated nologin;
\ir ../migrations/20261229000000_beta_telemetry.sql
\ir ../rollback/20261229000000_beta_telemetry.sql
\ir ../migrations/20261229000000_beta_telemetry.sql

begin;
set local timezone = 'UTC';
do $$
declare
  base jsonb := jsonb_build_object(
    'v', 1, 'installation_id', gen_random_uuid(), 'session_id', gen_random_uuid(),
    'build_id', 'pages-123456-1', 'qa', 'clean',
    'at', to_char(now(), 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"')
  );
  hero jsonb := jsonb_build_object('character_id', gen_random_uuid(), 'class_id', 'mage');
  run jsonb := jsonb_build_object('run_id', gen_random_uuid());
  started jsonb := base || hero || run || jsonb_build_object(
    'event', 'run_started', 'event_id', gen_random_uuid(),
    'level_before', 1, 'map_level', 10, 'mission', 'standard'
  );
  ended jsonb := base || run || jsonb_build_object(
    'event', 'run_ended', 'event_id', gen_random_uuid(),
    'level_after', 2, 'outcome', 'won', 'elapsed_s', 300
  );
  item jsonb;
  change jsonb;
  first_receipt timestamptz;
  client text;
  command text;
begin
  foreach item in array array[
    ended, started,
    base || hero || jsonb_build_object('event', 'character_created', 'event_id', gen_random_uuid()),
    base || jsonb_build_object('event', 'session_started', 'event_id', gen_random_uuid(), 'has_character', false)
  ] loop
    set local role telemetry_writer;
    if telemetry.accept_event(item) is distinct from 'inserted' then raise exception 'insert failed'; end if;
    reset role;
    select received_at into strict first_receipt from telemetry.events where event_id = (item->>'event_id')::uuid;
    set local role telemetry_writer;
    if telemetry.accept_event(item) is distinct from 'duplicate' then raise exception 'retry failed'; end if;
    if telemetry.accept_event(item || jsonb_build_object('event_id', gen_random_uuid())) is distinct from 'conflict'
      then raise exception 'logical duplicate accepted'; end if;
    if telemetry.accept_event(item || '{"qa":"used"}') is distinct from 'conflict'
      then raise exception 'changed payload accepted'; end if;
    if telemetry.accept_event(item || jsonb_build_object('installation_id', gen_random_uuid())) is distinct from 'conflict'
      then raise exception 'global ID reused'; end if;
    reset role;
    perform 1 from telemetry.events where event_id = (item->>'event_id')::uuid
      and received_at = first_receipt and qa = 'clean';
    if not found then raise exception 'original changed'; end if;
  end loop;
  if (select count(*) from telemetry.events) <> 4 then raise exception 'wrong count'; end if;

  foreach change in array array[
    '{"v":2}'::jsonb, '{"event":"other"}', '{"build_id":"pages-0-1"}', '{"qa":"other"}',
    '{"class_id":"other"}', '{"session_id":"11111111-1111-1111-8111-111111111111"}',
    '{"at":"2000-01-01T00:00:00.000Z"}', '{"at":"2026-01-01"}', '{"received_at":"now"}',
    '{"unknown_key":true}', '{"target":null}', '{"has_character":false}', '{"level_before":"1"}',
    '{"map_level":41}', '{"level_before":0}', '{"target":10}', '{"mission":"chapter_boss"}',
    '{"mission":"defend","target":10}', '{"mission":"other"}'
  ] loop
    begin
      perform telemetry.accept_event(started || change);
      raise exception 'invalid change accepted: %', change;
    exception when check_violation or invalid_parameter_value then null;
    end;
  end loop;
  foreach item in array array[
    started - 'mission', started - 'run_id', ended - 'elapsed_s',
    ended || '{"elapsed_s":301}', ended || '{"outcome":"quit"}'
  ] loop
    begin
      perform telemetry.accept_event(item);
      raise exception 'invalid shape accepted';
    exception when check_violation then null;
    end;
  end loop;
  foreach change in array array['{"mission":"chapter_boss","target":10}'::jsonb, '{"mission":"defend","target":11}'] loop
    if telemetry.accept_event(started || change || jsonb_build_object(
      'event_id', gen_random_uuid(), 'installation_id', gen_random_uuid()
    )) is distinct from 'inserted' then raise exception 'valid chapter or independent installation rejected'; end if;
  end loop;

  foreach client in array array['anon', 'authenticated', 'telemetry_writer'] loop
    execute format('set local role %I', client);
    foreach command in array array[
      'select * from telemetry.events', 'insert into telemetry.events default values',
      'update telemetry.events set qa = ''used''', 'delete from telemetry.events',
      'truncate telemetry.events'
    ] loop
      begin
        execute command;
        raise exception '% could execute %', client, command;
      exception when insufficient_privilege then null;
      end;
    end loop;
    if client <> 'telemetry_writer' then
      begin
        perform telemetry.accept_event(started);
        raise exception '% could submit events', client;
      exception when insufficient_privilege then null;
      end;
    end if;
    reset role;
  end loop;
end;
$$;
rollback;

-- Exercise the same entry point for the 30-day planning example in #116.
begin;
set local role telemetry_writer;
set local timezone = 'UTC';
do $$
declare
  hero jsonb;
  session_data jsonb;
  run_data jsonb;
  session_time timestamptz;
begin
  for player in 1..20 loop
    hero := jsonb_build_object('character_id', gen_random_uuid(),
      'class_id', (array['warrior','ranger','mage'])[1 + player % 3]);
    session_data := jsonb_build_object('v', 1, 'installation_id', gen_random_uuid(),
      'build_id', 'pages-12345678901-1', 'qa', 'clean');
    for visit in 1..60 loop
      session_time := now() - (60 - visit) * interval '12 hours' - interval '1 hour';
      session_data := session_data || jsonb_build_object('session_id', gen_random_uuid(),
        'at', to_char(session_time, 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'));
      perform telemetry.accept_event(session_data || jsonb_build_object(
        'event_id', gen_random_uuid(), 'event', 'session_started', 'has_character', visit > 1));
      if visit = 1 then
        perform telemetry.accept_event(session_data || hero || jsonb_build_object(
          'event_id', gen_random_uuid(), 'event', 'character_created'));
      end if;
      for attempt in 1..5 loop
        run_data := session_data || jsonb_build_object('run_id', gen_random_uuid());
        session_time := session_time + interval '4 minutes';
        perform telemetry.accept_event(run_data || hero || jsonb_build_object(
          'event_id', gen_random_uuid(), 'event', 'run_started',
          'at', to_char(session_time, 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
          'mission', 'standard', 'map_level', least(visit, 40), 'level_before', least(visit, 40)));
        perform telemetry.accept_event(run_data || jsonb_build_object(
          'event_id', gen_random_uuid(), 'event', 'run_ended',
          'at', to_char(session_time + interval '3 minutes', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'),
          'elapsed_s', 180, 'outcome', 'won', 'level_after', least(visit + 1, 40)));
      end loop;
    end loop;
  end loop;
end;
$$;
reset role;
do $$
begin
  if (select count(*) from telemetry.events) <> 13220 then raise exception 'wrong sample size'; end if;
end;
$$;
select count(*) as events, round(avg(pg_column_size(e))) as mean_row_bytes,
       pg_table_size('telemetry.events') as table_bytes,
       pg_indexes_size('telemetry.events') as index_bytes,
       pg_total_relation_size('telemetry.events') as total_bytes,
       pg_database_size(current_database()) as database_bytes
from telemetry.events e;
rollback;
