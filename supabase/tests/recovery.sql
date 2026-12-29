-- Include inside a disposable test transaction with synthetic rows only.
-- psql handles the CSV locally. Use a fresh private working directory.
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
