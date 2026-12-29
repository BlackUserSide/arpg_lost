-- Run the whole snippet in one session. Edit these UTC bounds and confirm
-- continuous history since launch before enabling entry and cohort reports.
create or replace temp view beta_params as
select timestamptz '2026-12-01 00:00Z' as lo, timestamptz '2026-12-09 00:00Z' as hi,
       timestamptz '2026-12-09 00:00Z' as cutoff, false as complete_history;

create or replace temp view beta_events as
select e.*, at >= lo and at < hi as in_window
from telemetry.events e cross join beta_params
where received_at <= cutoff and lo < hi and hi <= cutoff;

-- Preserve starts with absent or incompatible ends. Never move an end
-- into the window independently when computing a run's result.
create or replace temp view beta_runs as
with pairs as (
  select s.event_id, s.installation_id, s.session_id, s.run_id, s.character_id,
         s.build_id, s.qa, s.at, s.in_window, s.class_id, s.level_before,
         s.map_level, s.mission, s.target, c.at as created_at, m.at is null as no_menu,
         (s.at > s.received_at or s.at < coalesce(m.at, s.at)
          or s.at < coalesce(c.at, s.at)) as bad_clock,
         e.event_id as end_id, e.outcome, e.level_after, e.elapsed_s
  from beta_events s
  left join beta_events m on m.installation_id = s.installation_id
    and m.session_id = s.session_id and m.event = 'session_started'
  left join beta_events c on c.installation_id = s.installation_id
    and c.character_id = s.character_id and c.event = 'character_created'
  left join beta_events e on e.installation_id = s.installation_id
    and e.run_id = s.run_id and e.event = 'run_ended'
    and (e.session_id,e.build_id,e.qa) = (s.session_id,s.build_id,s.qa)
    and e.level_after >= s.level_before and e.at between s.at and e.received_at
  where s.event = 'run_started'
)
select p.*, (at at time zone 'UTC')::date as play_day,
       min(at) filter (where not bad_clock) over w as first_at,
       count(*) filter (where not bad_clock) over w as starts,
       count(*) filter (where not bad_clock) over
         (partition by installation_id, session_id, qa, at) as tied
from pairs p window w as (partition by installation_id, session_id, qa);

create or replace temp view beta_quality as
select e.build_id, e.qa, count(*) as events,
       count(*) filter (where e.at > e.received_at or r.bad_clock
         or e.at < s.at) as clock_anomalies,
       count(*) filter (where r.no_menu) as starts_without_menu,
       count(*) filter (where r.at = r.first_at and r.tied > 1) as tied_first_starts,
       count(*) filter (where e.event = 'run_ended' and paired.end_id is null) as unmatched_ends
from beta_events e
left join beta_runs r on r.event_id = e.event_id
left join beta_runs paired on paired.end_id = e.event_id
left join beta_events s on e.event = 'run_ended' and s.event = 'run_started'
  and s.installation_id = e.installation_id and s.run_id = e.run_id
where e.in_window or e.at > e.received_at
group by e.build_id, e.qa;

create or replace temp view beta_outcomes as
with totals as (
  select build_id, qa, class_id, map_level, mission, target,
         count(distinct installation_id) as installations, count(*) as runs,
         count(*) filter (where outcome = 'won') as wins,
         count(*) filter (where outcome = 'death') as deaths,
         count(*) filter (where outcome = 'timeout') as timeouts,
         count(*) filter (where outcome = 'abandoned') as abandons,
         count(*) filter (where outcome is null) as missing,
         percentile_cont(.5) within group (order by elapsed_s) filter (where outcome = 'won') as win_s,
         percentile_cont(.5) within group (order by elapsed_s) filter (where outcome = 'death') as death_s,
         percentile_cont(.5) within group (order by elapsed_s) filter (where outcome = 'timeout') as timeout_s,
         percentile_cont(.5) within group (order by elapsed_s) filter (where outcome = 'abandoned') as abandon_s
  from beta_runs where in_window and not bad_clock
  group by build_id, qa, class_id, map_level, mission, target
)
select *, wins+deaths+timeouts as decided,
       wins::numeric/nullif(wins+deaths+timeouts,0) as win_rate,
       deaths::numeric/nullif(wins+deaths+timeouts,0) as death_rate,
       timeouts::numeric/nullif(wins+deaths+timeouts,0) as timeout_rate,
       abandons::numeric/runs as abandon_rate, missing::numeric/runs as missing_rate
from totals;

