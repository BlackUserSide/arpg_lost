-- Destructive. Stop ingestion and detach any runtime login before running.
begin;
drop function telemetry.accept_event(jsonb);
drop table telemetry.events;
drop domain telemetry.id;
drop schema telemetry;
drop role telemetry_writer;
commit;
