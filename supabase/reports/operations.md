# Closed-beta operations

Collection is off. This checklist installs no jobs and grants no launch, deployment or deletion approval. Use synthetic data until the owner resolves #115 and approves launch. Follow the [privacy contract](../../docs/design/beta-telemetry.md) and [server setup](../README.md).

## Pre-launch smoke test

- [ ] Confirm the project, EU region, beta dates, approved Pages origin and exact build labels. Complete the [privacy review and localized notice updates](../../docs/design/beta-telemetry.md#administrator-deletion-requests).
- [ ] Inspect [Supabase Cron](https://supabase.com/docs/guides/cron), database triggers, scheduled functions, external automation and export lifecycle settings on the target. Record the scope and owner of each job without credentials. Resolve any automatic deletion of event history with the owner before launch. Repository checks cannot establish hosted configuration.
- [ ] Check project slots and organization usage in Dashboard against [Free limits](https://supabase.com/pricing). Record remaining database space, egress and [function invocations](https://supabase.com/docs/guides/functions/pricing). Include retries, rejected traffic, indexes and exports in forecasts. Recheck daily and after traffic spikes. Stop writes before exhausting headroom. Never upgrade automatically.
- [ ] Verify anonymous, authenticated and writer roles cannot read raw rows. Check invalid builds, expired batches and missing consent are rejected. Inspect logs for accidental payloads, IDs or secrets. Check validation and conflict counters separately from accepted data.
- [ ] On desktop and touch, decline and play offline with no submissions. Opt in on a fresh synthetic profile, create a hero, abandon once and retry. Check one session, one creation, two starts and one abandonment before finishing the retry. Resend an identical batch and confirm unchanged counts. Confirm a conflicting retry cannot overwrite it.
- [ ] Queue offline events, opt out, reconnect and reload. Verify no retries, queue empty and save intact. Check that pending events expire at 720 hours or beta close and that fresh writes outside the window fail. Confirm accepted history remains reportable after both boundaries.
- [ ] Rehearse [administrator deletion](../../docs/design/beta-telemetry.md#administrator-deletion-requests) after opt-out, including refusal of unverified requests. Verify delayed uploads and restores cannot reintroduce erased history.

## Provider limits

Forecast cumulative storage across the full beta and continue monitoring while history is held. Stop writes if space runs low. Never purge history to free capacity automatically.

Check the actual plan for inactivity pauses, recovery windows, log retention and [managed backups](https://supabase.com/docs/guides/platform/backups). Free projects may pause after a week of inactivity. Do not assume daily backups are available on Free. Provider limits can affect availability and the lifetime of copies independently of the event table. Verify restoration and erasure options before launch. Keep collection off if outages or provider restrictions could prevent honoring deletion requests.

## Rehearse export and recovery

Use two empty disposable local databases with both migrations applied, or the transactional [report test](../tests/reports.sql). Use an administrator in a private directory outside the repository on encrypted storage. For a manual drill, load synthetic events only in the source. Stop writes and record row count, earliest occurrence and report totals at a fixed cutoff. In source psql run

```sql
\copy telemetry.events to 'beta.csv' with (format csv, header true)
```

In the isolated destination with the identical column order, run

```sql
\copy telemetry.events from 'beta.csv' with (format csv, header match)
select count(*), min(at), max(received_at) from telemetry.events;
```

Compare totals and reports at the same cutoff. Reject mismatches. This copies events only. Never restore writer credentials or expose a recovery database to clients. Destroy the test file and disposable stores after verification.

For real data prefer aggregate results. Require separate approval and verified EU storage controls for any raw copy. Inventory each export, snapshot and backup with its owner, location and creation time. Keep raw data out of tickets, saved SQL literals and shared dashboards.

After a pause or recovery, isolate the target and keep ingestion and reporting closed. Check all administrator deletions since the copy was made against an approved independent record. Reapply them in isolation before use. If deletion status cannot be verified, discard the copy. Compare remaining rows and reports with the expected post-deletion state, mark coverage gaps and recheck access controls. Preserve original receipt times. Never replay historical events through the write endpoint.

## Stop collection

1. Disable the launch policy and block ingestion at the endpoint. Revoke runtime membership in `telemetry_writer`, drain transactions and verify a synthetic POST cannot increase counts. Keep erasure available. Check queued clients discard expired events on resume.
2. Retire writer secrets and verify no writes resumed. Repeat a report at a fixed cutoff and confirm unchanged totals. Keep stored history available to authorized administrators after beta close. Do not schedule age-based sweeps or run teardown at shutdown.

## Authorized deletion

1. Follow the verified request procedure or obtain explicit owner approval for the deletion scope. Block and drain writes first. The writer has no per-installation block list. Keep ingestion stopped if delayed delivery cannot be ruled out.
2. Using separate administrator access, verify the selected scope, delete only approved rows and confirm absence in storage and reports after commit. Verify unaffected totals. Record counts and completion times without identifiers.
3. Remove affected exports, restore targets, snapshots and backups under operator control, including synced copies and trash. Discard mixed copies if selective removal is impossible. Confirm provider handling separately and prevent recovery from unsanitized copies. Report any outstanding limitations.
4. Only for explicitly approved permanent teardown, follow [rollback order](../README.md#rollback). Removing tables alone does not erase backups.
