begin;

create role telemetry_writer nologin;
create schema telemetry;
revoke all on schema telemetry from public, anon, authenticated;

create domain telemetry.id as uuid
  check (value::text ~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$');

create table telemetry.events (
  v smallint not null check (v = 1),
  event text not null,
  event_id telemetry.id primary key,
  installation_id telemetry.id not null,
  session_id telemetry.id not null,
  build_id text not null check (build_id ~ '^pages-[1-9][0-9]{0,19}-[1-9][0-9]{0,5}$'),
  at timestamptz(3) not null check (isfinite(at)),
  received_at timestamptz not null default clock_timestamp(),
  qa text not null check (qa in ('clean', 'used', 'unknown')),
  has_character boolean,
  character_id telemetry.id,
  class_id text check (class_id in ('warrior', 'ranger', 'mage')),
  run_id telemetry.id,
  level_before smallint check (level_before between 1 and 40),
  map_level smallint check (map_level between 1 and 40),
  mission text,
  target smallint check (target between 1 and 40),
  outcome text check (outcome in ('won', 'death', 'timeout', 'abandoned')),
  level_after smallint check (level_after between 1 and 40),
  elapsed_s smallint check (elapsed_s between 0 and 300),

  constraint unexpired check (at > received_at - interval '720 hours'),
  -- Require every applicable field and forbid fields from other event kinds.
  constraint event_shape check (
    event in ('session_started', 'character_created', 'run_started', 'run_ended')
    and (has_character is not null) = (event = 'session_started')
    and (character_id is not null) = (event in ('character_created', 'run_started'))
    and (class_id is not null) = (character_id is not null)
    and (run_id is not null) = (event in ('run_started', 'run_ended'))
    and (level_before is not null) = (event = 'run_started')
    and (map_level is not null) = (event = 'run_started')
    and (mission is not null) = (event = 'run_started')
    and (outcome is not null) = (event = 'run_ended')
    and (level_after is not null) = (event = 'run_ended')
    and (elapsed_s is not null) = (event = 'run_ended')
  ),
  constraint mission_target check (
    case
      when mission is null or mission = 'standard' then target is null
      when mission = 'chapter_boss' then target is not null and target = map_level
      when mission in ('clear', 'defend', 'escort') then target is not null and target = map_level + 1
      else false
    end
  )
);

-- No foreign keys between events. A valid end can arrive before its start.
create unique index one_session_start on telemetry.events (installation_id, session_id)
  where event = 'session_started';
create unique index one_creation on telemetry.events (installation_id, character_id)
  where event = 'character_created';
create unique index one_run_boundary on telemetry.events (installation_id, run_id, event)
  where run_id is not null;

alter table telemetry.events enable row level security;
revoke all on telemetry.events from public, anon, authenticated, telemetry_writer;

-- Only the migration owner needs table access. Never return the stored payload.
create function telemetry.accept_event(payload jsonb) returns text
language plpgsql security definer
set search_path = ''
set timezone = 'UTC'
as $$
declare
  incoming telemetry.events;
  original telemetry.events;
begin
  if payload is null or jsonb_typeof(payload) <> 'object' or payload ? 'received_at' then
    raise exception 'invalid event envelope' using errcode = '22023';
  end if;

  incoming := jsonb_populate_record(null::telemetry.events, payload);
  -- Round-trip typed fields to reject coercions, explicit nulls and unlisted keys.
  if payload is distinct from (
    jsonb_strip_nulls(to_jsonb(incoming)) ||
    jsonb_build_object('at', to_char(incoming.at, 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'))
  ) then
    raise exception 'noncanonical event' using errcode = '22023';
  end if;

  incoming.received_at := clock_timestamp();
  insert into telemetry.events select incoming.* on conflict do nothing;
  if found then
    return 'inserted';
  end if;

  -- Only the same ID with the entire original payload is a confirmed retry.
  select * into original from telemetry.events where event_id = incoming.event_id;
  incoming.received_at := original.received_at;
  if found and incoming is not distinct from original then
    return 'duplicate';
  end if;
  return 'conflict';
end;
$$;

revoke all on function telemetry.accept_event(jsonb) from public, anon, authenticated;
grant usage on schema telemetry to telemetry_writer;
grant execute on function telemetry.accept_event(jsonb) to telemetry_writer;

commit;
