# Local beta statistics

The owner runs this read-only viewer on a trusted workstation. It binds to 127.0.0.1 only. Keep the terminal private. Do not forward the port, expose it through a proxy, record login codes or run it on a shared host. No game build, ingestion endpoint, Data API, public hosting or collection setting is involved.

## One-time database setup

Use Node 22, the installed project dependencies and PostgreSQL 16 client tools on PATH. Start with the [storage and ingestion migrations](../../supabase/README.md#database-interface) on a disposable cluster. Hosted changes require separate owner approval.

1. From the repository root run `node tools/dashboard/setup.mjs`. Review the emitted SQL before applying it as the trusted telemetry owner. The generator only prints SQL. It converts the [reference views](../../supabase/reports/dashboard.sql) to CTEs and replaces their example bounds. Review aggregate columns for privacy whenever that source changes. Regenerate and retest after report changes. Installation creates a group and function once per fresh cluster.
2. With the administrator's psql connection configured for the test cluster, run `node tools/dashboard/setup.mjs | psql -X -v ON_ERROR_STOP=1`. Create an isolated login with `create role beta_viewer login in role telemetry_reader;` and set its password privately with `\password beta_viewer`. Grant no other memberships. Keep the telemetry schema private. The group can execute only the aggregate report in that schema.
3. In a separate shell configure libpq for that login. Use a protected passfile outside the repository (`PGPASSFILE`), no credentials in commands, browser assets, Vite settings or version control. For remote hosts provide the trusted certificate via `PGSSLROOTCERT`. The server enforces verify-full except for the disposable loopback address. Use a direct PostgreSQL host with the correct hostname, never the writer or administrator account.

Example PowerShell for local testing with a configured passfile:

```powershell
$env:PGHOST = '127.0.0.1'
$env:PGPORT = '56118'
$env:PGDATABASE = 'postgres'
$env:PGUSER = 'beta_viewer'
npm run dashboard
```

Open http://127.0.0.1:8128 and paste the one-time code printed in the terminal. Each login rotates the code and replaces any earlier session. A tab keeps its credential in memory for 30 minutes. Reloading requires the latest code. Sign out and stop the server with Ctrl+C when finished.

## Reading reports

Refresh after changing the UTC dates, build or QA selection. Both calendar dates are inclusive. The query uses [from, next midnight) capped at the receipt cutoff. Blank dates include all available history up to refresh. Builds appear separately, with clean QA history selected by default. Never sum distinct counts across builds. Cards count installations, sessions and characters with valid starts in range. These counts do not identify people. Replay includes later attempts in qualifying sessions. Entry builds retain follow-up across builds.

Leave `DASHBOARD_COMPLETE_HISTORY` unset unless continuous coverage since launch has been verified. Only then set it to `true` before starting. Clear it and restart after a gap or history loss. Immature cohorts are excluded from return rates. N/A means the denominator or matching duration sample is absent. Missing ends remain provisional. The quality report includes future clock anomalies even outside the selection. See the [metric contract](../../docs/design/beta-telemetry.md#reports) for details.

## Verification and removal

- Run `node --test tools/dashboard/server.test.mjs` for authorization, expiry, UTC validation, error redaction and asset checks.
- In a fresh disposable cluster run storage.sql and ingest.sql as described in the [database tests](../../supabase/README.md). Install the generated function. In a private scratch directory run `psql -X -v check_dashboard=1 -f /absolute/path/to/supabase/tests/reports.sql` as test administrator. This compares all six reports to the reference views, checks boundaries and role privileges, and rolls the fixture back. Never run fixtures on live data.
- For a visual fixture on an empty disposable cluster, run the prefix of reports.sql up to (excluding) the first reference dashboard include, then commit that synthetic transaction in the same psql session. With continuous history enabled after Dec 16, 2026 expect 3 installations, 5 sessions, 3 characters, 11 runs, 2/5 replay, 1/4 wins on map 3 and 20 s median win time. Check [desktop](../../docs/screenshots/beta-dashboard.jpg) and [emulated touch](../../docs/screenshots/beta-dashboard-touch.jpg). Check loading on refresh, empty results through Nov 30, 2026 and a generic failure with the test database offline. Verify no raw event IDs or database details in responses.
- Stop the viewer and revoke group membership from the reporting login. Before storage rollback, remove the optional function with `drop function telemetry.dashboard(timestamptz,timestamptz,timestamptz,boolean,text,text);`, revoke schema usage from telemetry_reader and drop the group. No event deletion is required.
