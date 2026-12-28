begin;

-- One row shared by all workers. No installation or network identifiers.
create table telemetry.ingest_budget (
  singleton boolean primary key default true check (singleton),
  minute_start timestamptz not null,
  minute_count integer not null check (minute_count between 0 and 120),
  day_start timestamptz not null,
  day_count integer not null check (day_count between 0 and 2000)
);
insert into telemetry.ingest_budget (minute_start, minute_count, day_start, day_count)
values ('-infinity', 0, '-infinity', 0);
alter table telemetry.ingest_budget enable row level security;
revoke all on telemetry.ingest_budget from public, anon, authenticated, telemetry_writer;

create function telemetry.accept_batch(events jsonb, beta_end timestamptz) returns jsonb
language plpgsql security definer
set search_path = ''
set timezone = 'UTC'
as $$
declare
  budget telemetry.ingest_budget;
  receipt timestamptz;
  retry_at timestamptz;
  n integer;
  item jsonb;
  result text;
  results text[] := '{}';
begin
  n := jsonb_array_length(events);
  if n is null or n not between 1 and 20 then
    raise exception 'invalid batch size' using errcode = '22023';
  end if;

  select * into strict budget from telemetry.ingest_budget for update;
  receipt := clock_timestamp();
  if beta_end is null or receipt >= beta_end then
    raise exception 'closed beta' using errcode = '22023';
  end if;
  if budget.minute_start < date_trunc('minute', receipt) then
    budget.minute_start := date_trunc('minute', receipt);
    budget.minute_count := 0;
  end if;
  if budget.day_start < date_trunc('day', receipt) then
    budget.day_start := date_trunc('day', receipt);
    budget.day_count := 0;
  end if;
  if budget.day_count + n > 2000 then
    retry_at := budget.day_start + interval '1 day';
  elsif budget.minute_count + n > 120 then
    retry_at := budget.minute_start + interval '1 minute';
  end if;
  if retry_at is not null then
    return jsonb_build_object('retry_after', ceil(extract(epoch from retry_at - receipt)));
  end if;

  update telemetry.ingest_budget set
    minute_start = budget.minute_start, minute_count = budget.minute_count + n,
    day_start = budget.day_start, day_count = budget.day_count + n;
  for item in select jsonb_array_elements(events) loop
    result := telemetry.accept_event(item);
    if result in ('inserted', 'duplicate') then
      results := array_append(results, 'accepted');
    elsif result = 'conflict' then
      results := array_append(results, 'conflict');
    else
      raise exception 'unexpected writer result';
    end if;
  end loop;
  return jsonb_build_object('results', results);
end;
$$;

revoke execute on function telemetry.accept_event(jsonb) from telemetry_writer;
revoke all on function telemetry.accept_batch(jsonb, timestamptz) from public, anon, authenticated;
grant execute on function telemetry.accept_batch(jsonb, timestamptz) to telemetry_writer;

commit;
