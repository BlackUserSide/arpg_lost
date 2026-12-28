begin;
drop function telemetry.accept_batch(jsonb, timestamptz);
drop table telemetry.ingest_budget;
grant execute on function telemetry.accept_event(jsonb) to telemetry_writer;
commit;
