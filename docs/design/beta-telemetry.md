# Closed-beta gameplay metrics and event contract

**Status:** v1 event contract approved by the owner for [storage in #117](../../supabase/README.md). Collection remains off.
**Stage:** Closed beta · #116 · client controls #126 · storage policy #127

## Goal

Find out whether up to 20 friends start playing, try again, struggle on particular maps and progress with each class. Count installations, sessions, characters and attempts. None is a reliable count of people.

**Owner decision (2026-12-28).** Review the contract separately from launch. Limit v1 to basic gameplay metrics for up to 20 friends in the standalone GitHub Pages closed beta, with Supabase Free as the proposed store. Exclude skill and equipment snapshots. No third-party trackers.

**Launch blocked.** Contract approval does not authorize collection. Obtain launch approval and verify the privacy controls before collecting any real data. The [platform policy](../architecture/platform.md) remains in force.

## Rules

### Privacy and retention policy

| Decision | Policy |
|---|---|
| Notice | Before collection, explain the purpose, data collected, hosting region, retention period and how to opt out and request administrator assistance. |
| Consent | Require a separate affirmative opt-in. Collection is off by default. Declining leaves the game fully playable. |
| Region | Host in the EU. |
| Stored history | Keep accepted events until an authorized administrator explicitly deletes them. There is no automatic deletion at 720 hours or at beta end. Reports can still query earlier beta windows. |
| Collection and delivery | Collect and upload only within the approved beta window (start inclusive, end exclusive). Reject events aged 720 hours or more at receipt. Discard queued events at that age or at beta end, whichever comes first. |
| Opt-out | Turning collection off in settings stops capture and transmission, including retries, and clears the local queue. Uploaded history and game saves are unchanged. |
| Deletion | Only an authorized administrator can delete history. The game has no deletion control or endpoint for this. |

### Collection safeguards

Allow only explicitly approved [Pages beta builds](../planning/release.md) after the beta gate and consent. No CrazyGames, ungated release or development traffic. Use synthetic fixtures for tests. No provisioning, deployment, paid service or real data in this task.

The client observes existing transitions outside core. Never wait for storage or network before play, consume gameplay RNG, change rewards, or make saves depend on delivery. Disable collection if consent, identity or storage cannot be established safely. No retroactive events.

Show the notice in the player's language and store the choice locally. Verify the actual hosting region, request logs and backup handling. Reject expired retries. Opt-out preserves the installation ID across reloads. Re-consent starts a new session without recovering discarded events. An upload already accepted by the server cannot be recalled by aborting the request.

### Administrator deletion requests

1. Ask the tester to stop sharing first. Receive requests privately through an approved support channel. Never ask for a save or credentials.
2. Verify the requester's authority and the affected installation through an approved independent process. An installation ID alone is insufficient. Escalate ambiguous matches or lost browser storage to the privacy owner without disclosing or deleting records.
3. Block delayed writes for the affected scope, drain pending writes and use separate administrator access to remove verified records and derived exports. Never grant deletion privileges to the game or ingestion role.
4. Verify absence in storage and reports, enforce deletion on backup restoration and communicate the result and any backup limitations privately. Keep payloads and identifiers out of logs.

**Privacy review required before launch.** Keep collection disabled until the privacy owner reviews the need for storage without a fixed end date, withdrawal and erasure handling, hosting region, logs and backup limits. Record the decision and approve a private contact route and verification procedure. Rehearse [shutdown, deletion and recovery](../../supabase/reports/operations.md) on the target with synthetic data.

The [English, Ukrainian, German and Polish notices](../../src/render/betaSettings.ts) already describe administrator deletion. Before collecting real data, add the approved request route in every language, clarify that stopping sharing or ending the beta leaves uploads intact, and disclose applicable provider and backup limitations. Verify the actual region and published text before asking for consent.

Never send names, beta codes or their hashes, save contents, platform/account IDs, free text, seeds, URLs or device fingerprints. Do not store IPs or user agents as gameplay data. Review incidental infrastructure logs separately. Treat even random IDs as pseudonymous.

### Data budget

Class and level answer the initial progression question. Skill IDs would show selection without usage, while item rolls, affixes and supports increase payload size and validation work. Without snapshots we cannot compare character builds. Revisit only for a concrete balance question with a bounded allowlist. No combat ticks, individual kills, menu clicks or heartbeats.

For example, 20 installations × 2 sessions/day × 30 days × (1 session + 2 × 5 runs), plus one character per installation, gives 13,220 events. At 500 bytes/event this is about 6.61 MB of JSON before batching and retries. This is a planning assumption, not a quota or database size. Measure rows, indexes and actual free-tier headroom in #117 before provisioning.

## Content

### Common fields

Each event is a flat JSON object. Require exactly the common fields and the fields for its event kind. No nulls, implicit defaults, coercion or unlisted properties. Reject unsupported versions and invalid combinations. Use canonical lowercase UUIDv4 strings for all IDs except build and class. Generate random IDs separately from game state.

| Field | Allowed values and lifetime |
|---|---|
| `v` | Integer 1. Changes to fields, enums or meaning require a new contract version. |
| `event` | One of the four triggers below. |
| `event_id` | Fresh per logical event, unchanged with the entire payload on retry. |
| `installation_id` | Random per consenting browser storage scope for this beta. Persist across reloads and builds. Reset after browser storage loss. Never link devices. |
| `session_id` | Fresh on each consenting page load or new opt-in. Keep across scene changes, pause, visibility changes and immediate retries. Reload or a new tab starts a new session. |
| `build_id` | Allowlisted immutable Pages artifact label matching `^pages-[1-9][0-9]{0,19}-[1-9][0-9]{0,5}$` (CI run ID and attempt). Keep the originating label on queued events. Package version alone can repeat. |
| `at` | UTC occurrence time in RFC 3339 with exactly three fractional digits and Z. Capture outside core. Server adds `received_at` in UTC at first acceptance, never from the client. Use receipt for latency and cutoff, occurrence for play. |
| `qa` | `clean`, `used` or `unknown` as defined below, captured at the event. |

Use a persistent profile-wide QA marker because the stash is shared. Start clean only with known fresh history. Set used on an applied [QA operation](../../src/render/qaPanel.ts) that changes state (level, maps, items, skills or preset). Compiling, unlocking, viewing diagnostics and canceling do not count. Preserve used across sessions and toggles. For pre-existing saves without reliable provenance use unknown until a known mutation makes it used or the profile is replaced with a fresh one. Never infer from high levels.

### Triggers and additional fields

| Event | Emit once when | Required additional fields |
|---|---|---|
| `session_started` | The consenting page first reaches a usable menu, or consent is granted there. Do not repeat on return from a run. | `has_character` boolean, whether any hero already exists. |
| `character_created` | [Character creation](../../src/render/CreateCharacterScene.ts) succeeds. Exclude validation failures and loading existing heroes. | `character_id`, `class_id` |
| `run_started` | [RunScene](../../src/render/RunScene.ts) initializes a playable hero run, including every immediate retry or next map. | `run_id`, `character_id`, `class_id`, `level_before`, `map_level`, `mission` and conditional `target` below |
| `run_ended` | First successful [finishRun](../../src/core/run/finish.ts) for a known terminal result, after rewards. Skip null returns and implicit cleanup. | `run_id`, `outcome`, `level_after`, `elapsed_s` |

- Map a local hero to a stable random `character_id` within its installation, including an existing hero first seen at run start. Never send the local save key. Retire mappings on deletion or profile replacement. Reusing a local counter must not link two heroes. `class_id` is immutable for that hero and one of `warrior`, `ranger`, `mage`.
- Each attempt has a fresh `run_id` shared by both boundaries. Hero levels are integers 1–40 before combat and after applying progress, including any completion bonus. `elapsed_s` is [simulation time](../../src/core/run/run.ts) in whole seconds rounded down, 0–300 inclusive. Pause time is excluded.
- `map_level` is actual run.mapLevel, integer 1–40. For ordinary maps use `mission: "standard"` and omit `target`. With chapterTarget use `chapter_boss` and target equal to map_level. For [chapter missions](../../src/core/run/chapters.ts) use mission.kind (`clear`, `defend`, `escort`) and require integer target = map_level + 1, at most 40. Example: defend target 11 runs at level 10. Chapters are currently [development-only](../../src/experiment.ts). Reject chapter values for standard-only builds.
- Map won to `won`, failed death to `death`, failed timeout to `timeout`. Emit `abandoned` only for a confirmed pause-menu end that actually abandoned an active run. Capture that intent before cleanup. A canceled dialog, hide, crash, shutdown or unobserved result supplies no such evidence. Core can abandon automatically in finishRun. Do not infer intent from failReason alone.

### Example events

One synthetic session in emission order. The array is the `events` field in the [batch request](../../supabase/README.md#write-endpoint).

```json
[
  {
    "v": 1,
    "installation_id": "11111111-1111-4111-8111-111111111111",
    "session_id": "22222222-2222-4222-8222-222222222222",
    "build_id": "pages-123456-1",
    "qa": "clean",
    "event_id": "55555555-5555-4555-8555-555555555550",
    "at": "2026-12-01T12:00:00.000Z",
    "event": "session_started",
    "has_character": false
  },
  {
    "v": 1,
    "installation_id": "11111111-1111-4111-8111-111111111111",
    "session_id": "22222222-2222-4222-8222-222222222222",
    "build_id": "pages-123456-1",
    "qa": "clean",
    "event_id": "55555555-5555-4555-8555-555555555551",
    "at": "2026-12-01T12:00:20.000Z",
    "event": "character_created",
    "character_id": "33333333-3333-4333-8333-333333333333",
    "class_id": "warrior"
  },
  {
    "v": 1,
    "installation_id": "11111111-1111-4111-8111-111111111111",
    "session_id": "22222222-2222-4222-8222-222222222222",
    "build_id": "pages-123456-1",
    "qa": "clean",
    "event_id": "55555555-5555-4555-8555-555555555552",
    "at": "2026-12-01T12:00:35.000Z",
    "event": "run_started",
    "character_id": "33333333-3333-4333-8333-333333333333",
    "class_id": "warrior",
    "run_id": "44444444-4444-4444-8444-444444444444",
    "map_level": 1,
    "mission": "standard",
    "level_before": 1
  },
  {
    "v": 1,
    "installation_id": "11111111-1111-4111-8111-111111111111",
    "session_id": "22222222-2222-4222-8222-222222222222",
    "build_id": "pages-123456-1",
    "qa": "clean",
    "event_id": "55555555-5555-4555-8555-555555555553",
    "at": "2026-12-01T12:03:01.000Z",
    "event": "run_ended",
    "run_id": "44444444-4444-4444-8444-444444444444",
    "outcome": "won",
    "level_after": 2,
    "elapsed_s": 140
  }
]
```

## Edge Cases

- Deduplicate globally by event_id. Also allow at most one session_started per installation/session, one creation per installation/character and one event of each run boundary kind per installation/run. A repeated delivery cannot change the original. Reject contradictory duplicates and report conflicts separately.
- Accept valid boundaries independently in either arrival order. Join on installation and run, requiring the same session, build and QA state, nondecreasing level and end time ≥ start time. Only matched valid pairs supply results. Count unmatched ends separately. A start without a valid end is missing as of the cutoff, including in-flight attempts. Recompute on late arrivals.
- Exclude impossible timelines from time-based reports and flag clock anomalies. For equal timestamps within a session, use lifecycle order (session, creation, start, end). If the first of multiple starts remains ambiguous, report the ambiguity and exclude it from first-attempt metrics.
- Queued events are untrusted. Network gaps, resets, shared devices, consent and QA exclusions bias results. Track validation failures as counts without retaining invalid payloads.

## Reports

Owner confirmed these counting rules for [Dashboard reports](../../supabase/README.md#dashboard-reports) in #120. Launch remains a separate decision.

Use a half-open UTC window [from, to) and state the data cutoff. Attribute a run to its start even if the result arrives in a later window. Join across the available history before filtering. Missing data can change on late delivery. Show provisional counts, coverage gaps, orphan ends and excluded rows. Never impute a loss or a return. Print numerator/denominator, distinct installations and run count alongside percentages. A zero denominator gives N/A. Twenty friends can suggest playtest questions, not establish class balance.

Use clean events for the primary view. Report QA-affected and unknown history separately. Keep the original cohort denominator if later play uses QA and flag those transitions. Split run reports by start build, class, actual map level and mission (plus target where applicable). For installation metrics assign the cohort once to its entry build. Allow later builds for follow-up and show build changes separately.

| Question | Counting rule |
|---|---|
| Where does onboarding stop? | Base = distinct installations with a first observed session in the window and no existing character at that entry. Within that session count successive steps once per installation in order: create a hero → first run start with a hero created there → matched outcome for that attempt → win that attempt. Divide each step by the base. Report sessions entering with existing heroes separately. This measures observed entry after consent. It cannot measure gate visits or tutorial completion. |
| Do they play again immediately? | Among sessions whose first observed run starts in the window, fraction with ≥2 distinct starts in that session by the cutoff. A retry counts even if an end is missing. |
| Do they return on D1 / D7? | D0 = UTC date of first observed clean run start per installation. For N = 1 and 7 separately, take installations entering in the window whose entire D0+N calendar day has elapsed by cutoff. Count those starting ≥1 clean run on exactly that day in a different session, divided by that eligible cohort. Menu visits alone do not count. Exclude incomplete observation windows and report exclusions. |
| Which maps are difficult? | S = distinct starts in the window. W, D, T, A = matched wins, deaths, timeouts and confirmed abandons. C = W + D + T. Report W/C, D/C, T/C, A/S and missing (S − C − A)/S. Report median elapsed seconds for each observed outcome over its matched pairs. |
| How do classes progress? | Per class, count distinct characters with starts in the window. For each level L = 1…40, divide characters observed at ≥L at start or matched end by that character count. Separate characters created in the window from those created earlier and those with no known creation. For matched runs starting below cap, report sum of (level_after − level_before) / number of those runs. Include zero gains and all observed outcomes. |

Only label a cohort as first observed when history covers the beta from launch or an uninterrupted enrollment record is available. If deletion or a coverage gap makes that history incomplete, suppress affected first-entry and retention metrics. Never restore erased identifiers to reconstruct them.

### Synthetic acceptance checks

- Five distinct starts, one win delivered twice, one death, one timeout, one confirmed abandon and one unmatched start give 1/3 wins, 1/5 abandonment and 1/5 missing. A separate orphan end changes none of these. Attach a late death to the unmatched start and wins become 1/4 with 0/5 missing.
- A starts on Dec 1, 2 and 8 in separate sessions. B starts on Dec 1 and visits only the menu on Dec 2. C starts on Dec 8. At Dec 9 00:00 UTC with complete coverage since Dec 1, D1 and D7 are both 1/2. C is immature for both.
- A single new installation creates a warrior and immediately retries after dying, then wins. Onboarding reaches a first result (1/1) but no first-attempt win (0/1). Replay is 1/1. Levels 1→1 and 1→2 give 0.5 levels per run and one character reaching level 2.

## Client verification (#119)

The [launch policy](../../src/platform/betaConfig.ts) is deliberately null. CI derives the artifact label from the GitHub run and attempt for gated main builds. The client requires a standalone window, the approved origin and build, a usable save, Web Locks, persistent local storage and Web Crypto. No deployment or live endpoint is configured.

The menu asks once and exposes the choice under sound settings. Pause settings also allow withdrawal while sharing. A local profile marker tracks QA mutations and save continuity independently of consent. Missing continuity retires hero mappings. The client creates no telemetry identity until opt-in. The queue retains the latest 100 events, validates them against the ingestion contract, batches after 1.5 seconds and retries transient failures with jitter and an eight-second request timeout. Storage changes notify other tabs. A suspended or closed browser can only purge expired entries when it runs again.

Run `npm test -- src/platform/betaEvents.test.ts`. For browser checks, use a disposable profile, a synthetic gate code and `npm run build -- --mode beta-test`. Intercept all requests locally, serving the artifact under `https://example.github.io/arpg_lost/`. Mock the [write response](../../supabase/README.md#write-endpoint) on `example.invalid`. Never publish this fixture. Verify no submission before consent, then creation, confirmed abandonment and immediate restart on desktop and touch. Check that opt-out clears pending events and reload and re-consent never resend them. Compare [desktop](../screenshots/beta-statistics.jpg) and [mobile](../screenshots/beta-statistics-touch.jpg) notices.

The mock exercises UI and local state only. The real launch policy remains null.

## Open Questions

- [ ] Obtain launch approval, set the beta end date, select an EU hosting location and verify consent, opt-out, administrator deletion and retention before launch.

Follow-up work belongs to #117–#120 (storage, ingestion, client integration, reports and shutdown checks).
