# Closed-beta event storage

The [v1 contract](../docs/design/beta-telemetry.md) governs the four event shapes, privacy rules and counting logic. This directory is standalone SQL for #117. No game build connects to it. **Collection stays off.** Resolve #115 and verify the launch safeguards before accepting real data.

## Reproduce locally

Use a fresh disposable PostgreSQL cluster with no application data or Supabase roles. Roles are cluster-wide. As its local administrator, run this from the repository root with the connection pointed at that cluster only.

```sh
psql -X -h 127.0.0.1 -p <local-port> -U postgres -d postgres -f supabase/tests/storage.sql
```

The script creates stand-ins for `anon` and `authenticated`, applies the migration, rolls it back, applies it again and stops on any error. It checks role denials, valid and invalid shapes, end-before-start delivery, retries, conflicting IDs and independent installations. It prints a size sample after inserting 13,220 synthetic events through the writer. Test transactions roll back. Discard the cluster afterwards. Never run the test script on Supabase.

## Server interface for #118

Use a parameterized `select telemetry.accept_event($1::jsonb)` for each validated event. The no-login group `telemetry_writer` can execute this function and has no direct table privileges. The function runs as the table owner with an empty search path. Row-level security has no client policies. The reporting and deletion paths need separate privileged access.

| Result | Handling |
|---|---|
| `inserted` | Acknowledge after commit. The database set the first receipt time. |
| `duplicate` | Same event ID and identical v1 payload. Acknowledge after commit. |
| `conflict` | ID reused with different content, or another ID for an existing logical event. Count separately. Never overwrite or acknowledge as a retry. |
| SQL error | Roll back the failed transaction. Distinguish invalid data from transient failures. Never forward SQL details or payloads to clients or logs. |

One primary key and three partial unique indexes enforce the contract. No additional reporting indexes are needed for this sample. A run end can arrive first. Apply the contract's pairing and clock checks in reports. The database rejects events already 30 days old at receipt. This check does not delete existing rows.

Before conversion to JSONB, validate the original JSON, types, duplicate keys, size, approved build list and chapter eligibility in #118. JSONB normalizes input and the database only knows the build label format. Gate uploads on beta dates and consent. Do not accept deletion requests based solely on installation ID.

## Supabase Free setup after owner approval

1. Confirm the owner's approval to provision and check remaining Free quotas. Select a specific [EU region](https://supabase.com/docs/guides/platform/regions), for example Central EU (Frankfurt, `eu-central-1`), and verify the actual region before writing the notice. Keep paid features off.
2. For a dedicated project [disable the Data API](https://supabase.com/docs/guides/api/securing-your-api). Keep `telemetry` out of exposed schemas and Realtime publications. Apply [the migration](migrations/20261229000000_beta_telemetry.sql) once with a trusted administrator able to create roles and schemas. Supabase supplies the two client roles. Verify denials with synthetic data on the target before launch.
3. Give a dedicated non-owner [database login](https://supabase.com/docs/guides/database/postgres/roles) membership in `telemetry_writer` only. Use a [TLS connection](https://supabase.com/docs/guides/database/connecting-to-postgres) with certificate verification. Store the connection string and deletion secrets in the server's secret store. Keep administrator credentials separate. Never put secrets in migrations, Vite variables, Pages artifacts, client storage or logs. Rotate exposed credentials immediately.
4. Test consent withdrawal, proof-based deletion, log redaction and expiry including backups, queues and exports. Arrange and verify deletion **by** the earlier of occurrence + 720 hours or beta end. Allow for downtime and pauses. No expiry job is installed here. If deletion deadlines cannot be guaranteed on Free, leave collection off.

## Capacity

The [Free plan](https://supabase.com/pricing) lists a 500 MB database allowance, 5 GB egress, two active projects and pausing after a week of inactivity. Check current [database and disk usage](https://supabase.com/docs/guides/platform/database-size) across the organization before provisioning and again before launch. Stop ingestion if capacity is insufficient. Do not upgrade automatically.

On PostgreSQL 16.8, 20 installations × (one creation + 60 sessions × (one menu event + five pairs of run boundaries)) produced the following local sample.

| Events | Mean row | Table | Indexes | Total relation | Whole local database |
|---:|---:|---:|---:|---:|---:|
| 13,220 | 173 B | 2,441,216 B | 1,884,160 B | 4,325,376 B | 12,480,995 B |

The relation used about 0.87% of 500 decimal MB. Index allocation varies with random IDs. A fresh local database leaves roughly 487.5 MB against that nominal allowance. Hosted headroom is unknown until existing usage, managed schemas and maintenance overhead are measured. Recheck with the size query in [the test](tests/storage.sql) and the dashboard.

## Rollback

Stop ingestion and drain pending writes. Obtain explicit approval for data destruction. Revoke `telemetry_writer` membership from runtime logins and remove external dependencies. As the migration administrator, apply [the rollback](rollback/20261229000000_beta_telemetry.sql) with `psql -X -v ON_ERROR_STOP=1 -f` followed by its path. This transaction drops the function, all event history, the ID domain, schema and group without cascading to unrelated objects. Verify that `select to_regnamespace('telemetry'), to_regrole('telemetry_writer')` returns two nulls. Reapplying the migration creates empty storage.
