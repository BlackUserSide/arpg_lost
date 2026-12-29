# Closed-beta operations

Collection is off. This checklist installs no jobs and grants no launch, deployment or deletion approval. Use synthetic data until the owner resolves #115 and approves launch. Follow the [privacy contract](../../docs/design/beta-telemetry.md) and [server setup](../README.md).

## Pre-launch smoke test

- [ ] Confirm the project, EU region, beta dates, approved Pages origin and exact build labels. Check the localized notice against actual processing, logs, expiry, storage loss and deletion behavior.
- [ ] Check project slots and organization usage in Dashboard against [Free limits](https://supabase.com/pricing). Record remaining database space, egress and [function invocations](https://supabase.com/docs/guides/functions/pricing). Include retries, rejected traffic, indexes and exports in forecasts. Recheck daily and after traffic spikes. Stop writes before exhausting headroom. Never upgrade automatically.
- [ ] Free projects pause after a week of inactivity. Plan for downtime before the earliest deletion deadline. Never rely on a paused database to run cleanup. After a pause, restore service only in isolation, verify expiry and mark coverage gaps before considering reopening. If pauses, outages or [backup handling](https://supabase.com/docs/guides/platform/backups) could prevent timely erasure, keep collection off.
- [ ] Verify anonymous, authenticated and writer roles cannot read raw rows. Check invalid builds, expired batches and missing consent are rejected. Inspect logs for accidental payloads, IDs or secrets. Check validation and conflict counters separately from accepted data.
- [ ] On desktop and touch, decline and play offline with no submissions. Opt in on a fresh synthetic profile, create a hero, abandon once and retry. Check one session, one creation, two starts and one abandonment before finishing the retry. Resend an identical batch and confirm unchanged counts. Confirm a conflicting retry cannot overwrite it.
- [ ] Queue offline events, opt out, reconnect and reload. Verify no retries, queue empty and save intact. Test [administrator deletion](../../docs/design/beta-telemetry.md#administrator-deletion-requests) after opt-out, including refusal of unverified requests. Verify history disappears, delayed uploads cannot resurrect it and a restore cannot reintroduce it. Exercise expiry across beta end and the 720-hour boundary. Server erasure and scheduled cleanup are launch blockers until verified.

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

For real data prefer aggregate results. Require separate approval and verified EU storage controls for any raw copy. Inventory every copy and its earliest deadline before export. Never restore expired or erased history. If deletion status cannot be verified, discard the copy. Keep raw data out of tickets, saved SQL literals and shared dashboards.

## Stop and expire

1. Disable the launch policy and block ingestion at the endpoint. Revoke runtime membership in `telemetry_writer`, drain transactions and verify a synthetic POST cannot increase counts. Keep erasure available. Check queued clients discard expired events on resume.
2. With owner approval, schedule deletion **before** each deadline. For a rolling sweep delete rows where `at + interval '720 hours'` falls on or before the next guaranteed successful sweep including downtime margin. At beta end remove all remaining events by the deadline. For verified erasure remove all rows for that installation and invalidate pending delivery. Verify zero matching rows after commit.
3. Destroy affected exports, restore targets, snapshots and backups including synced copies and trash by the same deadline or on erasure. Discard an entire mixed copy if selective removal is impossible. Confirm provider retention and deletion independently. Record counts and completion times without identifiers.
4. Verify no writes resumed, no raw copies remain and secrets are retired. For approved permanent teardown follow [rollback order](../README.md#rollback). Removing tables alone does not erase backups.
