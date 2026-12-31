-- Include inside a disposable test transaction with synthetic rows only.
-- psql handles the CSV locally. Use a fresh private working directory.
-- Synthetic beta ended December 10. Revisit the same window a month later.
create or replace temp view beta_params as
select timestamptz '2026-12-01' as lo, timestamptz '2026-12-10' as hi,
       timestamptz '2027-01-11' as cutoff, false as complete_history;
do $$
begin
  assert (select max(received_at) < hi and hi + interval '720 hours' < cutoff
          from telemetry.events cross join beta_params group by hi, cutoff);
  assert (select count(*) from beta_events) = (select count(*) from telemetry.events);
  assert (select sum(runs) = 11 from beta_outcomes);
end $$;

create temporary table restored (like telemetry.events including all) on commit drop;
\copy telemetry.events to 'beta-synthetic.csv' with (format csv, header true)
\copy restored from 'beta-synthetic.csv' with (format csv, header match)
do $$
begin
  if not exists (select from restored)
     or exists (table restored except all table telemetry.events)
     or exists (table telemetry.events except all table restored) then
    raise exception 'Synthetic export and restore differ or are empty';
  end if;
end $$;

-- Administrator erases installation 3 after export. Quarantine the stale copy.
delete from telemetry.events where installation_id = pg_temp.ident(3);
do $$
begin
  assert not exists (select from beta_events where installation_id = pg_temp.ident(3));
  assert not exists (select from beta_outcomes where map_level = 3);
  assert (select sum(runs) = 5 from beta_outcomes);
  assert exists (select from restored where installation_id = pg_temp.ident(3));
end $$;

-- Reapply the known deletion in isolation before accepting the restored rows.
delete from restored where installation_id = pg_temp.ident(3);
do $$
begin
  assert not exists (table restored except all table telemetry.events);
  assert not exists (table telemetry.events except all table restored);
end $$;
