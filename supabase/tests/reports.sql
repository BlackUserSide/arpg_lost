-- After storage.sql and ingest.sql, in a fresh private working directory.
\set ON_ERROR_STOP on
begin;
set local timezone = 'UTC';
do $$
begin
  if exists (select from telemetry.events) then
    raise exception 'Expected an empty disposable database';
  end if;
end $$;

-- Deterministic synthetic identities. All times are UTC.
create function pg_temp.ident(n int) returns uuid language sql immutable as $$
  select ('00000000-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid
$$;

insert into telemetry.events
  (v, event, event_id, installation_id, session_id, build_id, qa, at, received_at, has_character)
select 1, 'session_started', gen_random_uuid(), pg_temp.ident(i), pg_temp.ident(s),
       'pages-1-1', 'clean', t, t, existing
from (values (1,11,1,false), (1,12,2,true), (1,18,8,true),
             (2,21,1,true), (2,22,2,true), (3,38,8,true)) sessions(i,s,d,existing)
cross join lateral (select timestamptz '2026-12-01' + (d-1)*interval '1 day' as t) stamp;

insert into telemetry.events
  (v, event, event_id, installation_id, session_id, build_id, qa, at, received_at, character_id, class_id)
values (1, 'character_created', gen_random_uuid(), pg_temp.ident(1), pg_temp.ident(11),
        'pages-1-1', 'clean', '2026-12-01', '2026-12-01', pg_temp.ident(101), 'warrior');

create function pg_temp.attempt(s int, r int, minute_offset int, result text,
                                lvl int default 1, map int default 1) returns void
language plpgsql as $$
declare
  m telemetry.events;
  t timestamptz;
begin
  select * into strict m from telemetry.events where session_id = pg_temp.ident(s)
    and event = 'session_started';
  t := m.at + make_interval(mins => minute_offset);
  insert into telemetry.events
    (v,event,event_id,installation_id,session_id,build_id,qa,at,received_at,
     character_id,class_id,run_id,level_before,map_level,mission)
  values (1,'run_started',gen_random_uuid(),m.installation_id,m.session_id,m.build_id,m.qa,t,t,
          pg_temp.ident(100+s/10),'warrior',pg_temp.ident(r),1,map,'standard');
  if result is not null then
    t := t + interval '20 seconds';
    insert into telemetry.events
      (v,event,event_id,installation_id,session_id,build_id,qa,at,received_at,
       run_id,outcome,level_after,elapsed_s)
    values (1,'run_ended',gen_random_uuid(),m.installation_id,m.session_id,m.build_id,m.qa,t,t,
            pg_temp.ident(r),result,lvl,20);
  end if;
end $$;

do $$
begin
  perform pg_temp.attempt(11,201,1,'death');
  perform pg_temp.attempt(11,202,2,'won',2);
  perform pg_temp.attempt(12,203,1,null);
  perform pg_temp.attempt(18,204,1,null);
  perform pg_temp.attempt(21,205,1,null);
  perform pg_temp.attempt(38,206,1,null);
  perform pg_temp.attempt(38,301,2,'won',1,3);
  perform pg_temp.attempt(38,302,3,'death',1,3);
  perform pg_temp.attempt(38,303,4,'timeout',1,3);
  perform pg_temp.attempt(38,304,5,'abandoned',1,3);
  perform pg_temp.attempt(38,305,6,'death',1,3);
end $$;
insert into telemetry.events select * from telemetry.events
where run_id = pg_temp.ident(301) and event = 'run_ended' on conflict do nothing;
update telemetry.events set received_at = '2026-12-09 01:00'
where run_id = pg_temp.ident(305) and event = 'run_ended';
insert into telemetry.events
  (v,event,event_id,installation_id,session_id,build_id,qa,at,received_at,run_id,outcome,level_after,elapsed_s)
values (1,'run_ended',gen_random_uuid(),pg_temp.ident(3),pg_temp.ident(38),'pages-1-1','clean',
        '2026-12-08','2026-12-08',pg_temp.ident(399),'death',1,20);

\ir ../reports/dashboard.sql
\if :{?check_dashboard}
\ir dashboard.sql
\endif
do $$
begin
  assert not exists (table beta_retention) and not exists (table beta_onboarding);
  assert (select unmatched_ends = 1 from beta_quality);
  assert (select runs=5 and wins=1 and deaths=1 and timeouts=1 and decided=3
          and abandon_rate=.2 and missing_rate=.2 and win_s=20 and win_rate=1::numeric/3
          from beta_outcomes where map_level=3);
  assert (select sessions=5 and replayed=2 from beta_replay);
  assert (select characters=1 and reached=1 and levels_per_run=.5
          from beta_progress where creation='in_window' and lvl=2 and map_level is null);
end $$;

create or replace temp view beta_params as
select timestamptz '2026-12-01' as lo, timestamptz '2026-12-09' as hi,
       timestamptz '2026-12-09' as cutoff, true as complete_history;
do $$
begin
  assert (select installations=1 and created=1 and started=1 and matched=1 and wins=0
          from beta_onboarding where not has_character);
  assert (select count(*)=2 and bool_and(eligible=2 and immature=1 and return_rate=.5)
          from beta_retention);
end $$;

create or replace temp view beta_params as
select timestamptz '2026-12-01' as lo, timestamptz '2026-12-09' as hi,
       timestamptz '2026-12-09 02:00' as cutoff, true as complete_history;
do $$
begin
  assert (select win_rate=.25 and missing=0 from beta_outcomes where map_level=3);
end $$;

-- Rehearse shutdown and recovery without changing later report fixtures.
savepoint before_recovery;
\ir recovery.sql
rollback to before_recovery;

update telemetry.events set build_id='pages-2-1' where session_id=pg_temp.ident(12);
update telemetry.events set qa='used' where session_id=pg_temp.ident(18);
update telemetry.events set mission='defend', target=4 where run_id=pg_temp.ident(305)
  and event='run_started';
\if :{?check_dashboard}
\ir dashboard.sql
\endif
do $$
begin
  assert (select returned=1 and changed_build=1 from beta_retention where n=1 and qa='clean');
  assert (select returned=0 and changed_qa=1 and eligible=2 from beta_retention where n=7 and qa='clean');
  assert (select runs=1 and deaths=1 from beta_outcomes where mission='defend' and target=4);
end $$;
update telemetry.events set at='2026-12-01 00:01' where run_id=pg_temp.ident(202)
  and event='run_started';
update telemetry.events set qa='unknown' where run_id=pg_temp.ident(301) and event='run_ended';
update telemetry.events set at='2026-12-08' where run_id=pg_temp.ident(302) and event='run_ended';
do $$
begin
  assert (select ambiguous=1 and matched=0 from beta_onboarding where not has_character);
  assert (select missing=2 and wins=0 and deaths=0 from beta_outcomes
          where mission='standard' and map_level=3);
  assert (select clock_anomalies=1 and tied_first_starts=2 from beta_quality
          where build_id='pages-1-1' and qa='clean');
end $$;
rollback;
