// Generate an administrator-reviewed installer, never connect or deploy here.
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../../supabase/reports/dashboard.sql', import.meta.url), 'utf8');
const views = [...source.matchAll(/^create or replace temp view (beta_\w+) as\s+([^;]+);/gm)];
const names = 'params events runs quality outcomes progress replay onboarding retention'.split(' ');
if (views.map(match => match[1]).join() !== names.map(name => 'beta_' + name).join()) {
  throw new Error('Review the report contract before generating dashboard SQL.');
}

// Replace only the example parameters. Keep history intact until after aggregation.
const ctes = views.slice(1).map(([, name, query]) => name + ' as (\n' + query + '\n)');
const summaries = [...names.slice(3), 'participation'].map(name =>
  `  '${name}', coalesce((select jsonb_agg(to_jsonb(r)) from beta_${name} r
    where qa = selected_qa and (selected_build is null or build_id = selected_build)), '[]')`);

console.log(`begin;
create role telemetry_reader nologin;
grant usage on schema telemetry to telemetry_reader;
create function telemetry.dashboard(
  lo timestamptz, hi timestamptz, cutoff timestamptz, complete_history boolean,
  selected_qa text, selected_build text
) returns jsonb language sql stable security definer
set search_path = pg_catalog, pg_temp
set timezone = 'UTC'
as $report$
with beta_params as (
  select $1 as lo, $2 as hi, $3 as cutoff, $4 as complete_history
),
${ctes.join(',\n')},
beta_participation as (
  select build_id, qa, count(distinct installation_id) as installations,
         count(distinct (installation_id,session_id)) as sessions,
         count(distinct (installation_id,character_id)) as characters, count(*) as runs
  from beta_runs where in_window and not bad_clock group by build_id, qa
)
select jsonb_build_object(
  'builds', coalesce((select jsonb_agg(distinct build_id order by build_id) from beta_events), '[]'),
${summaries.join(',\n')}
);
$report$;
revoke all on function telemetry.dashboard(timestamptz,timestamptz,timestamptz,boolean,text,text)
  from public, anon, authenticated, telemetry_writer;
grant execute on function telemetry.dashboard(timestamptz,timestamptz,timestamptz,boolean,text,text)
  to telemetry_reader;
commit;`);
