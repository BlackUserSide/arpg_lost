# Closed-beta event ingestion and storage

The [v1 contract](../docs/design/beta-telemetry.md) governs the four event shapes, privacy rules and counting logic. This directory contains PostgreSQL storage and a Supabase Edge Function. The [client](../docs/design/beta-telemetry.md#client-verification-119) uses intercepted synthetic requests only. **Collection stays off.** Resolve #115 and verify the launch safeguards before accepting real data.

## Write endpoint

After the beta gate and explicit opt-in, send a credential-free `POST /functions/v1/beta-events` with `Content-Type: application/json`. Use UTF-8 without compression or query parameters. The only other supported method is CORS preflight (`OPTIONS`). The response never contains event data.

Send exactly `{"consent":true,"events":[…]}` with 1–20 v1 events from one installation and at most 16,384 bytes including the envelope. Use unsigned decimal integer tokens without exponents. Keep the original event IDs, payloads and approved build labels across retries. Start and end may arrive in either order. The entire batch must validate before writing. Duplicate JSON keys, future occurrences, events outside the beta window and events at least 720 hours old are invalid.

| Response | Action for #119 |
|---|---|
| 200 with e.g. `{"results":["accepted","conflict"]}` | Match positions exactly. Remove accepted events (committed insert or identical retry). Count conflicts separately and discard those submissions without treating them as delivered. A conflicting ID or logical key never replaces the original. |
| 400, 403, 404, 405, 413, 415, 422 | No acknowledgement. Respectively malformed body, disabled or forbidden, wrong route, wrong method, too large, unsupported media, invalid batch. Do not retry unchanged. Split oversized batches. |
| 429, 503, other 5xx, timeout, lost or malformed reply | No acknowledgement. Retry the same events with bounded exponential backoff and jitter. Wait at least `Retry-After` seconds when present. A lost commit response is safe to retry. |

Always stop retries on consent withdrawal, deletion, beta end or expiry. Never block play. Count validation failures by HTTP status only. Keep event data, IDs, credentials and exception details out of logs.

### Server settings

Configure the following only on the server after launch approval. Missing settings disable writes. Examples are synthetic.

| Setting | Value |
|---|---|
| `BETA_ORIGIN` | Exact HTTPS Pages origin such as `https://example.github.io`, without path or trailing slash. |
| `BETA_BUILDS` | Explicit comma-separated list such as `pages-123456-1:standard,pages-123457-1:chapters`. Only opt into chapters for an approved build that supports them. |
| `BETA_START`, `BETA_END` | Inclusive start and exclusive end in the same UTC millisecond format as `at`. |
| `BETA_WRITER_URL` | Dedicated writer's PostgreSQL URL with no query options. Use the [transaction pooler](https://supabase.com/docs/guides/functions/connect-to-postgres) with prepared statements disabled. |
| `BETA_WRITER_CA` | Optional PEM CA when the server certificate needs a private trust root. Keep TLS certificate verification on. |

The [public function](https://supabase.com/docs/guides/functions/auth) has JWT verification disabled only for this route. Origin, consent and build declarations can be forged outside the browser. Pages projects sharing one origin cannot be distinguished by CORS. Enforce the gate and real consent in #119. Never embed a database key or a shared secret in the game.

All workers share fixed UTC minute and day windows of 120 and 2,000 events respectively. A single locked row accounts for valid submissions including retries and conflicts in the write transaction. Over-budget batches do not consume slots. Flooding can delay everyone, and rejected requests still use infrastructure. Monitor [function usage](https://supabase.com/docs/guides/functions/pricing) separately. Stop the endpoint if quotas or privacy are at risk.

## Reproduce locally

Use a fresh disposable PostgreSQL cluster with no application data or Supabase roles. Roles are cluster-wide. As its local administrator, run this from the repository root with the connection pointed at that cluster only.

```sh
psql -X -h 127.0.0.1 -p 56118 -U postgres -d postgres -f supabase/tests/storage.sql
```

The script creates stand-ins for `anon` and `authenticated`, applies the migration, rolls it back, applies it again and stops on any error. It checks role denials, valid and invalid shapes, end-before-start delivery, retries, conflicting IDs and independent installations. It prints a size sample after inserting 13,220 synthetic events through the writer. Test transactions roll back. Never run the test scripts on Supabase.

Then run the [ingestion checks](tests/ingest.sql) on that same disposable cluster. They test applying and reverting the second migration, role restrictions, rate limits and atomic rollback. Use Deno 2 for the handler tests.

```sh
psql -X -h 127.0.0.1 -p 56118 -U postgres -d postgres -f supabase/tests/ingest.sql
deno check -c supabase/functions/beta-events/deno.json supabase/functions/beta-events/index.ts
deno test -c supabase/functions/beta-events/deno.json supabase/tests/ingest_test.ts
```

For the optional HTTP and database integration test, run both SQL scripts on port 56118 with local TLS enabled and a certificate valid for 127.0.0.1. Create a disposable login with `create role test_writer login in role telemetry_writer;` and allow that local test connection. Use an isolated environment with no production credentials. The test commits synthetic events and checks an unavailable port on loopback.

```sh
deno test -c supabase/functions/beta-events/deno.json --allow-read=server.crt --allow-env --allow-net=127.0.0.1 supabase/tests/ingest_test.ts -- --local-postgres server.crt
```

Discard the disposable cluster after testing.

## Dashboard reports

The optional [local administrator dashboard](../tools/dashboard/README.md) uses these same reports. Its separate reporting function and role require explicit setup and removal before storage rollback.

Save [dashboard.sql](reports/dashboard.sql) as a private SQL Editor snippet. Run it as a trusted administrator in one submission, including all temporary views. It makes no persistent schema changes. Edit the example UTC bounds so `lo < hi <= cutoff`. Events received through the cutoff contribute to the full history. The window includes lo and excludes hi. Keep the parameters with every result. Treat all figures as provisional.

Start with the final quality query. Check unmatched ends by end time, missing menus, tied first starts and clock anomalies. Events dated after receipt are flagged even outside the window. Invalid starts are excluded and incompatible ends leave missing results. Review ingestion conflicts, rejected submissions and outages separately because rejected data never enters the table. Leave `complete_history` false after truncation or any unknown coverage gap. Set it true only with continuous coverage since launch.

Replace the last SELECT with one of the commented queries and rerun the whole snippet. Use clean rows for primary results. Rates are fractions and null means unavailable.

| View | Interpretation |
| --- | --- |
| beta_onboarding | Use the false has_character row for the funnel. True reports existing-hero entries separately. Tied starts count toward ambiguity without assigning a first result. |
| beta_replay | Sessions grouped by first start within each QA state. A second start counts even after the window through cutoff. |
| beta_outcomes | Start attribution by build, class, actual map, mission and target. Duration columns show medians in seconds. |
| beta_progress | Null map level gives the class total per build, QA and creation group. Other rows split by map and mission. Filter to a level or build for large results. Never sum distinct heroes across maps or levels. |
| beta_retention | Entry build per QA state. Follow-up includes other builds. Changes reflect observed runs through the target UTC day. Immature entries stay outside the eligible denominator. |

Run [reports.sql](tests/reports.sql) after both local SQL checks above using the same psql connection settings and an absolute script path from a new private working directory. Enable PL/pgSQL assertions (default). The script writes `beta-synthetic.csv` there and checks [expected counts](../docs/design/beta-telemetry.md#synthetic-acceptance-checks). At a simulated cutoff over 720 hours after beta close it counts 11 runs, then 5 after administrator deletion. It reapplies that deletion to an isolated restore and compares every remaining row before rolling back. Discard the directory and cluster afterwards. Follow the [launch, recovery and shutdown checklist](reports/operations.md) before any hosted use.

## Database interface

Apply the [storage migration](migrations/20261229000000_beta_telemetry.sql) followed by the [batch migration](migrations/20261229010000_beta_ingest.sql). The no-login group `telemetry_writer` can execute only `telemetry.accept_batch(jsonb, timestamptz)` in this schema. It has no direct table privileges. The wrapper checks the deadline and quota, then calls the private `telemetry.accept_event` in input order. Both run as the owner with an empty search path. Row-level security has no client policies. Reporting and deletion require separate privileged access.

| Result | Handling |
|---|---|
| `inserted` | Acknowledge after commit. The database set the first receipt time. |
| `duplicate` | Same event ID and identical v1 payload. Acknowledge after commit. |
| `conflict` | ID reused with different content, or another ID for an existing logical event. Count separately. Never overwrite or acknowledge as a retry. |
| SQL error | Roll back the failed transaction. Distinguish invalid data from transient failures. Never forward SQL details or payloads to clients or logs. |

One primary key and three partial unique indexes enforce the contract. No additional reporting indexes are needed for this sample. A run end can arrive first. Apply the contract's pairing and clock checks in reports.

### Storage lifetime

Accepted rows remain reportable until an authorized administrator deletes them. Neither migration installs a cleanup job or trigger. The repository contains no scheduled purge in the Edge Function or CI. No schema change is needed for #127. Verify externally configured jobs separately using the [operations checklist](reports/operations.md).

The `unexpired` constraint compares occurrence with the recorded receipt time. A new event must be less than 720 hours old. The handler checks the beta window and the batch function rechecks closing time after acquiring the budget lock. The [client queue](../src/platform/betaEvents.ts) drops pending events at expiry or beta close. None of these checks age stored rows out of reports.

The [handler](functions/beta-events/handler.ts) validates input before JSONB normalization and waits for commit. Never accept deletion requests based solely on installation ID.

## Supabase Free setup after owner approval

1. Confirm the owner's approval to provision and check remaining Free quotas. Select a specific [EU region](https://supabase.com/docs/guides/platform/regions), for example Central EU (Frankfurt, `eu-central-1`), and verify the actual region before writing the notice. Keep paid features off.
2. For a dedicated project [disable the Data API](https://supabase.com/docs/guides/api/securing-your-api). Keep `telemetry` out of exposed schemas and Realtime publications. Apply both migrations in order with a trusted administrator able to create roles and schemas. Supabase supplies the two client roles. Verify denials with synthetic data on the target before launch.
3. Give a dedicated non-owner [database login](https://supabase.com/docs/guides/database/postgres/roles) membership in `telemetry_writer` only. Use a [TLS connection](https://supabase.com/docs/guides/database/connecting-to-postgres) with certificate verification. Store the connection string in the server's secret store. Keep administrator credentials separate. Never put secrets in migrations, Vite variables, Pages artifacts, client storage or logs. Rotate exposed credentials immediately.
4. Test consent withdrawal, [administrator deletion](../docs/design/beta-telemetry.md#administrator-deletion-requests), log redaction and backup handling. Keep collection off until privacy review, localized notice updates and operational checks are complete.

## Capacity

The [Free plan](https://supabase.com/pricing) lists a 500 MB database allowance, 5 GB egress, two active projects and pausing after a week of inactivity. Check current [database and disk usage](https://supabase.com/docs/guides/platform/database-size) across the organization before provisioning and again before launch. Stop ingestion if capacity is insufficient. Do not upgrade automatically.

On PostgreSQL 16.8, 20 installations × (one creation + 60 sessions × (one menu event + five pairs of run boundaries)) produced the following local sample.

| Events | Mean row | Table | Indexes | Total relation | Whole local database |
|---:|---:|---:|---:|---:|---:|
| 13,220 | 173 B | 2,441,216 B | 1,884,160 B | 4,325,376 B | 12,480,995 B |

The relation used about 0.87% of 500 decimal MB. Index allocation varies with random IDs. A fresh local database leaves roughly 487.5 MB against that nominal allowance. Hosted headroom is unknown until existing usage, managed schemas and maintenance overhead are measured. Recheck with the size query in [the test](tests/storage.sql) and the dashboard.

## Rollback

Stop ingestion and drain pending writes. Obtain explicit approval for data destruction. Revoke `telemetry_writer` membership from runtime logins and remove external dependencies. As the migration administrator, run `psql -X -v ON_ERROR_STOP=1 -f` followed by the [batch rollback](rollback/20261229010000_beta_ingest.sql) path. This removes the limits and restores the single-event writer, preserving events.

For complete teardown, then apply the [storage rollback](rollback/20261229000000_beta_telemetry.sql). This drops all event history, the remaining function, ID domain, schema and group without cascading to unrelated objects. Verify that `select to_regnamespace('telemetry'), to_regrole('telemetry_writer')` returns two nulls.
