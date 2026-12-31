-- Included by reports.sql on a disposable cluster with the dashboard installed.
do $$
declare
  signature text := 'telemetry.dashboard(timestamptz,timestamptz,timestamptz,boolean,text,text)';
  client text;
  p record;
  report jsonb;
  expected jsonb;
  metric text;
begin
  foreach client in array array['anon','authenticated','telemetry_writer'] loop
    assert not has_function_privilege(client, signature, 'execute');
  end loop;
  assert has_function_privilege('telemetry_reader', signature, 'execute');
  assert not has_table_privilege('telemetry_reader', 'telemetry.events', 'select,insert,update,delete');
  assert not has_function_privilege('telemetry_reader',
    'telemetry.accept_batch(jsonb,timestamptz)', 'execute');

  select * into p from beta_params;
  report := telemetry.dashboard(p.lo,p.hi,p.cutoff,p.complete_history,'clean','pages-1-1');
  foreach metric in array array['quality','outcomes','progress','replay','onboarding','retention'] loop
    execute format('select coalesce(jsonb_agg(to_jsonb(r)), ''[]'') from %I r
      where qa = ''clean'' and build_id = ''pages-1-1''', 'beta_' || metric) into expected;
    assert jsonb_array_length(report->metric) = jsonb_array_length(expected)
      and (report->metric) @> expected and expected @> (report->metric), metric;
  end loop;
  assert report::text !~ 'installation_id|session_id|character_id|event_id|run_id|00000000-0000';
  if not p.complete_history then
    assert report->'participation' @> '[{"installations":3,"characters":3,"sessions":5,"runs":11}]';
    -- Two installations start at lo. A retry at exclusive hi counts only for replay.
    report := telemetry.dashboard('2026-12-01 00:01','2026-12-01 00:02',p.cutoff,false,'clean',null);
    assert report->'participation' @> '[{"runs":2}]';
    assert report->'outcomes' @> '[{"deaths":1,"death_s":20}]';
    assert report->'replay' @> '[{"sessions":2,"replayed":1}]';
    report := telemetry.dashboard('2026-11-01','2026-12-01',p.cutoff,false,'clean',null);
    assert report->'quality' = '[]' and report->'participation' = '[]' and report->'outcomes' = '[]';
  else
    assert report->'retention' @> '[{"n":1,"returned":1,"changed_build":1}]';
    assert telemetry.dashboard(p.lo,p.hi,p.cutoff,true,'used',null)->'participation' @> '[{"runs":1}]';
  end if;
end $$;

set local role telemetry_reader;
do $$
begin
  assert jsonb_typeof(telemetry.dashboard('2026-12-01','2026-12-09','2026-12-09',
    false,'clean',null)->'participation') = 'array';
end $$;
reset role;