create or replace temp view beta_progress as
with heroes as (
  select build_id, qa, class_id, map_level, mission, target, installation_id, character_id,
         case when created_at is null then 'unknown' when created_at < lo then 'earlier'
              else 'in_window' end as creation,
         max(greatest(level_before,level_after)) as peak, count(*) as runs,
         count(level_after) filter (where level_before < 40) as eligible,
         sum(level_after-level_before) filter (where level_before < 40) as gains
  from beta_runs cross join beta_params where in_window and not bad_clock
  group by build_id, qa, class_id, installation_id, character_id, creation,
           grouping sets ((map_level, mission, target), ())
)
select build_id, qa, class_id, map_level, mission, target, creation, lvl,
       count(distinct installation_id) as installations, sum(runs) as runs,
       count(*) as characters, count(*) filter (where peak >= lvl) as reached,
       avg((peak >= lvl)::int) as reach_rate, sum(eligible) as eligible,
       coalesce(sum(gains),0) as gains, sum(gains)/nullif(sum(eligible),0) as levels_per_run
from heroes cross join generate_series(1,40) lvl
group by build_id, qa, class_id, map_level, mission, target, creation, lvl;

create or replace temp view beta_replay as
select build_id, qa, count(distinct installation_id) as installations,
       sum(starts) as runs, count(*) as sessions,
       count(*) filter (where starts >= 2) as replayed, avg((starts >= 2)::int) as replay_rate
from (select distinct installation_id,session_id,build_id,qa,starts
      from beta_runs where in_window and not bad_clock and at = first_at) first_runs
group by build_id, qa;

create or replace temp view beta_onboarding as
with menus as (
  select e.*, row_number() over (partition by installation_id order by at,session_id) as position
  from beta_events e where event = 'session_started' and at <= received_at
), steps as (
  select m.build_id, m.qa, m.has_character,
         exists (select from beta_events c where c.event = 'character_created'
           and (c.installation_id,c.session_id,c.qa,c.build_id) =
               (m.installation_id,m.session_id,m.qa,m.build_id)
           and c.at between m.at and c.received_at) as created,
         r.run_id is not null as started, r.outcome,
         (select count(*) from beta_runs a where a.installation_id=m.installation_id
           and a.session_id=m.session_id and a.qa=m.qa and not a.bad_clock) as runs,
         exists (select from beta_runs a where a.installation_id=m.installation_id
           and a.session_id=m.session_id and a.qa=m.qa and a.at=a.first_at
           and a.tied > 1) as ambiguous
  from menus m cross join beta_params
  left join beta_runs r on (r.installation_id,r.session_id,r.qa,r.build_id) =
                           (m.installation_id,m.session_id,m.qa,m.build_id)
    and not r.bad_clock and r.at = r.first_at and r.tied = 1
    and exists (select from beta_events c where c.event = 'character_created'
      and (c.installation_id,c.session_id,c.qa,c.build_id,c.character_id,c.class_id) =
          (r.installation_id,r.session_id,r.qa,r.build_id,r.character_id,r.class_id)
      and c.at between m.at and least(r.at,c.received_at))
  where complete_history and m.position = 1 and m.in_window
)
select build_id, qa, has_character, count(*) as installations, sum(runs) as runs,
       count(*) filter (where ambiguous) as ambiguous,
       count(*) filter (where created) as created, avg(created::int) as create_rate,
       count(*) filter (where started) as started, avg(started::int) as start_rate,
       count(outcome) as matched, avg((outcome is not null)::int) as match_rate,
       count(*) filter (where outcome='won') as wins,
       avg((outcome is not distinct from 'won')::int) as win_rate
from steps group by build_id, qa, has_character;

create or replace temp view beta_retention as
with entries as (
  select distinct on (installation_id,qa) *
  from beta_runs where not bad_clock
  order by installation_id,qa,at,session_id,run_id
), followup as (
  select e.installation_id, e.build_id, e.qa, n,
         e.play_day+n < (cutoff at time zone 'UTC')::date as mature,
         bool_or(r.play_day=e.play_day+n and r.session_id<>e.session_id and r.qa=e.qa) as returned,
         bool_or(r.qa<>e.qa) as changed_qa, bool_or(r.build_id<>e.build_id) as changed_build,
         count(*) filter (where r.qa=e.qa) as runs
  from entries e cross join beta_params cross join (values (1),(7)) days(n)
  join beta_runs r on r.installation_id=e.installation_id and not r.bad_clock
    and r.at>=e.at and r.play_day<=e.play_day+n
  where complete_history and e.in_window
  group by e.installation_id,e.build_id,e.qa,n,e.play_day,cutoff
)
select build_id, qa, n, count(*) as installations, sum(runs) as runs,
       count(*) filter (where not mature) as immature,
       count(*) filter (where mature) as eligible,
       count(*) filter (where mature and returned) as returned,
       avg(returned::int) filter (where mature) as return_rate,
       count(*) filter (where changed_qa) as changed_qa,
       count(*) filter (where changed_build) as changed_build
from followup group by build_id, qa, n;

-- Choose one result below. Replace the last SELECT with another listed query.
-- select * from beta_onboarding;
-- select * from beta_replay;
-- select * from beta_outcomes;
-- select * from beta_progress order by build_id, qa, class_id, map_level, mission, creation, lvl;
-- select * from beta_retention;
select p.*, q.* from beta_params p left join beta_quality q on true;
